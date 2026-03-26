import Purchase from '../models/Purchase.js';
import Medicine from '../models/Medicine.js';
import GlobalMedicine from '../models/GlobalMedicine.js';
import Supplier from '../models/Supplier.js';
import SupplierLedger from '../models/SupplierLedger.js';
import Store from '../models/Store.js';
import mongoose from 'mongoose';

// Create a new purchase
export const createPurchase = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { supplierId, invoiceNumber, purchaseDate, items, notes, totalAmount, paidAmount, paymentMethod } = req.body;
        const storeId = req.storeId;

        // 1. Verify supplier exists
        const supplier = await Supplier.findOne({ _id: supplierId, storeId }).session(session);
        if (!supplier) {
            throw new Error('Supplier not found');
        }

        const purchaseItems = [];

        // 2. Process each item (The "Smart Receive" logic)
        for (const item of items) {
            let medicine;
            let finalMedicineId;

            // If item is from Global Catalog and not yet in the store
            if (item.source === 'global' && item.globalMedicineId) {
                // Fetch from Global Catalog to check
                const globalMed = await GlobalMedicine.findById(item.globalMedicineId);
                if (!globalMed) throw new Error(`Global medicine ${item.name} not found`);

                // Create new local Medicine document
                medicine = new Medicine({
                    storeId,
                    name: globalMed.name,
                    genericName: globalMed.genericName,
                    manufacturer: globalMed.manufacturer?.name || item.manufacturer,
                    medicineCode: globalMed.medicineCode,
                    category: globalMed.category || 'Tablet',
                    globalMedicineId: globalMed._id,
                    gst: globalMed.defaultGST || 0,
                    advanceTax: globalMed.defaultAdvanceTax || 0,
                    saleTax: globalMed.defaultSaleTax || 0,
                    minStock: 5,
                    totalStock: 0,
                    batches: []
                });
            } else if (item.source === 'store' && item._id) {
                // Existing medicine in store
                medicine = await Medicine.findOne({ _id: item._id, storeId }).session(session);
                if (!medicine) throw new Error(`Local medicine ${item.name} not found`);
            } else {
                throw new Error(`Invalid item source for ${item.name}`);
            }

            // Calculate Base Units based on Packing
            // Default assumes perBox=1, perStrip=1
            const perBox = parseInt(item.perBox) || 1;
            const perStrip = parseInt(item.perStrip) || 1;
            const quantityAdded = parseInt(item.quantity) || 0;
            const baseUnitCount = quantityAdded * perBox * perStrip;

            // Add new batch
            const newBatch = {
                batchNumber: item.batchNumber || `B-${Date.now().toString().slice(-6)}`,
                expiry: new Date(item.expiry),
                quantity: quantityAdded,
                baseUnitCount: baseUnitCount,
                originalQuantity: quantityAdded,
                originalBaseUnitCount: baseUnitCount,
                purchasePrice: parseFloat(item.purchasePrice),
                salePrice: parseFloat(item.salePrice),
                mrp: parseFloat(item.mrp || item.salePrice),
                packing: item.packing || '1x1',
                supplierId: supplier._id,
                supplierName: supplier.name
            };

            medicine.batches.push(newBatch);

            // Note: totalStock gets re-calculated automatically by the pre-save hook in Medicine.js
            await medicine.save({ session });
            finalMedicineId = medicine._id;

            purchaseItems.push({
                medicineId: finalMedicineId,
                name: medicine.name,
                quantity: quantityAdded,
                purchasePrice: parseFloat(item.purchasePrice),
                total: quantityAdded * parseFloat(item.purchasePrice)
            });
        }

        // 3. Create the Purchase Application Document
        const balanceAmount = totalAmount - (paidAmount || 0);

        const purchase = new Purchase({
            storeId,
            supplierId,
            invoiceNumber,
            purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
            items: purchaseItems,
            totalAmount,
            paidAmount: paidAmount || 0,
            balanceAmount,
            notes
        });

        await purchase.save({ session });

        // 4. Update Supplier Balances & Ledger
        supplier.totalPurchases += totalAmount;
        supplier.outstandingBalance += balanceAmount;
        supplier.paidAmount += (paidAmount || 0);
        supplier.lastPurchaseDate = purchase.purchaseDate;
        await supplier.save({ session });

        // Ledger Entry for the Purchase itself
        const ledgerEntries = [];
        ledgerEntries.push({
            storeId,
            supplierId,
            purchaseId: purchase._id,
            type: 'Purchase',
            description: `Purchase Invoice: ${invoiceNumber || 'N/A'}`,
            totalAmount: totalAmount,
            paidAmount: 0,
            balance: totalAmount,
            runningBalance: supplier.outstandingBalance + (paidAmount || 0), // Pre-payment balance
            date: purchase.purchaseDate,
            createdBy: req.userId
        });

        // Ledger Entry if Payment was made on the spot
        if (paidAmount > 0) {
            ledgerEntries.push({
                storeId,
                supplierId,
                purchaseId: purchase._id,
                type: 'Payment',
                description: `Payment for Invoice: ${invoiceNumber || 'N/A'}`,
                totalAmount: 0,
                paidAmount: paidAmount,
                balance: -paidAmount,
                runningBalance: supplier.outstandingBalance,
                paymentMethod: paymentMethod || 'Cash',
                date: purchase.purchaseDate,
                createdBy: req.userId
            });
        }

        await SupplierLedger.insertMany(ledgerEntries, { session });

        await session.commitTransaction();
        session.endSession();

        res.status(201).json({ msg: 'Purchase recorded successfully', purchase });

    } catch (err) {
        await session.abortTransaction();
        session.endSession();
        console.error('Create Purchase Error:', err);
        res.status(400).json({ msg: err.message || 'Error creating purchase' });
    }
};

// Get all purchases for store
export const getPurchases = async (req, res) => {
    try {
        const storeId = req.storeId;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const purchases = await Purchase.find({ storeId })
            .populate('supplierId', 'name company')
            .sort({ purchaseDate: -1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        const total = await Purchase.countDocuments({ storeId });

        res.json({
            purchases,
            pagination: {
                total,
                page,
                pages: Math.ceil(total / limit),
                hasMore: page * limit < total
            }
        });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// Get Single Purchase
export const getPurchaseById = async (req, res) => {
    try {
        const storeId = req.storeId;
        const purchase = await Purchase.findOne({ _id: req.params.id, storeId })
            .populate('supplierId', 'name company phone')
            .populate('items.medicineId', 'name genericName category');

        if (!purchase) return res.status(404).json({ msg: 'Purchase not found' });

        res.json(purchase);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};
