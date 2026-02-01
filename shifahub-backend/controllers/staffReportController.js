// controllers/staffReportController.js
import mongoose from 'mongoose';
import Sale from '../models/Sale.js';
import User from '../models/User.js';
import Shift from '../models/Shift.js';
import AuditLog from '../models/AuditLog.js';
import Expense from '../models/Expense.js';
import moment from 'moment';
import { logAudit } from '../services/auditService.js';

/**
 * @desc    Get Staff Performance Metrics
 * @route   GET /api/staff-report/performance
 * @access  Private (Owner/Admin)
 */
export const getStaffPerformance = async (req, res) => {
    try {
        const { storeId } = req.user;
        const { period } = req.query; // 'day', 'week', 'month'

        const startDate = moment().startOf(period || 'month').toDate();

        const performance = await Sale.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    createdAt: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: '$createdBy',
                    totalSales: { $sum: '$total' },
                    transactionCount: { $sum: 1 },
                    avgTicketSize: { $avg: '$total' },
                    totalDiscount: { $sum: '$discountAmount' }
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'staffInfo'
                }
            },
            { $unwind: '$staffInfo' },
            {
                $project: {
                    staffId: '$_id',
                    name: '$staffInfo.name',
                    role: '$staffInfo.role',
                    employeeId: '$staffInfo.employeeId',
                    totalSales: 1,
                    transactionCount: 1,
                    avgTicketSize: { $round: ['$avgTicketSize', 0] },
                    totalDiscount: 1
                }
            },
            { $sort: { totalSales: -1 } }
        ]);

        res.json(performance);
    } catch (err) {
        console.error('Error in getStaffPerformance:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

/**
 * @desc    Open a new Shift
 * @route   POST /api/staff-report/shift/open
 */
export const openShift = async (req, res) => {
    try {
        const { storeId, id: staffId } = req.user;
        const { openingCash } = req.body;

        // Check if there's already an open shift for this staff
        const existingShift = await Shift.findOne({ storeId, staffId, status: 'Open' });
        if (existingShift) {
            return res.status(400).json({ msg: 'You already have an open shift.' });
        }

        const newShift = new Shift({
            storeId,
            staffId,
            openingCash: openingCash || 0,
            status: 'Open'
        });

        await newShift.save();

        await logAudit({
            storeId,
            staffId,
            action: 'SHIFT_OPENED',
            details: `Shift opened with starting cash: ${openingCash || 0} PKR`,
            metadata: { shiftId: newShift._id, openingCash },
            req
        });

        res.status(201).json(newShift);
    } catch (err) {
        console.error('Error in openShift:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

/**
 * @desc    Close a Shift (Cashup)
 * @route   POST /api/staff-report/shift/close
 */
export const closeShift = async (req, res) => {
    try {
        const { storeId, id: staffId } = req.user;
        const { actualCash, notes } = req.body;

        const shift = await Shift.findOne({ storeId, staffId, status: 'Open' });
        if (!shift) {
            return res.status(404).json({ msg: 'No open shift found.' });
        }

        // Calculate expected cash
        // expected = opening + cashSales - cashReturns - cashExpenses
        const sales = await Sale.find({
            storeId,
            createdBy: staffId,
            createdAt: { $gte: shift.startTime }
        });

        let cashSales = 0, cardSales = 0, onlineSales = 0, totalSales = 0;
        sales.forEach(s => {
            totalSales += s.total;
            if (s.paymentMethod === 'cash') cashSales += s.paidAmount;
            else if (s.paymentMethod === 'card') cardSales += s.paidAmount;
            else onlineSales += s.paidAmount;
        });

        const expenses = await Expense.find({
            storeId,
            createdBy: staffId,
            date: { $gte: shift.startTime }
        });
        const totalExpenses = expenses.reduce((acc, curr) => acc + curr.amount, 0);

        // For simplicity, we assume returns are also handled but let's stick to sales/expenses
        const expectedCash = shift.openingCash + cashSales - totalExpenses;
        const discrepancy = actualCash - expectedCash;

        shift.endTime = new Date();
        shift.expectedCash = expectedCash;
        shift.actualCash = actualCash;
        shift.discrepancy = discrepancy;
        shift.notes = notes;
        shift.status = 'Closed';
        shift.summary = {
            cashSales,
            cardSales,
            onlineSales,
            expenses: totalExpenses,
            totalSales
        };

        await shift.save();

        // Log discrepancy if significant (> 100 PKR)
        if (Math.abs(discrepancy) > 100) {
            await logAudit({
                storeId,
                staffId,
                action: 'CASH_DISCREPANCY',
                details: `Significant cash discrepancy detected at closing: ${discrepancy} PKR`,
                metadata: { shiftId: shift._id, discrepancy, expectedCash, actualCash },
                req
            });
        }

        await logAudit({
            storeId,
            staffId,
            action: 'SHIFT_CLOSED',
            details: `Shift closed. Actual Cash: ${actualCash} PKR. Discrepancy: ${discrepancy} PKR`,
            metadata: { shiftId: shift._id, actualCash, expectedCash, discrepancy },
            req
        });

        res.json(shift);
    } catch (err) {
        console.error('Error in closeShift:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

/**
 * @desc    Get Operational Audit (Owner Watchlist)
 * @route   GET /api/staff-report/audit
 */
export const getOperationalAudit = async (req, res) => {
    try {
        const { storeId } = req.user;

        // Fetch sensitive logs: VOIDED, RETURNS, DISCREPANCIES, SHIFTS, SALES
        const logs = await AuditLog.find({
            storeId,
            action: { $in: ['INVOICE_VOIDED', 'RETURN_PROCESSED', 'PRICE_UPDATED', 'SALE_CREATED', 'SHIFT_OPENED', 'SHIFT_CLOSED', 'CASH_DISCREPANCY'] }
        })
            .populate('staffId', 'name employeeId')
            .sort({ timestamp: -1 })
            .limit(50);

        res.json(logs);
    } catch (err) {
        console.error('Error in getOperationalAudit:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

/**
 * @desc    Get Current Active Shift (with real-time summary)
 * @route   GET /api/staff-report/shift/current
 */
export const getCurrentShift = async (req, res) => {
    try {
        const { storeId, id: staffId } = req.user;
        const shift = await Shift.findOne({ storeId, staffId, status: 'Open' }).lean();

        if (!shift) return res.json(null);

        // Fetch LIVE data for the current active shift
        const sales = await Sale.find({
            storeId,
            createdBy: staffId,
            createdAt: { $gte: shift.startTime }
        });

        let cashSales = 0, cardSales = 0, onlineSales = 0, totalSales = 0;
        sales.forEach(s => {
            totalSales += s.total;
            if (s.paymentMethod === 'cash') cashSales += s.paidAmount;
            else if (s.paymentMethod === 'card') cardSales += s.paidAmount;
            else onlineSales += s.paidAmount;
        });

        const expenses = await Expense.find({
            storeId,
            createdBy: staffId,
            date: { $gte: shift.startTime }
        });
        const totalExpenses = expenses.reduce((acc, curr) => acc + curr.amount, 0);

        // Inject live totals into the response
        res.json({
            ...shift,
            totalCashSales: cashSales,
            totalCardSales: cardSales,
            totalOnlineSales: onlineSales,
            totalExpenses,
            totalSales,
            liveExpectedCash: shift.openingCash + cashSales - totalExpenses
        });
    } catch (err) {
        console.error('Error in getCurrentShift:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};
