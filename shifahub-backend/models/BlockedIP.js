// models/BlockedIP.js
import mongoose from 'mongoose';

const BlockedIPSchema = new mongoose.Schema({
    ipAddress: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    reason: {
        type: String,
        required: true,
        enum: [
            'brute_force',
            'behavior_anomaly',
            'manual_admin_block',
            'rate_limit_exceeded',
            'sequential_scanning',
            'geo_anomaly'
        ]
    },
    riskScore: {
        type: Number,
        default: 0
    },
    blockedBy: {
        type: String,
        enum: ['system', 'admin'],
        default: 'system'
    },
    blockedByUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    blockedAt: {
        type: Date,
        default: Date.now
    },
    expiresAt: {
        type: Date,
        required: true,
        index: { expireAfterSeconds: 0 }  // MongoDB TTL — auto-removes when expired
    }
});

export default mongoose.model('BlockedIP', BlockedIPSchema);
