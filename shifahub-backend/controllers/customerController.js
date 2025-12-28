// controllers/customerController.js
import Customer from '../models/Customer.js';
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
    const { page = 1, limit = 20, q = '' } = req.query;
    const storeId = req.storeId;

    try {
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

        const filter = { storeId };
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

// ✅ Record Payment (Clear Dues)
export const recordPayment = async (req, res) => {
    const { id } = req.params;
    const { amount, paymentMethod = 'cash' } = req.body;
    const storeId = req.storeId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ msg: 'Invalid customer ID' });
    }

    const paymentAmount = parseFloat(amount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
        return res.status(400).json({ msg: 'Invalid payment amount' });
    }

    try {
        const customer = await Customer.findOne({ _id: id, storeId });
        if (!customer) return res.status(404).json({ msg: 'Customer not found' });

        // Update customer: decrease outstanding, increase paid amount
        customer.outstandingBalance = Math.max(0, customer.outstandingBalance - paymentAmount);
        customer.paidAmount = (customer.paidAmount || 0) + paymentAmount;

        await customer.save();

        res.json({
            msg: 'Payment recorded successfully',
            customer
        });
    } catch (err) {
        console.error('Record Payment Error:', err.message);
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