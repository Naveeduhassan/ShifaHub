// controllers/customerController.js
import Customer from '../models/Customer.js';
import CustomerLedger from '../models/CustomerLedger.js';
import { body, validationResult } from 'express-validator';
import mongoose from 'mongoose';

export const validateCustomer = [
    body('name')
        .notEmpty().withMessage('Name is required')
        .trim()
        .isLength({ max: 100 }).withMessage('Name too long'),
    body('phone')
        .notEmpty().withMessage('Phone is required')
        .matches(/^[+]?[0-9\s\-()]{10,20}$/)
        .withMessage('Invalid phone number'),
    body('email')
        .optional()
        .isEmail().withMessage('Invalid email')
        .normalizeEmail(),
    body('address')
        .optional()
        .isLength({ max: 200 }).withMessage('Address too long'),
    body('totalPurchases')
        .optional()
        .isNumeric().withMessage('Total amount must be a number')
        .custom(value => value >= 0).withMessage('Total amount cannot be negative')
    ,
    body('discount')
        .optional()
        .isNumeric().withMessage('Discount must be a number')
        .custom(v => v >= 0).withMessage('Discount cannot be negative'),
    body('credit')
        .optional()
        .isNumeric().withMessage('Credit must be a number')
        .custom(v => v >= 0).withMessage('Credit cannot be negative'),
    body('paidAmount')
        .optional()
        .isNumeric().withMessage('Paid amount must be a number')
        .custom(v => v >= 0).withMessage('Paid amount cannot be negative')
];

// ✅ Add New Customer
export const addCustomer = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    const { name, phone, email, address, customerType = 'Regular', medicineHistory = [], totalPurchases = 0, discount = 0, paidAmount = 0 } = req.body;
    const storeId = req.storeId;

    try {
        const existing = await Customer.findOne({ phone, storeId });
        if (existing) {
            return res.status(400).json({ msg: 'Customer with this phone already exists' });
        }

        // Compute outstanding automatically: total - paid - discount
        const parsedTotal = parseFloat(totalPurchases) || 0;
        const parsedPaid = parseFloat(paidAmount) || 0;
        const parsedDiscount = parseFloat(discount) || 0;
        const computedOutstanding = Math.max(0, parsedTotal - parsedPaid - parsedDiscount);

        const customer = new Customer({
            storeId,
            name,
            phone,
            email,
            address,
            customerType,
            medicineHistory: [],
            totalPurchases: parsedTotal,
            outstandingBalance: computedOutstanding,
            discount: parsedDiscount,
            paidAmount: parsedPaid
        });

        await customer.save();
        res.status(201).json({
            msg: 'Customer added successfully',
            customer
        });
    } catch (err) {
        console.error('Add Customer Error:', err);
        if (err.name === 'ValidationError') {
            const errors = Object.values(err.errors).map(e => ({ msg: e.message, param: e.path }));
            return res.status(400).json({ errors });
        }
        if (err.code === 11000) {
            return res.status(400).json({ msg: 'Duplicate key error', detail: err.keyValue });
        }
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get Customers (Paginated)
export const getCustomers = async (req, res) => {
    const { page = 1, limit = 20, q = '', hasBalance } = req.query;
    const storeId = req.storeId;

    try {
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

        const filter = { storeId };

        if (hasBalance === 'true') {
            filter.outstandingBalance = { $gt: 0 };
        }
        if (q.trim()) {
            const escapeRegex = (str) => str.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            const safeQuery = escapeRegex(q.trim());
            filter.$or = [
                { name: { $regex: safeQuery, $options: 'i' } },
                { phone: { $regex: safeQuery, $options: 'i' } }
            ];
        }

        const skip = (pageNum - 1) * limitNum;
        const customers = await Customer.find(filter)
            .skip(skip)
            .limit(limitNum)
            .sort({ name: 1 });

        const total = await Customer.countDocuments(filter);

        res.json({
            customers,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total,
                pages: Math.ceil(total / limitNum)
            }
        });
    } catch (err) {
        console.error('Get Customers Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Update Customer
export const updateCustomer = async (req, res) => {
    const { id } = req.params;
    const { name, phone, email, address, customerType, medicineHistory, totalPurchases, discount, paidAmount } = req.body;
    const storeId = req.storeId;

    // Validate phone uniqueness (excluding self)
    if (phone) {
        const existing = await Customer.findOne({
            phone,
            storeId,
            _id: { $ne: id }
        });
        if (existing) {
            return res.status(400).json({ msg: 'Phone number already in use' });
        }
    }

    try {
        const updateData = {};
        if (name !== undefined) updateData.name = name;
        if (phone !== undefined) updateData.phone = phone;
        if (email !== undefined) updateData.email = email?.toLowerCase();
        if (address !== undefined) updateData.address = address;
        if (customerType !== undefined) updateData.customerType = customerType;
        if (totalPurchases !== undefined) updateData.totalPurchases = parseFloat(totalPurchases) || 0;
        if (discount !== undefined) updateData.discount = parseFloat(discount) || 0;
        if (paidAmount !== undefined) updateData.paidAmount = parseFloat(paidAmount) || 0;
        // Recompute outstandingBalance if any of the financial fields changed
        if (totalPurchases !== undefined || discount !== undefined || paidAmount !== undefined) {
            const tp = totalPurchases !== undefined ? parseFloat(totalPurchases) || 0 : undefined;
            const d = discount !== undefined ? parseFloat(discount) || 0 : undefined;
            const p = paidAmount !== undefined ? parseFloat(paidAmount) || 0 : undefined;
            // We'll compute based on provided values or fall back to existing document values
            const existing = await Customer.findOne({ _id: id, storeId }).lean();
            const finalTotal = tp !== undefined ? tp : (existing.totalPurchases || 0);
            const finalDiscount = d !== undefined ? d : (existing.discount || 0);
            const finalPaid = p !== undefined ? p : (existing.paidAmount || 0);
            updateData.outstandingBalance = Math.max(0, finalTotal - finalPaid - finalDiscount);
        }
        if (medicineHistory !== undefined) {
            updateData.medicineHistory = medicineHistory;
        }

        const customer = await Customer.findOneAndUpdate(
            { _id: id, storeId },
            updateData,
            { new: true, runValidators: true, context: 'query' }
        );

        if (!customer) {
            return res.status(404).json({ msg: 'Customer not found' });
        }

        res.json({ msg: 'Customer updated successfully', customer });
    } catch (err) {
        console.error('Update Customer Error:', err);
        if (err.name === 'ValidationError') {
            const errors = Object.values(err.errors).map(e => ({ msg: e.message, param: e.path }));
            return res.status(400).json({ errors });
        }
        if (err.code === 11000) {
            return res.status(400).json({ msg: 'Duplicate key error', detail: err.keyValue });
        }
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get Single Customer
export const getCustomerById = async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ msg: 'Invalid customer ID' });
    }

    try {
        const customer = await Customer.findOne({
            _id: req.params.id,
            storeId: req.storeId
        });

        if (!customer) {
            return res.status(404).json({ msg: 'Customer not found' });
        }

        res.json(customer);
    } catch (err) {
        console.error('Get Customer Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get Customer Profile & History (Sales/Medicines)
export const getCustomerHistory = async (req, res) => {
    const { id } = req.params;
    const storeId = req.storeId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ msg: 'Invalid customer ID' });
    }

    try {
        const customer = await Customer.findOne({ _id: id, storeId });
        if (!customer) return res.status(404).json({ msg: 'Customer not found' });

        // Fetch sales history specifically for this customer ID if available, otherwise phone
        const sales = await mongoose.model('Sale').find({
            storeId,
            $or: [
                { customerId: id },
                { customerPhone: customer.phone }
            ]
        }).sort({ createdAt: -1 });

        // Extract and aggregate medicine history from sales
        // We also want to include any existing history in the customer record
        const medicineHistoryMap = new Map();

        // 1. Start with dedicated history in customer record
        if (customer.medicineHistory && customer.medicineHistory.length > 0) {
            customer.medicineHistory.forEach(item => {
                const key = item.name;
                if (!medicineHistoryMap.has(key)) {
                    medicineHistoryMap.set(key, {
                        name: item.name,
                        quantity: 0,
                        price: item.price,
                        date: item.date
                    });
                }
                const existing = medicineHistoryMap.get(key);
                existing.quantity += (item.quantity || 0);
                if (new Date(item.date) > new Date(existing.date)) {
                    existing.date = item.date;
                    existing.price = item.price;
                }
            });
        }

        // 2. Supplement with history from actual sales (to ensure real-time)
        sales.forEach(sale => {
            sale.items.forEach(item => {
                const key = item.name;
                if (!medicineHistoryMap.has(key)) {
                    medicineHistoryMap.set(key, {
                        name: item.name,
                        quantity: 0,
                        price: item.salePrice,
                        date: sale.createdAt
                    });
                }
                const entry = medicineHistoryMap.get(key);
                entry.quantity += (item.quantity || 0);
                if (new Date(sale.createdAt) > new Date(entry.date)) {
                    entry.date = sale.createdAt;
                    entry.price = item.salePrice;
                }
            });
        });

        const medicineHistory = Array.from(medicineHistoryMap.values())
            .sort((a, b) => new Date(b.date) - new Date(a.date));

        // Sort udhar history by date (newest first)
        const sortedUdharHistory = [...(customer.udharHistory || [])].sort((a, b) => new Date(b.date) - new Date(a.date));

        // Compute udhar / aggregate metrics
        const numberOfSales = sales.length;
        const numberOfMedicines = medicineHistory.length;
        const totalFromSales = sales.reduce((acc, s) => acc + (parseFloat(s.subtotal) || 0), 0);
        const totalAmount = (customer.totalPurchases && customer.totalPurchases > 0) ? customer.totalPurchases : totalFromSales;
        const paidAmount = customer.paidAmount || 0;
        const discountAmount = customer.discount || 0;
        const remainingDue = customer.outstandingBalance || 0;
        const customerType = customer.customerType || 'Regular';

        res.json({
            customer,
            medicineHistory,
            udharHistory: sortedUdharHistory,
            aggregates: {
                numberOfSales,
                numberOfMedicines,
                totalAmount,
                paidAmount,
                discountAmount,
                remainingDue,
                customerType
            }
        });
    } catch (err) {
        console.error('Customer History Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Record Payment (Clear Dues) - Synchronized with Ledger
export const recordPayment = async (req, res) => {
    const { id } = req.params;
    const { amount, paymentMethod = 'cash', description = '', date } = req.body;
    const storeId = req.storeId;
    const userId = req.userId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ msg: 'Invalid customer ID' });
    }

    const paymentAmount = parseFloat(amount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
        return res.status(400).json({ msg: 'Invalid payment amount' });
    }

    const session = await mongoose.startSession();
    try {
        session.startTransaction();
        const customer = await Customer.findOne({ _id: id, storeId }).session(session);
        if (!customer) throw new Error('Customer not found');

        const prevBalance = customer.outstandingBalance || 0;
        const newBalance = Math.max(0, prevBalance - paymentAmount);

        // 1. Create Ledger Entry
        const ledgerEntry = new CustomerLedger({
            storeId,
            customerId: id,
            type: 'Payment',
            description: description || 'Payment Received (Profile)',
            paidAmount: paymentAmount,
            balance: -paymentAmount,
            runningBalance: newBalance,
            paymentMethod,
            date: date || new Date(),
            createdBy: userId,
        });
        await ledgerEntry.save({ session });

        // 2. Update Customer Profile
        customer.outstandingBalance = newBalance;
        customer.paidAmount = (customer.paidAmount || 0) + paymentAmount;

        customer.udharHistory.push({
            date: date || new Date(),
            amount: paymentAmount,
            description: description,
            paid: true,
            paidDate: new Date()
        });

        await customer.save({ session });
        await session.commitTransaction();

        // Populate createdBy for the response
        await ledgerEntry.populate('createdBy', 'name employeeId');

        res.json({
            msg: 'Payment recorded and synced with ledger',
            customer,
            ledgerEntry // Return this for receipt generation
        });
    } catch (err) {
        if (session.inTransaction()) await session.abortTransaction();

        // Fallback for standalone MongoDB (No Transactions)
        if (err.message.includes('replica set member') || err.message.includes('Transaction numbers')) {
            try {
                const customer = await Customer.findOne({ _id: id, storeId });
                const prevBalance = customer.outstandingBalance || 0;
                const newBalance = Math.max(0, prevBalance - paymentAmount);

                const ledgerEntry = new CustomerLedger({
                    storeId, customerId: id, type: 'Payment',
                    description: description || 'Payment Received (Profile)',
                    paidAmount: paymentAmount, balance: -paymentAmount,
                    runningBalance: newBalance, paymentMethod,
                    date: date || new Date(), createdBy: userId,
                });
                await ledgerEntry.save();

                customer.outstandingBalance = newBalance;
                customer.paidAmount = (customer.paidAmount || 0) + paymentAmount;
                customer.udharHistory.push({
                    date: date || new Date(), amount: paymentAmount,
                    description: description, paid: true, paidDate: new Date()
                });
                await customer.save();

                await ledgerEntry.populate('createdBy', 'name employeeId');
                return res.json({ msg: 'Payment recorded (standalone mode)', customer, ledgerEntry });
            } catch (fallbackErr) {
                return res.status(400).json({ msg: fallbackErr.message });
            }
        }

        console.error('Record Payment Error:', err.message);
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
    }
};

// ✅ Add Udhar (Credit) - Synchronized with Ledger
export const addUdhar = async (req, res) => {
    const { id } = req.params;
    const { amount, description = '', invoiceNumber, date } = req.body;
    const storeId = req.storeId;
    const userId = req.userId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ msg: 'Invalid customer ID' });
    }

    const udharAmount = parseFloat(amount);
    if (isNaN(udharAmount) || udharAmount <= 0) {
        return res.status(400).json({ msg: 'Invalid udhar amount' });
    }

    const session = await mongoose.startSession();
    try {
        session.startTransaction();
        const customer = await Customer.findOne({ _id: id, storeId }).session(session);
        if (!customer) throw new Error('Customer not found');

        const prevBalance = customer.outstandingBalance || 0;
        const newBalance = prevBalance + udharAmount;

        // 1. Create Ledger Entry
        const ledgerEntry = new CustomerLedger({
            storeId,
            customerId: id,
            type: 'Sale', // Manually added credit acts like a sale
            description: description || `Manual Udhar: ${invoiceNumber || 'N/A'}`,
            totalAmount: udharAmount,
            balance: udharAmount,
            runningBalance: newBalance,
            date: date || new Date(),
            createdBy: userId,
        });
        await ledgerEntry.save({ session });

        // 2. Update Customer Profile
        customer.outstandingBalance = newBalance;
        customer.totalPurchases = (customer.totalPurchases || 0) + udharAmount;
        customer.customerType = 'Credit';

        customer.udharHistory.push({
            date: date || new Date(),
            amount: udharAmount,
            description: description,
            invoiceNumber: invoiceNumber,
            paid: false
        });

        await customer.save({ session });
        await session.commitTransaction();

        res.json({ msg: 'Udhar recorded and synced with ledger', customer });
    } catch (err) {
        if (session.inTransaction()) await session.abortTransaction();

        // Fallback for standalone MongoDB (No Transactions)
        if (err.message.includes('replica set member') || err.message.includes('Transaction numbers')) {
            try {
                const customer = await Customer.findOne({ _id: id, storeId });
                const prevBalance = customer.outstandingBalance || 0;
                const newBalance = prevBalance + udharAmount;

                const ledgerEntry = new CustomerLedger({
                    storeId, customerId: id, type: 'Sale',
                    description: description || `Manual Udhar: ${invoiceNumber || 'N/A'}`,
                    totalAmount: udharAmount, balance: udharAmount,
                    runningBalance: newBalance, date: date || new Date(),
                    createdBy: userId,
                });
                await ledgerEntry.save();

                customer.outstandingBalance = newBalance;
                customer.totalPurchases = (customer.totalPurchases || 0) + udharAmount;
                customer.customerType = 'Credit';
                customer.udharHistory.push({
                    date: date || new Date(), amount: udharAmount,
                    description: description, invoiceNumber: invoiceNumber, paid: false
                });
                await customer.save();
                return res.json({ msg: 'Udhar recorded (standalone mode)', customer });
            } catch (fallbackErr) {
                return res.status(400).json({ msg: fallbackErr.message });
            }
        }

        console.error('Add Udhar Error:', err.message);
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
    }
};

// ✅ Get Customer Udhar History
export const getCustomerUdharHistory = async (req, res) => {
    const { id } = req.params;
    const storeId = req.storeId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ msg: 'Invalid customer ID' });
    }

    try {
        const customer = await Customer.findOne({ _id: id, storeId });
        if (!customer) return res.status(404).json({ msg: 'Customer not found' });

        // Sort udhar history by date (newest first)
        const sortedUdharHistory = [...customer.udharHistory].sort((a, b) => new Date(b.date) - new Date(a.date));

        res.json({
            customerName: customer.name,
            outstandingBalance: customer.outstandingBalance,
            udharHistory: sortedUdharHistory
        });
    } catch (err) {
        console.error('Get Udhar History Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Create Customer (for admin to create customers manually)
export const createCustomer = async (req, res) => {
    const { name, phone, email, address, customerType = 'Regular', totalPurchases = 0, discount = 0, paidAmount = 0 } = req.body;
    const storeId = req.storeId;

    try {
        // Check if customer with this phone already exists
        const existing = await Customer.findOne({ phone, storeId });
        if (existing) {
            return res.status(400).json({ msg: 'Customer with this phone already exists' });
        }

        // Compute outstanding automatically: total - paid - discount
        const parsedTotal = parseFloat(totalPurchases) || 0;
        const parsedPaid = parseFloat(paidAmount) || 0;
        const parsedDiscount = parseFloat(discount) || 0;
        const computedOutstanding = Math.max(0, parsedTotal - parsedPaid - parsedDiscount);

        const customer = new Customer({
            storeId,
            name,
            phone,
            email,
            address,
            customerType,
            medicineHistory: [],
            totalPurchases: parsedTotal,
            outstandingBalance: computedOutstanding,
            discount: parsedDiscount,
            paidAmount: parsedPaid
        });

        await customer.save();
        res.status(201).json({
            msg: 'Customer created successfully',
            customer
        });
    } catch (err) {
        console.error('Create Customer Error:', err);
        if (err.name === 'ValidationError') {
            const errors = Object.values(err.errors).map(e => ({ msg: e.message, param: e.path }));
            return res.status(400).json({ errors });
        }
        if (err.code === 11000) {
            return res.status(400).json({ msg: 'Duplicate key error', detail: err.keyValue });
        }
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Delete Customer
export const deleteCustomer = async (req, res) => {
    const { id } = req.params;
    const storeId = req.storeId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ msg: 'Invalid customer ID' });
    }

    try {
        const customer = await Customer.findOneAndDelete({ _id: id, storeId });
        if (!customer) {
            return res.status(404).json({ msg: 'Customer not found' });
        }
        res.json({ msg: 'Customer deleted successfully' });
    } catch (err) {
        console.error('Delete Customer Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};
// ✅ Generate Customer Statement PDF
export const generateCustomerStatement = async (req, res) => {
    const { id } = req.params;
    const { startDate, endDate } = req.query;
    const storeId = req.user.storeId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ msg: 'Invalid customer ID' });
    }

    try {
        const customer = await Customer.findOne({ _id: id, storeId });
        if (!customer) return res.status(404).json({ msg: 'Customer not found' });

        const store = await mongoose.model('Store').findById(storeId);

        // Date Range
        const start = startDate ? new Date(startDate) : new Date(new Date().setDate(new Date().getDate() - 30));
        const end = endDate ? new Date(endDate) : new Date();
        end.setHours(23, 59, 59, 999);

        // Fetch Ledger Entries
        const ledgerEntries = await CustomerLedger.find({
            storeId,
            customerId: id,
            date: { $gte: start, $lte: end }
        }).sort({ date: 1 });

        // Calculate Opening Balance
        // Sum of all entries BEFORE start date
        const prevEntries = await CustomerLedger.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    customerId: new mongoose.Types.ObjectId(id),
                    date: { $lt: start }
                }
            },
            {
                $group: {
                    _id: null,
                    balanceChange: { $sum: '$balance' }
                }
            }
        ]);
        const openingBalance = prevEntries.length > 0 ? prevEntries[0].balanceChange : 0;

        // PDF Generation
        const PDFDocument = (await import('pdfkit')).default;
        const doc = new PDFDocument({ margin: 40, size: 'A4' });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename=Statement-${customer.name}-${Date.now()}.pdf`);
        doc.pipe(res);

        // Header (Modern Minimalist)
        doc.fillColor('#000000').font('Helvetica-Bold').fontSize(24).text('SHIFAHUB', 40, 50);
        doc.fontSize(10).font('Helvetica-Bold').text('ACCOUNT STATEMENT', 40, 80);
        
        doc.font('Helvetica').fillColor('#4a5568').fontSize(9);
        doc.text(store?.name?.toUpperCase() || '', 40, 95);
        doc.text(store?.address || '', 40, 107, { width: 300 });

        // Meta Info (Right Side)
        const metaX = 400;
        doc.fillColor('#000000').font('Helvetica-Bold').text('CUSTOMER DETAILS', metaX, 50);
        doc.font('Helvetica').fillColor('#4a5568');
        doc.text(customer.name.toUpperCase(), metaX, 65);
        doc.text(`PHONE: ${customer.phone}`, metaX, 77);
        doc.text(`PERIOD: ${start.toLocaleDateString('en-GB')} - ${end.toLocaleDateString('en-GB')}`, metaX, 89);

        // Header Line
        doc.moveTo(40, 130).lineTo(555, 130).lineWidth(0.5).stroke('#000000');

        // Table Header
        let y = 150;
        const dateX = 40;
        const descX = 120;
        const debitX = 320;
        const creditX = 410;
        const balX = 490;

        doc.rect(40, y, 515, 20).fill('#f8fafc');
        doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8);
        doc.text('DATE', dateX + 10, y + 6);
        doc.text('DESCRIPTION / REFERENCE', descX, y + 6);
        doc.text('DEBIT', debitX, y + 6, { width: 70, align: 'right' });
        doc.text('CREDIT', creditX, y + 6, { width: 70, align: 'right' });
        doc.text('BALANCE', balX, y + 6, { width: 65, align: 'right' });
        
        doc.moveTo(40, y + 20).lineTo(555, y + 20).lineWidth(0.5).stroke('#000000');
        y += 28;

        let currentBalance = openingBalance;

        // Opening Balance Row
        doc.fillColor('#4a5568').font('Helvetica').fontSize(9);
        doc.text(start.toLocaleDateString('en-GB'), dateX + 10, y);
        doc.text('OPENING BALANCE', descX, y);
        doc.font('Helvetica-Bold').fillColor('#000000').text(openingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 }), balX, y, { width: 65, align: 'right' });
        
        doc.moveTo(40, y + 15).lineTo(555, y + 15).lineWidth(0.1).stroke('#e2e8f0');
        y += 25;

        // Entries
        ledgerEntries.forEach(entry => {
            if (y > 750) {
                doc.addPage();
                y = 50;
            }

            const dateStr = new Date(entry.date).toLocaleDateString('en-GB');
            const desc = (entry.description || entry.type).toUpperCase();
            const debit = entry.balance > 0 ? entry.balance : 0;
            const credit = entry.balance < 0 ? Math.abs(entry.balance) : 0;
            currentBalance += entry.balance;

            doc.font('Helvetica').fillColor('#4a5568').fontSize(9);
            doc.text(dateStr, dateX + 10, y);
            doc.text(desc.substring(0, 40), descX, y);
            
            if (debit > 0) doc.text(debit.toLocaleString(undefined, { minimumFractionDigits: 2 }), debitX, y, { width: 70, align: 'right' });
            if (credit > 0) doc.text(credit.toLocaleString(undefined, { minimumFractionDigits: 2 }), creditX, y, { width: 70, align: 'right' });
            
            doc.font('Helvetica-Bold').fillColor('#000000').text(currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 }), balX, y, { width: 65, align: 'right' });

            doc.moveTo(40, y + 15).lineTo(555, y + 15).lineWidth(0.1).stroke('#e2e8f0');
            y += 25;
        });

        // Summary Box
        y += 10;
        if (y > 700) { doc.addPage(); y = 50; }
        
        doc.rect(320, y, 235, 40).lineWidth(0.2).stroke('#000000');
        doc.fillColor('#000000').font('Helvetica-Bold').fontSize(10);
        doc.text('TOTAL OUTSTANDING BALANCE', 335, y + 15);
        doc.fontSize(12).text(`PKR ${currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 440, y + 15, { width: 100, align: 'right' });

        // Footer
        doc.fillColor('#94a3b8').font('Helvetica').fontSize(7).text('SHIFAHUB DIGITAL LEDGER SYSTEM | VERIFIED DOCUMENT', 40, 782, { align: 'center', width: 515 });
        doc.fillColor('#cbd5e1').fontSize(6).text('SOFTWARE BY : NH TECHLABS', 40, 790, { align: 'center', width: 515 });

        doc.end();

    } catch (err) {
        console.error('Statement PDF Error:', err);
        res.status(500).json({ msg: 'Server error generating statement' });
    }
};
