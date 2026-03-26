import mongoose from 'mongoose';

const AuditLogSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: false // Allow null for Super Admin actions
    },
    staffId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    action: {
        type: String,
        enum: [
            'LOGIN',
            'LOGOUT',
            'SALE_CREATED',
            'RETURN_PROCESSED',
            'STOCK_ADDED',
            'PRICE_UPDATED',
            'INVOICE_VOIDED',
            'STAFF_CREATED',
            'STAFF_DELETED',
            'SHIFT_OPENED',
            'SHIFT_CLOSED',
            'CASH_DISCREPANCY',
            // Security Actions
            'LOGIN_FAILED',
            'ACCOUNT_LOCKED',
            'SUSPICIOUS_LOGIN',
            'ACCOUNT_UNLOCKED',
            'IP_BLOCKED',
            'ANOMALY_DETECTED'
        ],
        required: true
    },
    details: { type: String }, // Description of what changed
    metadata: { type: Object }, // Store old/new values { oldPrice: 100, newPrice: 120 }
    ipAddress: { type: String },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

AuditLogSchema.index({ storeId: 1, createdAt: -1 });

export default mongoose.model('AuditLog', AuditLogSchema);
