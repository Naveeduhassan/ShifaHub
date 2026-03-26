import mongoose from 'mongoose';
import Customer from '../models/Customer.js';
import Supplier from '../models/Supplier.js';
import CustomerLedger from '../models/CustomerLedger.js';
import SupplierLedger from '../models/SupplierLedger.js';
import Store from '../models/Store.js';
import moment from 'moment';
import PDFDocument from 'pdfkit';

/**
 * @desc    Get Customer Risk Report
 * @route   GET /api/financial-report/customer-risk
 * @access  Private
 */
export const getCustomerRiskReport = async (req, res) => {
    try {
        const { storeId } = req.user;

        // 1. Find customers with outstanding balance > 0
        const customers = await Customer.find({
            storeId,
            outstandingBalance: { $gt: 0 }
        }).select('name phone customerType outstandingBalance creditLimit lastPurchaseDate');

        // 2. Enhance with ledger data for aging
        const riskReport = await Promise.all(customers.map(async (customer) => {
            // Find last payment date
            const lastPayment = await CustomerLedger.findOne({
                storeId,
                customerId: customer._id,
                type: 'Payment'
            }).sort({ date: -1 });

            const daysSinceLastPayment = lastPayment
                ? moment().diff(moment(lastPayment.date), 'days')
                : moment().diff(moment(customer.createdAt), 'days');

            let riskLevel = 'Low';
            if (customer.outstandingBalance > customer.creditLimit) riskLevel = 'Critical';
            else if (daysSinceLastPayment > 60) riskLevel = 'High';
            else if (daysSinceLastPayment > 30 || customer.outstandingBalance > (customer.creditLimit * 0.8)) riskLevel = 'Medium';

            return {
                id: customer._id,
                name: customer.name,
                phone: customer.phone,
                type: customer.customerType,
                balance: customer.outstandingBalance,
                limit: customer.creditLimit,
                lastPaymentDate: lastPayment?.date || null,
                daysSinceLastPayment,
                riskLevel
            };
        }));

        // Sort by risk (Critical first)
        const sortedReport = riskReport.sort((a, b) => {
            const levels = { 'Critical': 0, 'High': 1, 'Medium': 2, 'Low': 3 };
            return levels[a.riskLevel] - levels[b.riskLevel] || b.balance - a.balance;
        });

        res.json(sortedReport);
    } catch (err) {
        console.error('Error in getCustomerRiskReport:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

/**
 * @desc    Get Supplier Payable Aging Report
 * @route   GET /api/financial-report/supplier-aging
 * @access  Private
 */
export const getSupplierAgingReport = async (req, res) => {
    try {
        const { storeId } = req.user;

        const suppliers = await Supplier.find({
            storeId,
            outstandingBalance: { $gt: 0 }
        }).select('name company phone outstandingBalance lastPurchaseDate');

        const aging = {
            current: { label: '0-30 Days', value: 0, count: 0, items: [] },
            overdue30: { label: '31-60 Days', value: 0, count: 0, items: [] },
            overdue60: { label: '61-90 Days', value: 0, count: 0, items: [] },
            critical: { label: '90+ Days', value: 0, count: 0, items: [] }
        };

        for (const supplier of suppliers) {
            // Find all unpaid purchase entries in ledger
            const unpaidPurchases = await SupplierLedger.find({
                storeId,
                supplierId: supplier._id,
                type: 'Purchase',
                balance: { $gt: 0 }
            }).sort({ date: 1 });

            for (const purchase of unpaidPurchases) {
                const daysOld = moment().diff(moment(purchase.date), 'days');

                let bucket = 'current';
                if (daysOld > 90) bucket = 'critical';
                else if (daysOld > 60) bucket = 'overdue60';
                else if (daysOld > 30) bucket = 'overdue30';

                aging[bucket].value += purchase.balance;
                aging[bucket].count += 1;
                aging[bucket].items.push({
                    supplierId: supplier._id,
                    supplierName: supplier.name,
                    company: supplier.company,
                    amount: purchase.balance,
                    daysOld,
                    date: purchase.date,
                    description: purchase.description
                });
            }
        }

        res.json(aging);
    } catch (err) {
        console.error('Error in getSupplierAgingReport:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

/**
 * @desc    Get Financial Health Summary
 * @route   GET /api/financial-report/health-metrics
 * @access  Private
 */
export const getFinancialHealthMetrics = async (req, res) => {
    try {
        const { storeId } = req.user;

        // 1. Total Receivables (Current Assets)
        const totalReceivables = await Customer.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId) } },
            { $group: { _id: null, total: { $sum: '$outstandingBalance' } } }
        ]);

        // 2. Total Payables (Current Liabilities)
        const totalPayables = await Supplier.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId) } },
            { $group: { _id: null, total: { $sum: '$outstandingBalance' } } }
        ]);

        // 3. Cash Flow (Income vs Expense in last 30 days)
        const thirtyDaysAgo = moment().subtract(30, 'days').toDate();

        const income = await CustomerLedger.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    type: 'Payment',
                    date: { $gte: thirtyDaysAgo }
                }
            },
            { $group: { _id: null, total: { $sum: '$paidAmount' } } }
        ]);

        const outgoing = await SupplierLedger.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    type: 'Payment',
                    date: { $gte: thirtyDaysAgo }
                }
            },
            { $group: { _id: null, total: { $sum: '$paidAmount' } } }
        ]);

        res.json({
            assets: {
                receivables: totalReceivables[0]?.total || 0,
            },
            liabilities: {
                payables: totalPayables[0]?.total || 0,
            },
            monthlyCashFlow: {
                in: income[0]?.total || 0,
                out: outgoing[0]?.total || 0,
                net: (income[0]?.total || 0) - (outgoing[0]?.total || 0)
            },
            ratios: {
                debtToAsset: (totalPayables[0]?.total || 0) / (totalReceivables[0]?.total || 1)
            }
        });
    } catch (err) {
        console.error('Error in getFinancialHealthMetrics:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

/**
 * @desc    Generate Full Capital Audit PDF
 * @route   GET /api/financial-report/capital-audit-pdf
 * @access  Private
 */
export const generateCapitalAuditPDF = async (req, res) => {
    try {
        const { storeId } = req.user;
        const store = await Store.findById(storeId);

        // 1. Fetch all required data
        const [health, customers, suppliers] = await Promise.all([
            // Health Metrics
            (async () => {
                const totalReceivables = await Customer.aggregate([
                    { $match: { storeId: new mongoose.Types.ObjectId(storeId) } },
                    { $group: { _id: null, total: { $sum: '$outstandingBalance' } } }
                ]);
                const totalPayables = await Supplier.aggregate([
                    { $match: { storeId: new mongoose.Types.ObjectId(storeId) } },
                    { $group: { _id: null, total: { $sum: '$outstandingBalance' } } }
                ]);
                return {
                    receivables: totalReceivables[0]?.total || 0,
                    payables: totalPayables[0]?.total || 0
                };
            })(),
            // Top Debtors (Risks)
            Customer.find({ storeId, outstandingBalance: { $gt: 0 } })
                .sort({ outstandingBalance: -1 })
                .limit(10)
                .select('name phone outstandingBalance creditLimit'),
            // Top Creditors (Aging)
            Supplier.find({ storeId, outstandingBalance: { $gt: 0 } })
                .sort({ outstandingBalance: -1 })
                .limit(10)
                .select('name company outstandingBalance')
        ]);

        const doc = new PDFDocument({ margin: 40, size: 'A4' });
        const chunks = [];
        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename=Capital-Audit-${moment().format('YYYYMMDD')}.pdf`);
            res.send(Buffer.concat(chunks));
        });

        // --- PDF Generation Logic (Modern Grayscale) ---
        const primaryColor = '#000000'; 
        const secondaryColor = '#4a5568';
        const borderColor = '#e2e8f0';
        const lightBg = '#f8fafc';

        // 1. Header
        doc.fillColor(primaryColor).font('Helvetica-Bold').fontSize(26).text('SHIFAHUB', 40, 50);
        doc.fontSize(10).font('Helvetica-Bold').text('EXECUTIVE CAPITAL AUDIT', 40, 80);
        
        doc.font('Helvetica').fillColor(secondaryColor).fontSize(9);
        doc.text(store?.name?.toUpperCase() || '', 40, 95);
        doc.text(`GENERATED: ${moment().format('DD MMMM YYYY | HH:mm')}`, 40, 107);

        // Header Line
        doc.moveTo(40, 125).lineTo(555, 125).lineWidth(0.5).stroke(primaryColor);

        let y = 150;

        // 2. Executive Summary
        doc.fillColor(primaryColor).font('Helvetica-Bold').fontSize(14).text('FINANCIAL POSITION SUMMARY', 40, y);
        y += 30;

        // Liquidity Grid (Simplified)
        const drawStat = (label, value, x, y) => {
            doc.rect(x, y, 160, 60).lineWidth(0.2).stroke(borderColor);
            doc.fillColor(secondaryColor).font('Helvetica-Bold').fontSize(8).text(label.toUpperCase(), x + 12, y + 15);
            doc.fillColor(primaryColor).fontSize(13).text(`PKR ${value.toLocaleString()}`, x + 12, y + 32);
        };

        drawStat('Total Receivables', health.receivables, 40, y);
        drawStat('Total Payables', health.payables, 215, y);
        drawStat('Net Capital', health.receivables - health.payables, 390, y);
        y += 100;

        // 3. Receivables Audit (Top Debtors)
        doc.fillColor(primaryColor).font('Helvetica-Bold').fontSize(12).text('TOP CUSTOMER RECEIVABLES', 40, y);
        y += 20;

        // Table Header
        doc.rect(40, y, 515, 22).fill(lightBg);
        doc.fillColor(primaryColor).font('Helvetica-Bold').fontSize(9);
        doc.text('CUSTOMER ENTITY', 55, y + 7);
        doc.text('CONTACT', 200, y + 7);
        doc.text('CREDIT LIMIT', 350, y + 7, { width: 80, align: 'right' });
        doc.text('OUTSTANDING', 450, y + 7, { width: 90, align: 'right' });
        
        doc.moveTo(40, y + 22).lineTo(555, y + 22).lineWidth(0.5).stroke(primaryColor);
        y += 22;

        doc.fillColor(primaryColor).font('Helvetica').fontSize(9);
        customers.forEach((c, i) => {
            if (y > 750) { doc.addPage(); y = 50; }
            
            doc.text(c.name.toUpperCase(), 55, y + 8);
            doc.text(c.phone || '-', 200, y + 8);
            doc.text(c.creditLimit?.toLocaleString() || '0', 350, y + 8, { width: 80, align: 'right' });
            doc.font('Helvetica-Bold').text(c.outstandingBalance.toLocaleString(), 450, y + 8, { width: 90, align: 'right' });
            
            doc.moveTo(40, y + 25).lineTo(555, y + 25).lineWidth(0.1).stroke(borderColor);
            doc.font('Helvetica');
            y += 25;
        });
        y += 35;

        // 4. Payables Audit (Top Creditors)
        if (y > 700) { doc.addPage(); y = 50; }
        doc.fillColor(primaryColor).font('Helvetica-Bold').fontSize(12).text('TOP SUPPLIER PAYABLES', 40, y);
        y += 20;

        // Table Header
        doc.rect(40, y, 515, 22).fill(lightBg);
        doc.fillColor(primaryColor).font('Helvetica-Bold').fontSize(9);
        doc.text('SUPPLIER / DISTRIBUTOR', 55, y + 7);
        doc.text('OUTSTANDING BALANCE', 400, y + 7, { width: 140, align: 'right' });
        
        doc.moveTo(40, y + 22).lineTo(555, y + 22).lineWidth(0.5).stroke(primaryColor);
        y += 22;

        suppliers.forEach((s, i) => {
            if (y > 750) { doc.addPage(); y = 50; }
            
            doc.fillColor(primaryColor).font('Helvetica').text(s.company?.toUpperCase() || s.name?.toUpperCase(), 55, y + 8);
            doc.font('Helvetica-Bold').text(s.outstandingBalance.toLocaleString(), 400, y + 8, { width: 140, align: 'right' });
            
            doc.moveTo(40, y + 25).lineTo(555, y + 25).lineWidth(0.1).stroke(borderColor);
            doc.font('Helvetica');
            y += 25;
        });

        // 5. Footer
        const finalY = 780;
        doc.moveTo(40, finalY).lineTo(555, finalY).lineWidth(0.2).stroke(borderColor);
        doc.fillColor(secondaryColor).font('Helvetica').fontSize(7).text('THIS IS A SYSTEM-GENERATED AUDIT REPORT FROM SHIFAHUB DIGITAL ECOSYSTEM. ALL FIGURES ARE SUBJECT TO RECONCILIATION.', 40, finalY + 8, { align: 'center', width: 515 });
        doc.fillColor('#cbd5e1').fontSize(6).text('SOFTWARE BY : NH TECHLABS', 40, finalY + 16, { align: 'center', width: 515 });

        doc.end();

    } catch (err) {
        console.error('Capital Audit PDF Error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};
