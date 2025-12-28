// models/Purchase.js
import mongoose from 'mongoose';

const PurchaseItemSchema = new mongoose.Schema({
    medicineId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Medicine',
        required: true,
    },
    name: { type: String, required: true },
    quantity: { type: Number, required: true },
    purchasePrice: { type: Number, required: true },
    total: { type: Number, required: true },
});

const PurchaseSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true,
    },
    supplierId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Supplier',
        required: true,
    },
    items: [PurchaseItemSchema],
    totalAmount: {
        type: Number,
        required: true,
    },
    paidAmount: {
        type: Number,
        default: 0,
    },
    balanceAmount: {
        type: Number,
        default: 0,
    },
    purchaseDate: {
        type: Date,
        default: Date.now,
    },
    invoiceNumber: {
        type: String,
        trim: true,
    },
    notes: {
        type: String,
        maxlength: 500,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

PurchaseSchema.index({ storeId: 1, supplierId: 1 });
PurchaseSchema.index({ storeId: 1, purchaseDate: -1 });

export default mongoose.model('Purchase', PurchaseSchema);
