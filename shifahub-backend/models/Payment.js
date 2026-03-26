// models/Payment.js
import mongoose from 'mongoose';

const PaymentSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true
    },
    subscriptionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subscription',
        required: true
    },
    planId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SubscriptionPlan',
        required: true
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    currency: {
        type: String,
        default: 'PKR'
    },
    paymentMethod: {
        type: String,
        enum: ['jazzcash', 'easypaisa', 'manual', 'bank_transfer'],
        required: true
    },
    transactionId: {
        type: String,
        trim: true,
        unique: true, // ✅ Prevent duplicate transactions
        sparse: true
    },
    status: {
        type: String,
        enum: ['pending', 'completed', 'failed', 'refunded'],
        default: 'pending'
    },
    paymentDate: {
        type: Date
    },
    receiptUrl: {
        type: String
    },
    notes: {
        type: String,
        maxlength: 500
    },
    senderPhone: {
        type: String,
        trim: true
    },
    senderEmail: {
        type: String,
        trim: true,
        lowercase: true
    },
    proofHash: {
        type: String, // SHA-256 hash of the uploaded screenshot
        sparse: true
    },
    isHighRisk: {
        type: Boolean,
        default: false
    },
    riskReason: {
        type: String
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// PaymentSchema.pre('save', function (next) {
//     this.updatedAt = Date.now();
//     next();
// });

// ✅ Critical indexes for performance & uniqueness
PaymentSchema.index({ storeId: 1, status: 1 });
PaymentSchema.index({ subscriptionId: 1 });

export default mongoose.model('Payment', PaymentSchema);