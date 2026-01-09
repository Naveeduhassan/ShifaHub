// controllers/ledgerController.js
import CustomerLedger from '../models/CustomerLedger.js';
import SupplierLedger from '../models/SupplierLedger.js';
import Customer from '../models/Customer.js';
import Supplier from '../models/Supplier.js';
import Sale from '../models/Sale.js';
import Purchase from '../models/Purchase.js';
import mongoose from 'mongoose';

// --- Customer Ledger ---

export const getCustomerLedger = async (req, res) => {
    try {
        const { customerId } = req.params;
        const storeId = req.user.storeId;

        const history = await CustomerLedger.find({ storeId, customerId })
            .sort({ date: -1 })
            .populate('saleId', 'invoiceNumber total paidAmount items')
            .populate('createdBy', 'name employeeId');

        const customer = await Customer.findById(customerId).select('name phone outstandingBalance');

        res.json({ history, customer });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const addCustomerPayment = async (req, res) => {
    const { customerId, amount, paymentMethod, receivedBy, description, date } = req.body;
    const storeId = req.user?.storeId;
    const userId = req.user?.id;

    if (!storeId) return res.status(403).json({ msg: 'No store context found.' });
    if (!customerId) return res.status(400).json({ msg: 'Customer ID is required.' });

    try {
        const amountNum = parseFloat(amount);
        if (isNaN(amountNum) || amountNum <= 0) throw new Error('Invalid amount');

        const session = await mongoose.startSession();
        try {
            session.startTransaction();
            const customer = await Customer.findOne({ _id: customerId, storeId }).session(session);
            if (!customer) throw new Error('Customer not found');

            const currentBalance = customer.outstandingBalance || 0;
            const ledgerEntry = new CustomerLedger({
                storeId, customerId, type: 'Payment',
                description: description || 'Payment Received',
                paidAmount: amountNum, balance: -amountNum,
                runningBalance: currentBalance - amountNum,
                receivedBy: receivedBy || 'System', paymentMethod: paymentMethod || 'cash',
                date: date || new Date(), createdBy: userId,
            });

            await ledgerEntry.save({ session });
            customer.outstandingBalance = Math.max(0, currentBalance - amountNum);
            customer.paidAmount = (customer.paidAmount || 0) + amountNum;
            await customer.save({ session });

            await session.commitTransaction();
            await ledgerEntry.populate('createdBy', 'name employeeId');
            res.status(201).json({ success: true, msg: 'Payment recorded', ledgerEntry });
        } catch (err) {
            if (session.inTransaction()) await session.abortTransaction();
            if (err.message.includes('replica set member') || err.message.includes('Transaction numbers')) {
                const customer = await Customer.findOne({ _id: customerId, storeId });
                const currentBalance = customer.outstandingBalance || 0;
                const ledgerEntry = new CustomerLedger({
                    storeId, customerId, type: 'Payment',
                    description: description || 'Payment Received',
                    paidAmount: amountNum, balance: -amountNum,
                    runningBalance: currentBalance - amountNum,
                    receivedBy: receivedBy || 'System', paymentMethod: paymentMethod || 'cash',
                    date: date || new Date(), createdBy: userId,
                });
                await ledgerEntry.save();
                customer.outstandingBalance = Math.max(0, currentBalance - amountNum);
                customer.paidAmount = (customer.paidAmount || 0) + amountNum;
                await customer.save();
                await ledgerEntry.populate('createdBy', 'name employeeId');
                return res.status(201).json({ success: true, msg: 'Payment recorded (standalone)', ledgerEntry });
            }
            throw err;
        } finally {
            session.endSession();
        }
    } catch (err) {
        res.status(400).json({ success: false, msg: err.message });
    }
};

// --- Supplier Ledger ---

export const getSupplierLedger = async (req, res) => {
    try {
        const { supplierId } = req.params;
        const storeId = req.user.storeId;

        const history = await SupplierLedger.find({ storeId, supplierId })
            .sort({ date: -1 })
            .populate('purchaseId', 'invoiceNumber totalAmount paidAmount');

        const supplier = await Supplier.findById(supplierId).select('company name phone outstandingBalance');

        res.json({ history, supplier });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const addSupplierPayment = async (req, res) => {
    const { supplierId, amount, paymentMethod, paidTo, description, date } = req.body;
    const storeId = req.user?.storeId;
    const userId = req.user?.id;

    if (!storeId) return res.status(403).json({ msg: 'No store context found.' });
    if (!supplierId) return res.status(400).json({ msg: 'Supplier ID is required.' });

    try {
        const amountNum = parseFloat(amount);
        if (isNaN(amountNum) || amountNum <= 0) throw new Error('Invalid amount');

        const session = await mongoose.startSession();
        try {
            session.startTransaction();
            const supplier = await Supplier.findOne({ _id: supplierId, storeId }).session(session);
            if (!supplier) throw new Error('Supplier not found');

            const ledgerEntry = new SupplierLedger({
                storeId, supplierId, type: 'Payment',
                description: description || 'Payment Made',
                paidAmount: amountNum, balance: -amountNum,
                runningBalance: (supplier.outstandingBalance || 0) - amountNum,
                paidTo: paidTo || 'Supplier', paymentMethod: paymentMethod || 'cash',
                date: date || new Date(), createdBy: userId,
            });

            await ledgerEntry.save({ session });
            supplier.outstandingBalance = Math.max(0, (supplier.outstandingBalance || 0) - amountNum);
            supplier.paidAmount = (supplier.paidAmount || 0) + amountNum;
            await supplier.save({ session });

            await session.commitTransaction();
            await ledgerEntry.populate('createdBy', 'name employeeId');
            res.status(201).json({ success: true, msg: 'Payment recorded', ledgerEntry });
        } catch (err) {
            if (session.inTransaction()) await session.abortTransaction();
            if (err.message.includes('replica set member') || err.message.includes('Transaction numbers')) {
                const supplier = await Supplier.findOne({ _id: supplierId, storeId });
                const ledgerEntry = new SupplierLedger({
                    storeId, supplierId, type: 'Payment',
                    description: description || 'Payment Made',
                    paidAmount: amountNum, balance: -amountNum,
                    runningBalance: (supplier.outstandingBalance || 0) - amountNum,
                    paidTo: paidTo || 'Supplier', paymentMethod: paymentMethod || 'cash',
                    date: date || new Date(), createdBy: userId,
                });
                await ledgerEntry.save();
                supplier.outstandingBalance = Math.max(0, (supplier.outstandingBalance || 0) - amountNum);
                supplier.paidAmount = (supplier.paidAmount || 0) + amountNum;
                await supplier.save();
                await ledgerEntry.populate('createdBy', 'name employeeId');
                return res.status(201).json({ success: true, msg: 'Payment recorded (standalone)', ledgerEntry });
            }
            throw err;
        } finally {
            session.endSession();
        }
    } catch (err) {
        res.status(400).json({ success: false, msg: err.message });
    }
};

// --- Admin Management ---

export const deleteLedgerEntry = async (req, res) => {
    const { id } = req.params;
    const storeId = req.user.storeId;

    try {
        const entry = await CustomerLedger.findOne({ _id: id, storeId });
        if (!entry) return res.status(404).json({ msg: 'Entry not found' });

        if (entry.type === 'Sale' || entry.type === 'Return') {
            return res.status(400).json({ msg: 'Cannot delete automated transaction entries directly. Void the sale/return instead.' });
        }

        // Revert customer balance
        const customer = await Customer.findById(entry.customerId);
        if (customer) {
            if (entry.type === 'Payment') {
                customer.outstandingBalance += entry.paidAmount;
                customer.paidAmount -= entry.paidAmount;
            }
            await customer.save();
        }
        await CustomerLedger.findByIdAndDelete(id);
        res.json({ msg: 'Entry deleted and balance reverted' });
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
};
