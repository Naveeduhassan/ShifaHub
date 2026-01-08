// models/GlobalMedicine.js
import mongoose from 'mongoose';

const GlobalMedicineSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    medicineCode: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        uppercase: true
    },
    genericName: {
        type: String,
        trim: true
    },
    manufacturer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'GlobalCompany',
        required: true
    },
    category: {
        type: String,
        enum: ['Tablet', 'Syrup', 'Injection', 'Cream', 'Others'],
        default: 'Tablet'
    },
    // Default Global Taxes
    defaultGST: {
        type: Number,
        default: 17
    },
    defaultAdvanceTax: {
        type: Number,
        default: 0
    },
    defaultSaleTax: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

GlobalMedicineSchema.index({ name: 'text', medicineCode: 'text', genericName: 'text' });

export default mongoose.model('GlobalMedicine', GlobalMedicineSchema);
