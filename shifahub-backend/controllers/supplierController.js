// controllers/supplierController.js
import Supplier from '../models/Supplier.js';
import SupplierLedger from '../models/SupplierLedger.js';
import Medicine from '../models/Medicine.js';
import Purchase from '../models/Purchase.js';
import { body, validationResult } from 'express-validator';
import mongoose from 'mongoose';

export const validateSupplier = [
    body('name').notEmpty().withMessage('Contact name is required').trim(),
    body('company').notEmpty().withMessage('Company name is required').trim(),
    body('phone').notEmpty().withMessage('Phone number is required').trim(),
    body('email').optional({ checkFalsy: true }).isEmail().withMessage('Invalid email'),
];

export const addSupplier = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { name, company, phone, email, address, notes } = req.body;
    const storeId = req.storeId;

    try {
        const existing = await Supplier.findOne({ phone, storeId });
        if (existing) {
            return res.status(400).json({ msg: 'A supplier with this phone number already exists' });
        }

        const supplier = new Supplier({
            storeId,
            name,
            company,
            phone,
            email,
            address,
            notes,
        });

        await supplier.save();
        res.status(201).json({ msg: 'Supplier added successfully', supplier });
    } catch (err) {
        console.error('Add Supplier Error:', err);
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

// ✅ Add Stock from Supplier (Professional Purchase & Ledger)
export const addStockFromSupplier = async (req, res) => {
    const { supplierId, medicines, paidAmount = 0, invoiceNumber, notes, purchaseDate } = req.body;
    const storeId = req.storeId;
    const userId = req.user?.id;

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const supplier = await Supplier.findOne({ _id: supplierId, storeId }).session(session);
        if (!supplier) throw new Error('Supplier not found');

        let totalPurchaseAmount = 0;
        const purchaseItems = [];

        for (const medData of medicines) {
            const { medicineId, quantity, purchasePrice, salePrice, batchNumber, expiry } = medData;

            const medicine = await Medicine.findOne({ _id: medicineId, storeId }).session(session);
            if (!medicine) throw new Error(`Medicine not found: ${medicineId}`);

            const qty = parseInt(quantity, 10);
            const pPrice = parseFloat(purchasePrice);
            const lineTotal = pPrice * qty;
            totalPurchaseAmount += lineTotal;

            // Update Medicine Stock and Batches
            medicine.totalStock += qty;

            // Check if batch exists, else add new
            const bIndex = medicine.batches.findIndex(b => b.batchNumber === batchNumber);
            if (bIndex > -1) {
                medicine.batches[bIndex].quantity += qty;
            } else {
                medicine.batches.push({
                    batchNumber,
                    quantity: qty,
                    purchasePrice: pPrice,
                    salePrice: parseFloat(salePrice) || medicine.currentSalePrice || 0,
                    expiry: expiry || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
                });
            }

            // History
            medicine.purchaseHistory.push({
                date: purchaseDate || new Date(),
                quantity: qty,
                purchasePrice: pPrice,
                supplierId: supplier._id,
                supplierName: supplier.company,
                totalCost: lineTotal
            });

            await medicine.save({ session });

            purchaseItems.push({
                medicineId,
                name: medicine.name,
                quantity: qty,
                purchasePrice: pPrice,
                total: lineTotal
            });
        }

        // Create Purchase Record
        const purchase = new Purchase({
            storeId,
            supplierId,
            items: purchaseItems,
            totalAmount: totalPurchaseAmount,
            paidAmount: parseFloat(paidAmount),
            balanceAmount: totalPurchaseAmount - parseFloat(paidAmount),
            purchaseDate: purchaseDate || new Date(),
            invoiceNumber,
            notes
        });
        await purchase.save({ session });

        // Create Supplier Ledger Entry
        const balanceChange = totalPurchaseAmount - parseFloat(paidAmount);
        const ledgerEntry = new SupplierLedger({
            storeId,
            supplierId,
            purchaseId: purchase._id,
            type: 'Purchase',
            description: `Purchase: ${invoiceNumber || 'N/A'}`,
            totalAmount: totalPurchaseAmount,
            paidAmount: parseFloat(paidAmount),
            balance: balanceChange,
            runningBalance: (supplier.outstandingBalance || 0) + balanceChange,
            createdBy: userId
        });
        await ledgerEntry.save({ session });

        // Update Supplier Account
        supplier.outstandingBalance = (supplier.outstandingBalance || 0) + balanceChange;
        supplier.totalPurchases += totalPurchaseAmount;
        supplier.paidAmount += parseFloat(paidAmount);
        supplier.lastPurchaseDate = purchaseDate || new Date();
        await supplier.save({ session });

        await session.commitTransaction();
        res.status(201).json({ msg: 'Stock added and ledger updated', purchase });

    } catch (err) {
        await session.abortTransaction();
        console.error('Purchase Error:', err.message);
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
    }
};

// Get All Suppliers (Paginated)
export const getSuppliers = async (req, res) => {
    const { page = 1, limit = 20, isActive } = req.query;
    const storeId = req.storeId;

    const filter = { storeId };
    if (isActive !== undefined) {
        filter.isActive = isActive === 'true';
    }

    try {
        const skip = (Number(page) - 1) * Number(limit);
        const suppliers = await Supplier.find(filter)
            .sort({ name: 1 })
            .skip(skip)
            .limit(Number(limit));

        const total = await Supplier.countDocuments(filter);

        res.json({
            suppliers,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                pages: Math.ceil(total / limit),
            },
        });
    } catch (err) {
        console.error('Get Suppliers Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// Search Suppliers by Name or Phone
export const searchSuppliers = async (req, res) => {
    const { q = '' } = req.query;
    const storeId = req.storeId;

    if (!q.trim()) {
        return res.json({ suppliers: [] });
    }

    try {
        const suppliers = await Supplier.find({
            storeId,
            $or: [
                { name: { $regex: q.trim(), $options: 'i' } },
                { phone: { $regex: q.trim(), $options: 'i' } },
            ],
        }).limit(20);

        res.json({ suppliers });
    } catch (err) {
        console.error('Search Suppliers Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// Get Single Supplier
export const getSupplierById = async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ msg: 'Invalid supplier ID' });
    }

    try {
        const supplier = await Supplier.findOne({
            _id: req.params.id,
            storeId: req.storeId,
        });

        if (!supplier) {
            return res.status(404).json({ msg: 'Supplier not found' });
        }

        res.json(supplier);
    } catch (err) {
        console.error('Get Supplier Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// Update Supplier
export const updateSupplier = async (req, res) => {
    const { name, company, phone, email, address, notes, isActive } = req.body;
    const storeId = req.storeId;

    try {
        const supplier = await Supplier.findOne({ _id: req.params.id, storeId });
        if (!supplier) {
            return res.status(404).json({ msg: 'Supplier not found' });
        }

        // Prevent phone conflict (excluding self)
        if (phone && phone !== supplier.phone) {
            const duplicate = await Supplier.findOne({ phone, storeId, _id: { $ne: supplier._id } });
            if (duplicate) {
                return res.status(400).json({ msg: 'Phone number already in use by another supplier' });
            }
        }

        // Update fields
        if (name !== undefined) supplier.name = name;
        if (company !== undefined) supplier.company = company;
        if (phone !== undefined) supplier.phone = phone;
        if (email !== undefined) supplier.email = email;
        if (address !== undefined) supplier.address = address;
        if (notes !== undefined) supplier.notes = notes;
        if (isActive !== undefined) supplier.isActive = isActive;

        await supplier.save();
        res.json({ msg: 'Supplier updated successfully', supplier });
    } catch (err) {
        console.error('Update Supplier Error:', err);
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

// Delete Supplier (Soft Delete)
export const deleteSupplier = async (req, res) => {
    const storeId = req.storeId;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ msg: 'Invalid supplier ID' });
    }

    try {
        const supplier = await Supplier.findOne({ _id: id, storeId });
        if (!supplier) {
            return res.status(404).json({ msg: 'Supplier not found' });
        }

        supplier.isActive = false;
        await supplier.save();

        res.json({ msg: 'Supplier deactivated successfully' });
    } catch (err) {
        console.error('Delete Supplier Error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

// Get Supplier History with Auto-Calculated Financials
export const getSupplierHistory = async (req, res) => {
    const { id } = req.params;
    const storeId = req.storeId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ msg: 'Invalid supplier ID' });
    }

    try {
        const supplier = await Supplier.findOne({ _id: id, storeId });
        if (!supplier) return res.status(404).json({ msg: 'Supplier not found' });

        // Fetch medicines supplied by this supplier
        const escapeRegex = (str) => str.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const safeCompany = escapeRegex(supplier.company || '');

        const medicines = await Medicine.find({
            storeId,
            $or: [
                { supplierId: id },
                { supplier: { $regex: safeCompany, $options: 'i' } }
            ]
        }).select('name batchNumber stock salePrice purchasePrice expiry');

        // Fetch purchase history
        const purchases = await Purchase.find({
            storeId,
            supplierId: id
        }).sort({ purchaseDate: -1 });

        // Auto-calculate financials from purchases
        const totalAmount = purchases.reduce((acc, p) => acc + (p.totalAmount || 0), 0);
        const paidAmount = purchases.reduce((acc, p) => acc + (p.paidAmount || 0), 0);
        const remaining = Math.max(0, totalAmount - paidAmount);

        // Supply statistics
        const totalProducts = medicines.length;
        const totalStock = medicines.reduce((acc, m) => acc + (m.stock || 0), 0);

        // Last supply date (most recent purchase)
        const lastSupplyDate = purchases.length ? purchases[0].purchaseDate : null;

        // Near-expiry count (within 90 days)
        const now = new Date();
        const in90 = new Date(now);
        in90.setDate(in90.getDate() + 90);
        const nearExpiryCount = medicines.reduce((acc, m) => {
            if (m.expiry && new Date(m.expiry) <= in90) return acc + 1;
            return acc;
        }, 0);

        // Payment status: paid / partial / unpaid
        const paymentStatus = remaining === 0 ? 'paid' : (paidAmount > 0 ? 'partial' : 'unpaid');

        // Build a simple payment history from purchases (records where paidAmount > 0)
        const paymentHistory = purchases.reduce((arr, p) => {
            if (p.paidAmount && p.paidAmount > 0) {
                arr.push({
                    paymentDate: p.purchaseDate || p.createdAt || now,
                    amount: p.paidAmount,
                    paymentMethod: 'purchase',
                    reference: p.invoiceNumber || null,
                    notes: p.notes || null,
                    _id: p._id
                });
            }
            return arr;
        }, []);

        // Credit-related placeholders (supplier schema doesn't include credit fields currently)
        const creditUsed = 0;
        const creditAvailable = (supplier.creditLimit || 0) - creditUsed || 0;

        // nextPaymentDue and daysUntilDue: not available without explicit cycle data
        const nextPaymentDue = null;
        const daysUntilDue = null;

        res.json({
            supplier,
            medicines,
            purchases,
            paymentHistory,
            aggregates: {
                totalPayable: totalAmount,
                paidAmount,
                remaining,
                totalProductsSupplied: totalProducts,
                totalQuantitySupplied: totalStock,
                lastSupplyDate,
                nearExpiryCount,
                paymentStatus,
                creditUsed,
                creditAvailable,
                nextPaymentDue,
                daysUntilDue
            }
        });
    } catch (err) {
        console.error('Supplier History Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Return Stock to Supplier (Decreases Debt)
export const returnStockToSupplier = async (req, res) => {
    const { supplierId, items, reason, date } = req.body;
    const storeId = req.storeId;
    const userId = req.user.id; // Corrected: user.id from req.user (middleware populates this)

    if (!items || items.length === 0) {
        return res.status(400).json({ msg: 'No items to return' });
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const supplier = await Supplier.findOne({ _id: supplierId, storeId }).session(session);
        if (!supplier) throw new Error('Supplier not found');

        let totalReturnValue = 0;
        const processedItems = [];

        for (const item of items) {
            const medicine = await Medicine.findOne({ _id: item.medicineId, storeId }).session(session);
            if (!medicine) throw new Error(`Medicine not found: ${item.name}`);

            const batch = medicine.batches.find(b => b.batchNumber === item.batchNumber);
            if (!batch) throw new Error(`Batch ${item.batchNumber} not found for ${medicine.name}`);

            if (batch.quantity < item.quantity) {
                throw new Error(`Insufficient stock in batch ${item.batchNumber} for ${medicine.name}`);
            }

            // Deduct Stock
            batch.quantity -= item.quantity;
            medicine.totalStock -= item.quantity;

            // Calculate Value (at Purchase Price)
            const itemValue = batch.purchasePrice * item.quantity;
            totalReturnValue += itemValue;

            await medicine.save({ session });

            processedItems.push({
                name: medicine.name,
                batchNumber: item.batchNumber,
                quantity: item.quantity,
                value: itemValue
            });
        }

        // 1. Update Supplier Balance (It decreases because we owe them less)
        // Ledger Balance Change = -totalReturnValue (Credit adjustment)
        const balanceChange = -totalReturnValue;

        // 2. Create Ledger Entry
        const ledgerEntry = new SupplierLedger({
            storeId,
            supplierId,
            type: 'Return', // Or 'Refund'
            description: `Stock Return: ${reason || 'Expired/Damaged'}`,
            totalAmount: -totalReturnValue, // Negative amount to indicate reduction
            paidAmount: 0,
            balance: balanceChange,
            runningBalance: (supplier.outstandingBalance || 0) + balanceChange,
            createdBy: userId,
            date: date || new Date()
        });
        await ledgerEntry.save({ session });

        // 3. Update Supplier Record
        supplier.outstandingBalance = (supplier.outstandingBalance || 0) + balanceChange;
        await supplier.save({ session });

        await session.commitTransaction();

        res.json({
            msg: 'Stock returned and supplier debt reduced',
            ledgerEntry,
            totalReturnValue
        });

    } catch (err) {
        await session.abortTransaction();
        console.error('Supplier Return Error:', err.message);
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
    }
};

// ✅ Auto PO Builder (30-Day Velocity)
export const getAutoReorderSuggestions = async (req, res) => {
    const storeId = req.storeId;
    const { supplierId } = req.query; // Optional: Filter by specific supplier

    try {
        const today = new Date();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(today.getDate() - 30);

        // 1. Calculate Velocity (Total Sales in last 30 days)
        const salesStats = await mongoose.model('Sale').aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    createdAt: { $gte: thirtyDaysAgo }
                }
            },
            { $unwind: '$items' },
            {
                $group: {
                    _id: '$items.medicineId',
                    totalSold: { $sum: '$items.quantity' }, // Base units (tablets)
                    name: { $first: '$items.name' }
                }
            }
        ]);

        const suggestions = [];

        // 2. Compare with Current Stock
        for (const stat of salesStats) {
            const medicine = await Medicine.findOne({
                _id: stat._id,
                storeId,
                deleted: { $ne: true },
                ...(supplierId ? {
                    $or: [
                        { supplierId: new mongoose.Types.ObjectId(supplierId) },
                        // Optional: match supplier name string too if needed
                    ]
                } : {})
            });

            if (!medicine) continue;

            const currentStock = medicine.totalStock || 0;
            const velocity30 = stat.totalSold;

            // "Days Cover" = Current Stock / Daily Velocity
            const dailyVelocity = velocity30 / 30;
            const daysCover = dailyVelocity > 0 ? (currentStock / dailyVelocity) : 999;

            // Suggest Reorder if Days Cover < 15 (or configurable buffer)
            if (daysCover < 15) {
                const suggestedQty = Math.ceil(velocity30 - currentStock); // Aim to cover next 30 days
                if (suggestedQty > 0) {
                    suggestions.push({
                        medicineId: medicine._id,
                        name: medicine.name,
                        currentStock,
                        velocity30Days: velocity30,
                        daysCover: Math.round(daysCover),
                        suggestedReorder: suggestedQty,
                        supplierName: medicine.supplierName || 'Unknown'
                    });
                }
            }
        }

        // Add critically low stock items even if no sales (e.g., new items or just OOS)
        // Logic: specific query for low stock not in suggestions?
        // For now, velocity-based is safer for "Smart" PO. 
        // Simple low stock is handled by "Low Stock" alert.
        // This is strictly "Velocity-based Replenishment".

        res.json({ suggestions });
    } catch (err) {
        console.error('Auto PO Builder Error:', err.message);
        res.status(500).json({ msg: 'Server error generating PO suggestions' });
    }
};