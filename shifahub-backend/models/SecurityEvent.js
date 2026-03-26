// models/SecurityEvent.js
import mongoose from 'mongoose';

const SecurityEventSchema = new mongoose.Schema({
    type: {
        type: String,
        required: true,
        enum: [
            'rapid_requests',
            'geo_anomaly',
            'unusual_hours',
            'endpoint_abuse',
            'large_payload',
            'sequential_scanning',
            'brute_force',
            'ip_blocked',
            'ip_unblocked',
            'account_locked',
            'account_unlocked',
            'suspicious_login',
            'captcha_triggered',
            'captcha_failed'
        ],
        index: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        default: null
    },
    ipAddress: {
        type: String,
        required: true,
        index: true
    },
    endpoint: {
        type: String,
        default: null
    },
    method: {
        type: String,
        enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', null],
        default: null
    },
    riskScore: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },
    riskLevel: {
        type: String,
        enum: ['normal', 'suspicious', 'high', 'critical'],
        required: true
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    actionTaken: {
        type: String,
        enum: ['logged', 'captcha_required', 'admin_alerted', 'ip_blocked', 'request_rejected', null],
        default: 'logged'
    },
    resolved: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: 60 * 60 * 24 * 90  // Auto-delete after 90 days (TTL)
    }
});

// Compound indexes for analytics
SecurityEventSchema.index({ type: 1, createdAt: -1 });
SecurityEventSchema.index({ ipAddress: 1, createdAt: -1 });
SecurityEventSchema.index({ riskLevel: 1, createdAt: -1 });

export default mongoose.model('SecurityEvent', SecurityEventSchema);
