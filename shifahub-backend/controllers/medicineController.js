import Medicine from '../models/Medicine.js';
import Supplier from '../models/Supplier.js';
import GlobalCompany from '../models/GlobalCompany.js';
import GlobalMedicine from '../models/GlobalMedicine.js';
import { body, validationResult } from 'express-validator';
import { logAudit } from '../services/auditService.js';
import mongoose from 'mongoose';
import Sale from '../models/Sale.js';
import { generateBatchNumber } from '../services/batchGeneratorService.js';
import { calculateSuggestedPrice } from '../services/marginCalculatorService.js';

export const validateMedicine = [
    body('name').notEmpty().withMessage('Medicine name is required').trim().isLength({ max: 200 }),
    body('batchNumber').notEmpty().withMessage('Batch number is required').trim().isLength({ max: 50 }),
    body('expiry').isISO8601().withMessage('Valid expiry date (YYYY-MM-DD) required'),
    body('purchasePrice').isFloat({ min: 0 }).withMessage('Purchase price must be non-negative'),
    body('salePrice').isFloat({ min: 0 }).withMessage('Sale price must be non-negative'),
    body('quantity').isInt({ min: 0 }).withMessage('Quantity must be non-negative'), // Changed from stock to quantity for batch
    body('supplier').notEmpty().withMessage('Supplier is required').trim().isLength({ max: 100 }),
    body('category')
        .optional()
        .isIn(['Tablet', 'Syrup', 'Injection', 'Cream', 'Others'])
        .withMessage('Invalid category'),
];

// ✅ Add Medicine (with first batch)
export const addMedicine = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const {
        name, category, minStock, genericName, manufacturer, rackLocation, barcode,
        medicineCode, globalMedicineId,
        batchNumber, expiry, quantity, purchasePrice, salePrice, mrp,
        // Packing Details
        unit = 'box', subUnit = 'strip', perBox = 1, perStrip = 1,
        supplier, supplierId, salesman,
        gst, advanceTax, saleTax, discount
    } = req.body;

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
        // Generate batch number if not provided
        const finalBatchNumber = batchNumber || await generateBatchNumber(null, storeId, new Date());

        // Check if medicine with same name already exists in this store
        const existingMedicine = await Medicine.findOne({
            storeId,
            name: { $regex: new RegExp(`^${name}$`, 'i') },
            deleted: { $ne: true }
        });

        if (existingMedicine) {
            // If medicine exists, check if the batch number already exists within it
            const existingBatchInMedicine = existingMedicine.batches.find(b => b.batchNumber === finalBatchNumber.toUpperCase());
            if (existingBatchInMedicine) {
                return res.status(400).json({ msg: `Batch number ${finalBatchNumber} already exists for medicine '${name}'` });
            }
            // If medicine exists but batch doesn't, suggest adding a batch instead of a new medicine
            return res.status(400).json({ msg: `Medicine '${name}' already exists. Please add a new batch to it instead.` });
        }

        // Check for store-wide batch uniqueness if a new medicine is being created
        const existingBatchStoreWide = await Medicine.findOne({
            storeId,
            'batches.batchNumber': finalBatchNumber.toUpperCase()
        });
        if (existingBatchStoreWide) {
            return res.status(400).json({ msg: `Batch number ${finalBatchNumber} already exists in your store for another medicine.` });
        }

        // Find supplier name if ID provided
        let supplierName = supplier;
        if (supplierId) {
            const supplierDoc = await Supplier.findById(supplierId);
            if (supplierDoc) {
                supplierName = supplierDoc.company;
            }
        }

        // ✅ Calculate Total Base Units (Tablets)
        // User enters quantity in "Units" (Boxes). We store in "Base Units".
        // Example: 5 Boxes. 1 Box = 10 Strips. 1 Strip = 10 Tabs.
        // Total = 5 * 10 * 10 = 500 Tablets.
        const conversionFactor = parseInt(perBox || 1) * parseInt(perStrip || 1);
        const totalBaseQuantity = parseInt(quantity, 10) * conversionFactor;

        const newBatch = {
            batchNumber: finalBatchNumber.toUpperCase(),
            quantity: totalBaseQuantity, // Storing BASE units
            expiry: new Date(expiry),
            purchasePrice: parseFloat(purchasePrice),
            salePrice: parseFloat(salePrice),
            mrp: parseFloat(mrp || salePrice), // Default MRP to salePrice if not provided
            packing: `${perBox}x${perStrip}`, // Descriptive string for legacy
            gst: parseFloat(gst || 0),
            advanceTax: parseFloat(advanceTax || 0),
            saleTax: parseFloat(saleTax || 0),
            discount: parseFloat(discount || 0),
            supplierId: supplierId || undefined,
            supplierName: supplierName,
            salesman: salesman,
        };

        const medicine = new Medicine({
            storeId,
            name,
            genericName,
            medicineCode,
            globalMedicineId,
            manufacturer,
            rackLocation,
            barcode,
            category,
            gst: parseFloat(gst || 0),
            advanceTax: parseFloat(advanceTax || 0),
            saleTax: parseFloat(saleTax || 0),
            minStock: parseInt(minStock || 5, 10),
            batches: [newBatch],
            expiryDate: new Date(expiry),
            totalStock: totalBaseQuantity, // Initialize with calculated base quantity
            averagePurchasePrice: parseFloat(purchasePrice), // Initial WAC is just the purchase price
            currentSalePrice: parseFloat(salePrice), // Price of the UNIT (Box) usually
            packing: {
                unit,
                subUnit,
                perBox: parseInt(perBox || 1),
                perStrip: parseInt(perStrip || 1)
            }
        });

        await medicine.save();

        // ✅ Log Audit
        await logAudit({
            storeId,
            staffId: req.user.id,
            action: 'PRICE_UPDATED', // Or MEDICINE_CREATED, but PRICE_UPDATED is in frontend dropdown
            details: `New medicine added: ${name}`,
            metadata: { medicineId: medicine._id, name },
            req
        });

        res.status(201).json({ msg: 'Medicine added', medicine });
    } catch (err) {
        console.error('Add Medicine Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Add New Batch (was Add Stock)
export const addBatch = async (req, res) => {
    const {
        medicineId,
        batchNumber, expiry, quantity, purchasePrice, salePrice, mrp,
        // Packing Details (Optional if reusing medicine's default)
        // If provided, we use them to calculate quantity matches
        perBox, perStrip,
        supplier, supplierId, tax, discount, salesman
    } = req.body;

    const storeId = req.storeId;

    try {
        // Generate batch number if not provided
        const finalBatchNumber = batchNumber || await generateBatchNumber(medicineId, storeId, new Date());

        const medicine = await Medicine.findOne({ _id: medicineId, storeId });
        if (!medicine) {
            return res.status(404).json({ msg: 'Medicine not found' });
        }

        // Check for duplicate batch number in this medicine
        const existingBatchInMedicine = medicine.batches.find(b => b.batchNumber === finalBatchNumber.toUpperCase());
        if (existingBatchInMedicine) {
            return res.status(400).json({ msg: `Batch number ${finalBatchNumber} already exists for this medicine` });
        }

        // Also check for store-wide uniqueness for safety
        const existingBatchStoreWide = await Medicine.findOne({
            storeId,
            'batches.batchNumber': finalBatchNumber.toUpperCase(),
            _id: { $ne: medicineId } // Exclude the current medicine being updated
        });

        if (existingBatchStoreWide) {
            return res.status(400).json({ msg: `Batch number ${finalBatchNumber} already exists in your store for another medicine` });
        }

        // Resolve supplier name
        let supplierName = supplier || medicine.batches[medicine.batches.length - 1]?.supplierName; // Default to last batch's supplier?
        if (supplierId) {
            const s = await Supplier.findById(supplierId);
            if (s) supplierName = s.company;
        }

        // ✅ Calculate Base Quantity
        // Use provided packing or fall back to medicine's stored packing
        const boxSize = parseInt(perBox || medicine.packing?.perBox || 1);
        const stripSize = parseInt(perStrip || medicine.packing?.perStrip || 1);
        const conversionFactor = boxSize * stripSize;
        const totalBaseQuantity = parseInt(quantity, 10) * conversionFactor;

        const newBatch = {
            batchNumber: finalBatchNumber.toUpperCase(),
            quantity: totalBaseQuantity, // Storing BASE units
            expiry: new Date(expiry),
            purchasePrice: parseFloat(purchasePrice),
            salePrice: parseFloat(salePrice),
            mrp: parseFloat(mrp || salePrice),
            packing: `${boxSize}x${stripSize}`,
            gst: parseFloat(req.body.gst !== undefined ? req.body.gst : medicine.gst),
            advanceTax: parseFloat(req.body.advanceTax !== undefined ? req.body.advanceTax : medicine.advanceTax),
            saleTax: parseFloat(req.body.saleTax !== undefined ? req.body.saleTax : medicine.saleTax),
            discount: parseFloat(discount || 0),
            supplierId: supplierId || undefined,
            supplierName: supplierName,
            salesman: salesman
        };

        // ✅ Pro Feature: Weighted Average Cost (WAC) Update
        // Old Value = (Total Stock * Current Avg Price)
        // New Value = (New Qty * New Purchase Price)
        // New Avg = (Old Value + New Value) / (Total Stock + New Qty)

        const currentTotalStock = medicine.totalStock || 0;
        const currentAvgPrice = medicine.averagePurchasePrice || (medicine.batches.length > 0 ? medicine.batches[medicine.batches.length - 1].purchasePrice : 0);

        const oldValue = currentTotalStock * currentAvgPrice;
        const newValue = totalBaseQuantity * parseFloat(purchasePrice);
        const newTotalStock = currentTotalStock + totalBaseQuantity;

        if (newTotalStock > 0) {
            medicine.averagePurchasePrice = (oldValue + newValue) / newTotalStock;
        } else {
            medicine.averagePurchasePrice = parseFloat(purchasePrice);
        }

        medicine.batches.push(newBatch);
        await medicine.save(); // Pre-save hook updates totalStock

        // ✅ Log Audit
        await logAudit({
            storeId,
            staffId: req.user.id,
            action: 'PRICE_UPDATED',
            details: `New batch ${finalBatchNumber} added for ${medicine.name}`,
            metadata: { medicineId: medicine._id, batchNumber: finalBatchNumber, quantity },
            req
        });

        res.json({ msg: 'Batch added successfully', medicine });
    } catch (err) {
        console.error('Add Batch Error:', err.message);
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
    const filter = { storeId, deleted: { $ne: true } };

    // ✅ Add search
    if (req.query.q) {
        const escapeRegex = (str) => str.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const safeQuery = escapeRegex(req.query.q.trim());

        // Find suppliers that match by company name, companyCode or areaCode
        const matchedSuppliers = await Supplier.find({
            storeId,
            $or: [
                { company: { $regex: safeQuery, $options: 'i' } },
                { companyCode: { $regex: safeQuery, $options: 'i' } },
                { areaCode: { $regex: safeQuery, $options: 'i' } }
            ]
        }).select('company');

        const supplierNames = matchedSuppliers.map(s => s.company);

        filter.$or = [
            { name: { $regex: safeQuery, $options: 'i' } },
            { genericName: { $regex: safeQuery, $options: 'i' } },
            { medicineCode: { $regex: safeQuery, $options: 'i' } },
            { manufacturer: { $regex: safeQuery, $options: 'i' } },
            { manufacturer: { $in: supplierNames } },
            { barcode: { $regex: safeQuery, $options: 'i' } },
            { 'batches.batchNumber': { $regex: safeQuery, $options: 'i' } },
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
                filter.totalStock = 0;
            } else if (req.query.filter === 'lowStock') {
                filter.$expr = { $lte: ['$totalStock', '$minStock'] };
            } else if (req.query.filter === 'expiringSoon') {
                filter['batches.expiry'] = { $gte: today, $lte: thresholdDate };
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
            Medicine.countDocuments({ storeId, totalStock: 0, deleted: { $ne: true } }),
            Medicine.countDocuments({ storeId, $expr: { $lte: ['$totalStock', '$minStock'] }, deleted: { $ne: true } }),
            Medicine.countDocuments({ storeId, 'batches.expiry': { $gte: today, $lte: thresholdDate }, deleted: { $ne: true } })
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
    const { q = '', type = 'all' } = req.query; // type: 'all', 'code', 'name'
    const storeId = req.storeId;

    if (!q.trim()) {
        return res.json({ medicines: [] });
    }

    const escapeRegex = (str) => str.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const safeQuery = escapeRegex(q.trim());

    try {
        let filter = { storeId, deleted: { $ne: true } };

        // ✅ Respect autoOutOfStock setting if passed from POS
        if (req.query.ignoreOutOfStock === 'true') {
            filter.totalStock = { $gt: 0 };
        }

        let supplierNames = [];
        if (type === 'code' || type === 'all') {
            // Find suppliers with this code or area code
            const suppliers = await Supplier.find({
                storeId,
                $or: [
                    { companyCode: { $regex: safeQuery, $options: 'i' } },
                    { areaCode: { $regex: safeQuery, $options: 'i' } }
                ]
            });
            supplierNames = suppliers.map(s => s.company);
        }

        if (type === 'code') {
            filter.$or = [
                { medicineCode: { $regex: safeQuery, $options: 'i' } },
                { manufacturer: { $in: supplierNames } }
            ];
        } else if (type === 'name') {
            filter.$or = [
                { name: { $regex: safeQuery, $options: 'i' } },
                { genericName: { $regex: safeQuery, $options: 'i' } }
            ];
        } else {
            // Default "all" search
            filter.$or = [
                { name: { $regex: safeQuery, $options: 'i' } },
                { genericName: { $regex: safeQuery, $options: 'i' } },
                { medicineCode: { $regex: safeQuery, $options: 'i' } },
                { manufacturer: { $in: supplierNames } },
                { barcode: { $regex: safeQuery, $options: 'i' } },
                { 'batches.batchNumber': { $regex: safeQuery, $options: 'i' } },
            ];
        }

        const medicines = await Medicine.find(filter).limit(50);
        res.json({ medicines });
    } catch (err) {
        console.error('Search Medicines Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};
// ✅ Enhanced Catalog Search (Dual-Source: Store + Global Catalog)
export const enhancedCatalogSearch = async (req, res) => {
    const { query = '', includeGlobal = 'true' } = req.query;
    const storeId = req.storeId;

    if (!query.trim() || query.trim().length < 2) {
        return res.json({ results: [] });
    }

    const escapeRegex = (str) => str.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const safeQuery = escapeRegex(query.trim());
    const regex = { $regex: safeQuery, $options: 'i' };

    try {
        const results = [];

        // 1. Search Store Medicines
        const storeMedicines = await Medicine.find({
            storeId,
            deleted: { $ne: true },
            $or: [
                { name: regex },
                { genericName: regex },
                { manufacturer: regex },
                { medicineCode: regex }
            ]
        }).limit(10).lean();

        storeMedicines.forEach(med => {
            results.push({
                _id: med._id,
                name: med.name,
                genericName: med.genericName,
                manufacturer: med.manufacturer,
                medicineCode: med.medicineCode,
                category: med.category,
                gst: med.gst,
                advanceTax: med.advanceTax,
                saleTax: med.saleTax,
                source: 'store',
                globalMedicineId: med.globalMedicineId
            });
        });

        // 2. Search Global Catalog (if includeGlobal is true)
        if (includeGlobal === 'true' && results.length < 10) {
            const globalMedicines = await GlobalMedicine.find({
                $or: [
                    { name: regex },
                    { genericName: regex },
                    { medicineCode: regex }
                ]
            })
                .populate('manufacturer', 'name')
                .limit(10 - results.length)
                .lean();

            // Filter out global medicines that are already in the store
            const storeGlobalIds = new Set(storeMedicines.map(m => m.globalMedicineId?.toString()).filter(Boolean));

            globalMedicines.forEach(gm => {
                if (!storeGlobalIds.has(gm._id.toString())) {
                    results.push({
                        _id: gm._id,
                        name: gm.name,
                        genericName: gm.genericName,
                        manufacturer: gm.manufacturer?.name || 'Unknown',
                        medicineCode: gm.medicineCode,
                        category: gm.category,
                        gst: gm.defaultGST,
                        advanceTax: gm.defaultAdvanceTax,
                        saleTax: gm.defaultSaleTax,
                        source: 'global',
                        globalMedicineId: gm._id
                    });
                }
            });
        }

        res.json({ results: results.slice(0, 10) });
    } catch (err) {
        console.error('Enhanced Catalog Search Error:', err.message);
        res.status(500).json({ msg: 'Server error during catalog search' });
    }
};
// ✅ Check for duplicate invoice
export const checkDuplicateInvoice = async (req, res) => {
    const { supplierId, invoiceNumber } = req.query;
    const storeId = req.storeId;

    if (!supplierId || !invoiceNumber) {
        return res.status(400).json({ msg: 'Supplier ID and Invoice Number are required' });
    }

    try {
        const existingPurchase = await mongoose.model('Purchase').findOne({
            storeId,
            supplierId,
            invoiceNumber: invoiceNumber.toUpperCase()
        });

        if (existingPurchase) {
            return res.json({
                exists: true,
                date: existingPurchase.createdAt,
                invoiceNumber: existingPurchase.invoiceNumber
            });
        }

        res.json({ exists: false });
    } catch (err) {
        console.error('Check Duplicate Invoice Error:', err.message);
        res.status(500).json({ msg: 'Server error checking duplicate invoice' });
    }
};
// ✅ Finalize Invoice (Auto-Import Engine)
export const finalizeInvoice = async (req, res) => {
    const { supplierId, supplierName, invoiceNumber, invoiceDate, items } = req.body;
    const storeId = req.storeId;

    if (!supplierId || !invoiceNumber || !items || items.length === 0) {
        return res.status(400).json({ msg: 'Supplier, invoice number, and items are required' });
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        let newMedicinesCount = 0;
        let batchesInjectedCount = 0;
        const processedItems = [];

        // Process each item
        for (const item of items) {
            const { selectedItem, batchNumber, quantity, purchasePrice, salePrice, expiryDate } = item;

            if (!selectedItem || !quantity || !purchasePrice || !salePrice || !expiryDate) {
                throw new Error('All item fields are required');
            }

            // Generate batch number if not provided
            const finalBatchNumber = batchNumber || await generateBatchNumber(null, storeId, new Date());

            // Check if medicine exists in store
            let medicine = await Medicine.findOne({
                storeId,
                $or: [
                    { _id: selectedItem._id },
                    { globalMedicineId: selectedItem.globalMedicineId }
                ],
                deleted: { $ne: true }
            }).session(session);

            if (medicine) {
                // Check for duplicate batch number
                const duplicateBatch = medicine.batches.find(b => b.batchNumber === finalBatchNumber.toUpperCase());
                if (duplicateBatch) {
                    throw new Error(`Batch number ${finalBatchNumber} already exists for ${medicine.name}`);
                }

                // Add batch to existing medicine
                const newBatch = {
                    batchNumber: finalBatchNumber.toUpperCase(),
                    quantity: parseInt(quantity),
                    expiry: new Date(expiryDate),
                    purchasePrice: parseFloat(purchasePrice),
                    salePrice: parseFloat(salePrice),
                    mrp: parseFloat(salePrice),
                    supplierId,
                    supplierName,
                    gst: medicine.gst || 0,
                    advanceTax: medicine.advanceTax || 0,
                    saleTax: medicine.saleTax || 0
                };

                medicine.batches.push(newBatch);
                medicine.totalStock += parseInt(quantity);
                medicine.currentSalePrice = parseFloat(salePrice);

                // Update expiry date to nearest expiry (FEFO)
                const expiries = medicine.batches.map(b => new Date(b.expiry).getTime());
                medicine.expiryDate = new Date(Math.min(...expiries));

                await medicine.save({ session });
                batchesInjectedCount++;
            } else {
                // Create new medicine from global catalog or manual entry
                if (selectedItem.source !== 'global' && selectedItem.source !== 'manual') {
                    throw new Error(`Medicine ${selectedItem.name} not found in store or global catalog`);
                }

                const newBatch = {
                    batchNumber: finalBatchNumber.toUpperCase(),
                    quantity: parseInt(quantity),
                    expiry: new Date(expiryDate),
                    purchasePrice: parseFloat(purchasePrice),
                    salePrice: parseFloat(salePrice),
                    mrp: parseFloat(salePrice),
                    supplierId,
                    supplierName,
                    gst: selectedItem.gst || 0,
                    advanceTax: selectedItem.advanceTax || 0,
                    saleTax: selectedItem.saleTax || 0
                };

                medicine = new Medicine({
                    storeId,
                    name: selectedItem.name,
                    genericName: selectedItem.genericName || '',
                    manufacturer: selectedItem.manufacturer || 'General',
                    medicineCode: selectedItem.medicineCode || '',
                    category: selectedItem.category || 'Tablet',
                    globalMedicineId: selectedItem.globalMedicineId || null,
                    gst: selectedItem.gst || 0,
                    advanceTax: selectedItem.advanceTax || 0,
                    saleTax: selectedItem.saleTax || 0,
                    batches: [newBatch],
                    totalStock: parseInt(quantity),
                    expiryDate: new Date(expiryDate),
                    currentSalePrice: parseFloat(salePrice),
                    averagePurchasePrice: parseFloat(purchasePrice),
                    minStock: 5 // Default
                });

                await medicine.save({ session });
                newMedicinesCount++;
            }

            processedItems.push({
                medicineId: medicine._id,
                medicineName: medicine.name,
                batchNumber: finalBatchNumber.toUpperCase(),
                quantity: parseInt(quantity),
                purchasePrice: parseFloat(purchasePrice),
                salePrice: parseFloat(salePrice),
                subtotal: parseInt(quantity) * parseFloat(purchasePrice)
            });
        }

        // Create Purchase record
        const totalAmount = processedItems.reduce((sum, item) => sum + item.subtotal, 0);

        const purchase = new mongoose.model('Purchase')({
            storeId,
            supplierId,
            supplierName,
            invoiceNumber: invoiceNumber.toUpperCase(),
            invoiceDate: invoiceDate || new Date(),
            items: processedItems,
            totalAmount,
            status: 'completed'
        });

        await purchase.save({ session });

        // Update Supplier Ledger
        const supplierLedger = new mongoose.model('SupplierLedger')({
            storeId,
            supplierId,
            amount: totalAmount,
            type: 'purchase',
            invoiceNumber: invoiceNumber.toUpperCase(),
            purchaseId: purchase._id,
            date: invoiceDate || new Date(),
            description: `Purchase Invoice ${invoiceNumber.toUpperCase()}`
        });

        await supplierLedger.save({ session });

        // Update supplier outstanding balance
        await mongoose.model('Supplier').findByIdAndUpdate(
            supplierId,
            { $inc: { outstandingBalance: totalAmount } },
            { session }
        );

        await session.commitTransaction();

        res.json({
            msg: 'Invoice finalized successfully',
            summary: {
                itemsAdded: items.length,
                newMedicinesCreated: newMedicinesCount,
                batchesInjected: batchesInjectedCount,
                totalAmount
            }
        });
    } catch (err) {
        await session.abortTransaction();
        console.error('Finalize Invoice Error:', err.message);
        res.status(500).json({ msg: err.message || 'Server error finalizing invoice' });
    } finally {
        session.endSession();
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

        // Find medicines with ANY batch expiring
        const medicines = await Medicine.find({
            storeId,
            deleted: { $ne: true },
            'batches.expiry': { $gte: today, $lte: thresholdDate }
        }).limit(10);

        // Flatten into expiring batches
        const expiringBatches = [];
        medicines.forEach(med => {
            med.batches.forEach(batch => {
                if (batch.expiry >= today && batch.expiry <= thresholdDate) {
                    expiringBatches.push({
                        _id: med._id,
                        name: med.name,
                        batchNumber: batch.batchNumber,
                        expiry: batch.expiry,
                        stock: batch.quantity
                    });
                }
            });
        });

        // Sort by expiry
        expiringBatches.sort((a, b) => new Date(a.expiry) - new Date(b.expiry));

        res.json({ medicines: expiringBatches.slice(0, 5) });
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
            deleted: { $ne: true }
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

// ✅ Update Medicine (Enhanced Pro Version)
export const updateMedicine = async (req, res) => {
    const {
        name, category, minStock, genericName, manufacturer, rackLocation, barcode,
        medicineCode, gst, advanceTax, saleTax, newBatch
    } = req.body;
    const storeId = req.storeId;

    try {
        const medicine = await Medicine.findOne({
            _id: req.params.id,
            storeId,
        });

        if (!medicine) {
            return res.status(404).json({ msg: 'Medicine not found' });
        }

        // 1. Update Core Metadata
        if (name !== undefined) medicine.name = name;
        if (category !== undefined) medicine.category = category;
        if (minStock !== undefined) medicine.minStock = parseInt(minStock, 10);
        if (genericName !== undefined) medicine.genericName = genericName;
        if (manufacturer !== undefined) medicine.manufacturer = manufacturer;
        if (rackLocation !== undefined) medicine.rackLocation = rackLocation;
        if (barcode !== undefined) medicine.barcode = barcode;
        if (medicineCode !== undefined) medicine.medicineCode = medicineCode;

        // 2. Update Master Taxes
        if (gst !== undefined) medicine.gst = parseFloat(gst || 0);
        if (advanceTax !== undefined) medicine.advanceTax = parseFloat(advanceTax || 0);
        if (saleTax !== undefined) medicine.saleTax = parseFloat(saleTax || 0);

        // 3. Handle New Batch Integration (Pro Feature)
        if (newBatch && newBatch.quantity > 0) {
            const {
                batchNumber, expiry, quantity, purchasePrice, salePrice, mrp, packing,
                supplier, supplierId, tax, discount, salesman
            } = newBatch;

            const finalBatchNumber = batchNumber || `AUTO-${Date.now().toString().slice(-8)}`;

            // Check if batch number already exists in this medicine
            const duplicate = medicine.batches.find(b => b.batchNumber === finalBatchNumber.toUpperCase());
            if (duplicate) {
                return res.status(400).json({ msg: `Batch ${finalBatchNumber} already exists` });
            }

            // Find supplier name if ID provided
            let finalSupplierName = supplier;
            if (supplierId) {
                const supplierDoc = await mongoose.model('Supplier').findById(supplierId);
                if (supplierDoc) {
                    finalSupplierName = supplierDoc.company;
                }
            }

            const batchToAdd = {
                batchNumber: finalBatchNumber.toUpperCase(),
                quantity: parseInt(quantity, 10),
                expiry: new Date(expiry),
                purchasePrice: parseFloat(purchasePrice),
                salePrice: parseFloat(salePrice),
                mrp: parseFloat(mrp || salePrice),
                packing: packing,
                gst: parseFloat(newBatch.gst || medicine.gst || 0),
                advanceTax: parseFloat(newBatch.advanceTax || medicine.advanceTax || 0),
                saleTax: parseFloat(newBatch.saleTax || medicine.saleTax || 0),
                discount: parseFloat(discount || 0),
                supplierId: supplierId || undefined,
                supplierName: finalSupplierName,
                salesman: salesman,
            };

            medicine.batches.push(batchToAdd);
            medicine.totalStock += parseInt(quantity, 10);
            medicine.currentSalePrice = parseFloat(salePrice);

            // ✅ Log Audit
            await logAudit({
                storeId,
                staffId: req.user.id,
                action: 'PRICE_UPDATED',
                details: `New batch ${finalBatchNumber} added for ${medicine.name}. Price: PKR ${salePrice}`,
                metadata: { medicineId: medicine._id, batchNumber: finalBatchNumber, quantity, salePrice },
                req
            });
        }

        await medicine.save();
        res.json({ msg: 'Medicine updated successfully', medicine });
    } catch (err) {
        console.error('Update Medicine Error:', err.message);
        res.status(500).json({ msg: 'Server error updating medicine' });
    }
};

// ✅ Delete Medicine
export const deleteMedicine = async (req, res) => {
    try {
        // Soft delete
        const medicine = await Medicine.findOneAndUpdate(
            { _id: req.params.id, storeId: req.storeId },
            { deleted: true },
            { new: true }
        );

        if (!medicine) {
            return res.status(404).json({ msg: 'Medicine not found' });
        }

        res.json({ msg: 'Medicine deleted' });
    } catch (err) {
        console.error('Delete Medicine Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Import from Global Catalog
export const importGlobalCatalog = async (req, res) => {
    const { companyIds } = req.body; // Array of GlobalCompany IDs
    const storeId = req.storeId;

    try {
        const results = [];

        for (const globalCompanyId of companyIds) {
            const globalCompany = await GlobalCompany.findById(globalCompanyId);
            if (!globalCompany) continue;

            // 1. Create Local Supplier if doesn't exist
            let localSupplier = await Supplier.findOne({ storeId, globalCompanyId });
            if (!localSupplier) {
                localSupplier = new Supplier({
                    storeId,
                    globalCompanyId: globalCompany._id,
                    company: globalCompany.name,
                    companyCode: globalCompany.code,
                    name: 'Company Representative',
                    phone: '0000000000',
                    country: globalCompany.country
                });
                await localSupplier.save();
            }

            // 2. Fetch Global Medicines for this company
            const globalMedicines = await GlobalMedicine.find({ manufacturer: globalCompanyId });

            for (const gm of globalMedicines) {
                const existing = await Medicine.findOne({ storeId, globalMedicineId: gm._id, deleted: false });
                if (existing) continue;

                const newMed = new Medicine({
                    storeId,
                    globalMedicineId: gm._id,
                    name: gm.name,
                    medicineCode: gm.medicineCode,
                    genericName: gm.genericName,
                    manufacturer: globalCompany.name,
                    category: gm.category,
                    gst: gm.defaultGST,
                    advanceTax: gm.defaultAdvanceTax,
                    saleTax: gm.defaultSaleTax
                });
                await newMed.save();
                results.push(newMed.name);
            }
        }

        res.json({ msg: `Successfully imported catalog data`, imported: results });
    } catch (err) {
        console.error('Import Error:', err);
        res.status(500).json({ msg: 'Server error importing catalog' });
    }
};

// ✅ Import All Medicines by Company
export const importCompanyMedicines = async (req, res) => {
    const { globalCompanyId } = req.body;
    const storeId = req.storeId;

    if (!mongoose.Types.ObjectId.isValid(globalCompanyId)) {
        return res.status(400).json({ msg: 'Invalid Company ID' });
    }

    try {
        const globalCompany = await GlobalCompany.findById(globalCompanyId);
        if (!globalCompany) {
            return res.status(404).json({ msg: 'Global Company not found' });
        }

        // Find all medicines in catalog for this company
        const catalogMeds = await GlobalMedicine.find({ manufacturer: globalCompanyId });

        if (catalogMeds.length === 0) {
            return res.status(200).json({ msg: `No medicines found in catalog for ${globalCompany.name}`, importedCount: 0 });
        }

        // Get existing medicine codes in this store to avoid duplicates
        const existingMeds = await Medicine.find({ storeId, deleted: { $ne: true } }).select('medicineCode');
        const existingCodes = new Set(existingMeds.map(m => m.medicineCode?.toUpperCase()));

        let importedCount = 0;
        const medicinesToCreate = [];

        for (const globalMed of catalogMeds) {
            if (!existingCodes.has(globalMed.medicineCode.toUpperCase())) {
                medicinesToCreate.push({
                    storeId,
                    name: globalMed.name,
                    genericName: globalMed.genericName,
                    manufacturer: globalCompany.name,
                    medicineCode: globalMed.medicineCode,
                    globalMedicineId: globalMed._id,
                    category: globalMed.category || 'Tablet',
                    gst: globalMed.defaultGST || 0,
                    advanceTax: globalMed.defaultAdvanceTax || 0,
                    saleTax: globalMed.defaultSaleTax || 0,
                    totalStock: 0,
                    batches: [] // Empty stock initially
                });
                importedCount++;
            }
        }

        if (medicinesToCreate.length > 0) {
            await Medicine.insertMany(medicinesToCreate);
        }

        res.json({
            msg: `Successfully imported ${importedCount} medicines from ${globalCompany.name}`,
            importedCount
        });
    } catch (err) {
        console.error('Import Company Medicines Error:', err.message);
        res.status(500).json({ msg: 'Server error during bulk import' });
    }
};

// ✅ Get Top Selling Medicines (for Quick Add bar)
export const getTopSellers = async (req, res) => {
    const { storeId } = req.user;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    try {
        const topSellers = await Sale.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    createdAt: { $gte: thirtyDaysAgo }
                }
            },
            { $unwind: "$items" },
            {
                $group: {
                    _id: "$items.medicineId",
                    count: { $sum: "$items.quantity" },
                    name: { $first: "$items.name" },
                    salePrice: { $first: "$items.salePrice" }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 8 }
        ]);

        // Enrich with current medicine data
        const enrichedSellers = await Promise.all(topSellers.map(async (seller) => {
            const med = await Medicine.findById(seller._id).select('totalStock minStock category packing unit currentSalePrice batches');
            return {
                ...seller,
                totalStock: med?.totalStock || 0,
                minStock: med?.minStock || 0,
                category: med?.category || '',
                packing: med?.packing || {},
                unit: med?.unit || 'box',
                currentSalePrice: med?.currentSalePrice || med?.batches?.[0]?.salePrice || seller.salePrice
            };
        }));

        res.json(enrichedSellers);
    } catch (err) {
        console.error('Top Sellers Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};


// ✅ Get Suggested Sale Price (Margin Calculator)
export const getSuggestedPrice = async (req, res) => {
    const { purchasePrice, category } = req.query;
    const storeId = req.storeId;

    if (!purchasePrice || isNaN(purchasePrice) || parseFloat(purchasePrice) <= 0) {
        return res.status(400).json({ msg: 'Valid purchase price is required' });
    }

    try {
        const { calculateSuggestedPrice } = await import('../services/marginCalculatorService.js');
        const suggestedPrice = await calculateSuggestedPrice(
            parseFloat(purchasePrice),
            category || null,
            storeId
        );

        res.json({ suggestedPrice });
    } catch (err) {
        console.error('Get Suggested Price Error:', err.message);
        res.status(500).json({ msg: 'Server error calculating suggested price' });
    }
};

// ✅ Generate Batch Number
export const getGeneratedBatchNumber = async (req, res) => {
    const { medicineId } = req.query;
    const storeId = req.storeId;

    try {
        const { generateBatchNumber } = await import('../services/batchGeneratorService.js');
        const batchNumber = await generateBatchNumber(
            medicineId || null,
            storeId,
            new Date()
        );

        res.json({ batchNumber });
    } catch (err) {
        console.error('Generate Batch Number Error:', err.message);
        res.status(500).json({ msg: 'Server error generating batch number' });
    }
};
