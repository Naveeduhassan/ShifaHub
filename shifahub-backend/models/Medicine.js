// models/Medicine.js
import mongoose from 'mongoose';

const medicineSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true,
    },
    name: {
        type: String,
        required: [true, 'Medicine name is required'],
        trim: true,
        maxlength: 200
    },
    batchNumber: {
        type: String,
        required: true,
        trim: true,
        uppercase: true,
        maxlength: 50
    },
    expiry: {
        type: Date,
        required: true,
    },
    purchasePrice: {
        type: Number,
        required: true,
        min: 0
    },
    salePrice: {
        type: Number,
        required: true,
        min: 0
    },
    stock: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
    },
    minStock: {
        type: Number,
        default: 5,
        min: 0
    },
    supplier: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    supplierId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Supplier',
    },
    category: {
        type: String,
        enum: ['Tablet', 'Syrup', 'Injection', 'Cream', 'Others'],
        default: 'Tablet',
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

// ✅ Critical indexes
medicineSchema.index({ storeId: 1, name: 1 });
medicineSchema.index({ storeId: 1, batchNumber: 1 });
medicineSchema.index({ storeId: 1, expiry: 1 });
medicineSchema.index({ storeId: 1, stock: 1 });

export default mongoose.model('Medicine', medicineSchema);