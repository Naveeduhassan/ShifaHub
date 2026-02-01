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
            'CASH_DISCREPANCY'
        ],
        required: true
    },
    details: { type: String }, // Description of what changed
    metadata: { type: Object }, // Store old/new values { oldPrice: 100, newPrice: 120 }
    ipAddress: { type: String },
    timestamp: { type: Date, default: Date.now }
});

export default mongoose.model('AuditLog', AuditLogSchema);
