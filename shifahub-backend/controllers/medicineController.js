// controllers/medicineController.js
import Medicine from '../models/Medicine.js';
import { body, validationResult } from 'express-validator';
import mongoose from 'mongoose';

export const validateMedicine = [
    body('name').notEmpty().withMessage('Medicine name is required').trim().isLength({ max: 200 }),
    body('batchNumber').notEmpty().withMessage('Batch number is required').trim().isLength({ max: 50 }),
    body('expiry').isISO8601().withMessage('Valid expiry date (YYYY-MM-DD) required'),
    body('purchasePrice').isFloat({ min: 0 }).withMessage('Purchase price must be non-negative'),
    body('salePrice').isFloat({ min: 0 }).withMessage('Sale price must be non-negative'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be non-negative'),
    body('supplier').notEmpty().withMessage('Supplier is required').trim().isLength({ max: 100 }),
    body('category')
        .optional()
        .isIn(['Tablet', 'Syrup', 'Injection', 'Cream', 'Others'])
        .withMessage('Invalid category'),
];

// ✅ Add Medicine
export const addMedicine = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { name, batchNumber, expiry, purchasePrice, salePrice, stock, supplier, category } = req.body;
    const storeId = req.storeId;

    // ✅ Enforce Max Medicine Limit
    try {
        const plan = req.store.subscriptionId?.planId;
        if (plan) {
            const currentMedicineCount = await Medicine.countDocuments({ storeId });
            if (currentMedicineCount >= plan.maxMedicines) {
                return res.status(400).json({
                    msg: `Upgrade Plan! You have reached your limit of ${plan.maxMedicines} medicines.`
                });
            }
        }
    } catch (err) {
        console.error('Limit Check Error:', err);
        return res.status(500).json({ msg: 'Error checking limits' });
    }

    try {
        const existing = await Medicine.findOne({ batchNumber: batchNumber.toUpperCase(), storeId });
        if (existing) {
            return res.status(400).json({ msg: 'Batch number already exists' });
        }

        const medicine = new Medicine({
            storeId,
            name,
            batchNumber: batchNumber.toUpperCase(), // ✅ Consistent casing
            expiry: new Date(expiry),
            purchasePrice: parseFloat(purchasePrice),
            salePrice: parseFloat(salePrice),
            stock: parseInt(stock, 10),
            supplier,
            category,
        });

        await medicine.save();
        res.status(201).json({ msg: 'Medicine added', medicine });
    } catch (err) {
        console.error('Add Medicine Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get Medicines
export const getMedicines = async (req, res) => {
    const {
        page = 1,
        limit = 20,
        sortBy = 'name',
        order = 'asc',
        category
    } = req.query;

    const storeId = req.storeId;
    const filter = { storeId };

    // ✅ Add search
    if (req.query.q) {
        const escapeRegex = (str) => str.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const safeQuery = escapeRegex(req.query.q.trim());
        filter.$or = [
            { name: { $regex: safeQuery, $options: 'i' } },
            { batchNumber: { $regex: safeQuery, $options: 'i' } },
        ];
    }

    if (category && ['Tablet', 'Syrup', 'Injection', 'Cream', 'Others'].includes(category)) {
        filter.category = category;
    }

    try {
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const sortOrder = order === 'desc' ? -1 : 1;

        // ✅ Handle Special Filters
        if (req.query.filter) {
            const today = new Date();
            const store = await mongoose.model('Store').findById(storeId);
            const alertDays = store?.alertDays || 30;
            const thresholdDate = new Date();
            thresholdDate.setDate(today.getDate() + alertDays);

            if (req.query.filter === 'outOfStock') {
                filter.stock = 0;
            } else if (req.query.filter === 'lowStock') {
                filter.$expr = { $lte: ['$stock', '$minStock'] };
            } else if (req.query.filter === 'expiringSoon') {
                filter.expiry = { $gte: today, $lte: thresholdDate };
            }
        }

        const medicines = await Medicine.find(filter)
            .sort({ [sortBy]: sortOrder })
            .skip((pageNum - 1) * limitNum)
            .limit(limitNum);

        const total = await Medicine.countDocuments(filter);

        // ✅ Get counts for summary cards
        const today = new Date();
        const store = await mongoose.model('Store').findById(storeId);
        const alertDays = store?.alertDays || 30;
        const thresholdDate = new Date();
        thresholdDate.setDate(today.getDate() + alertDays);

        const [outOfStockCount, lowStockCount, expiringSoonCount] = await Promise.all([
            Medicine.countDocuments({ storeId, stock: 0 }),
            Medicine.countDocuments({ storeId, $expr: { $lte: ['$stock', '$minStock'] } }),
            Medicine.countDocuments({ storeId, expiry: { $gte: today, $lte: thresholdDate } })
        ]);

        res.json({
            medicines,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total,
                pages: Math.ceil(total / limitNum),
            },
            extra: {
                outOfStockCount,
                lowStockCount,
                expiringSoonCount
            }
        });
    } catch (err) {
        console.error('Get Medicines Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Search Medicines
export const searchMedicines = async (req, res) => {
    const { q = '' } = req.query;
    const storeId = req.storeId;

    if (!q.trim()) {
        return res.json({ medicines: [] });
    }

    const escapeRegex = (str) => str.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const safeQuery = escapeRegex(q.trim());

    try {
        const medicines = await Medicine.find({
            storeId,
            $or: [
                { name: { $regex: safeQuery, $options: 'i' } },
                { batchNumber: { $regex: safeQuery, $options: 'i' } },
            ],
        }).limit(20);

        res.json({ medicines });
    } catch (err) {
        console.error('Search Medicines Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get Expiring Medicines
export const getExpiringMedicines = async (req, res) => {
    const storeId = req.storeId;
    try {
        const store = await mongoose.model('Store').findById(storeId);
        const thresholdDays = store?.alertDays || 30;
        const today = new Date();
        const thresholdDate = new Date(today);
        thresholdDate.setDate(today.getDate() + thresholdDays);

        const medicines = await Medicine.find({
            storeId,
            expiry: { $gte: today, $lte: thresholdDate }
        }).sort({ expiry: 1 }).limit(10);

        res.json({ medicines });
    } catch (err) {
        console.error('Get Expiring Medicines Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get Medicine by ID
export const getMedicineById = async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ msg: 'Invalid medicine ID' });
    }

    try {
        const medicine = await Medicine.findOne({
            _id: req.params.id,
            storeId: req.storeId,
        });

        if (!medicine) {
            return res.status(404).json({ msg: 'Medicine not found' });
        }

        res.json(medicine);
    } catch (err) {
        console.error('Get Medicine Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Update Medicine
export const updateMedicine = async (req, res) => {
    const { name, batchNumber, expiry, purchasePrice, salePrice, stock, supplier, category } = req.body;
    const storeId = req.storeId;

    try {
        const medicine = await Medicine.findOne({
            _id: req.params.id,
            storeId,
        });

        if (!medicine) {
            return res.status(404).json({ msg: 'Medicine not found' });
        }

        if (batchNumber && batchNumber.toUpperCase() !== medicine.batchNumber) {
            const duplicate = await Medicine.findOne({
                batchNumber: batchNumber.toUpperCase(),
                storeId,
                _id: { $ne: medicine._id }
            });
            if (duplicate) {
                return res.status(400).json({ msg: 'Batch number already in use' });
            }
        }

        // Update fields
        if (name !== undefined) medicine.name = name;
        if (batchNumber !== undefined) medicine.batchNumber = batchNumber.toUpperCase();
        if (expiry !== undefined) medicine.expiry = new Date(expiry);
        if (purchasePrice !== undefined) medicine.purchasePrice = parseFloat(purchasePrice);
        if (salePrice !== undefined) medicine.salePrice = parseFloat(salePrice);
        if (stock !== undefined) medicine.stock = parseInt(stock, 10);
        if (supplier !== undefined) medicine.supplier = supplier;
        if (category !== undefined) medicine.category = category;

        await medicine.save();
        res.json({ msg: 'Medicine updated', medicine });
    } catch (err) {
        console.error('Update Medicine Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Delete Medicine
export const deleteMedicine = async (req, res) => {
    try {
        const medicine = await Medicine.findOneAndDelete({
            _id: req.params.id,
            storeId: req.storeId,
        });

        if (!medicine) {
            return res.status(404).json({ msg: 'Medicine not found' });
        }

        res.json({ msg: 'Medicine deleted' });
    } catch (err) {
        console.error('Delete Medicine Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};