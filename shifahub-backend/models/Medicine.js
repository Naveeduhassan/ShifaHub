// models/Medicine.js
import mongoose from 'mongoose';

const batchSchema = new mongoose.Schema({
    batchNumber: { type: String, required: true, uppercase: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    expiry: { type: Date, required: true },
    purchasePrice: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, required: true, min: 0 },
    mrp: { type: Number, min: 0 },
    packing: { type: String, trim: true }, // Legacy display string (e.g. "10x10")

    // Advanced Taxation (Defaulting to 0, overridable)
    gst: { type: Number, default: 0, min: 0 },
    advanceTax: { type: Number, default: 0, min: 0 },
    saleTax: { type: Number, default: 0, min: 0 },

    discount: { type: Number, default: 0, min: 0 },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
    supplierName: { type: String },
    salesman: { type: String, trim: true },
    createdAt: { type: Date, default: Date.now }
});

const medicineSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true,
    },
    expiryDate: {
        type: Date,
        index: true
    },
    name: {
        type: String,
        required: [true, 'Medicine name is required'],
        trim: true,
        maxlength: 200
    },
    barcode: {
        type: String,
        trim: true,
        index: true,
        sparse: true // Allows null/undefined to coexist with unique values if we enforced uniqueness, but simple index is robust enough for now
    },
    genericName: {
        type: String,
        trim: true,
        index: true // For searching substitutes
    },
    manufacturer: {
        type: String, // e.g. GSK, Abbott
        trim: true
    },
    rackLocation: {
        type: String, // e.g. "Rack A1"
        trim: true
    },
    // Top-level aggregates for easy querying/display
    totalStock: {
        type: Number,
        default: 0,
        min: 0
    },
    minStock: {
        type: Number,
        default: 5,
        min: 0
    },
    medicineCode: {
        type: String,
        trim: true,
        index: true
    },
    // Linking to Global Catalog
    globalMedicineId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'GlobalMedicine'
    },
    category: {
        type: String,
        enum: ['Tablet', 'Syrup', 'Injection', 'Cream', 'Others'],
        default: 'Tablet',
    },
    // ✅ Pro Feature: Flexible Unit Management
    packing: {
        unit: { type: String, default: 'box' }, // Primary purchasing unit (e.g. Box)
        subUnit: { type: String, default: 'strip' }, // Secondary unit (e.g. Strip)
        perBox: { type: Number, default: 1 }, // How many SubUnits in a Unit?
        perStrip: { type: Number, default: 1 }, // How many Base Items (Tablets) in a SubUnit?
        // simple default: 1 Box = 1 Strip = 1 Tablet (for non-divisible items like syrups)
    },
    // Store-level default taxes for this medicine
    gst: { type: Number, default: 0 },
    advanceTax: { type: Number, default: 0 },
    saleTax: { type: Number, default: 0 },
    // Array of batches
    batches: [batchSchema],

    // Sales History (Outgoing)
    salesHistory: [{
        date: { type: Date, default: Date.now },
        quantity: { type: Number, required: true },
        salePrice: { type: Number, required: true },
        totalRevenue: { type: Number, required: true } // Tax/Discount on sale? Maybe later.
    }],

    // Legacy support / Convenience fields (optional, can be derived)
    // We might want to keep the "current" or "default" price for quick access
    // Pro Feature: Weighted Average Cost (WAC)
    averagePurchasePrice: { type: Number, default: 0 },
    currentSalePrice: { type: Number },

    deleted: { type: Boolean, default: false },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

// Calculate total stock and nearest expiry before validation
medicineSchema.pre('validate', function () {
    if (this.batches && this.batches.length > 0) {
        this.totalStock = this.batches.reduce((sum, batch) => sum + batch.quantity, 0);

        // Update current sale price from the latest batch
        const lastBatch = this.batches[this.batches.length - 1];
        if (lastBatch) {
            this.currentSalePrice = lastBatch.salePrice;
        }

        // ✅ Automatically set top-level expiryDate to the nearest batch expiry (FEFO)
        const expiries = this.batches
            .filter(b => b.expiry)
            .map(b => new Date(b.expiry).getTime());

        if (expiries.length > 0) {
            this.expiryDate = new Date(Math.min(...expiries));
        }
    } else {
        this.totalStock = 0;
    }
});



// Indexes
medicineSchema.index({ storeId: 1, name: 1 });
medicineSchema.index({ storeId: 1, medicineCode: 1 });
medicineSchema.index({ storeId: 1, globalMedicineId: 1 });
medicineSchema.index({ storeId: 1, 'batches.batchNumber': 1 });
medicineSchema.index({ storeId: 1, 'batches.expiry': 1 });
// Enhanced search indexes for catalog search
medicineSchema.index({ name: 'text', genericName: 'text', manufacturer: 'text', medicineCode: 'text' });
medicineSchema.index({ barcode: 1 });

export default mongoose.model('Medicine', medicineSchema);