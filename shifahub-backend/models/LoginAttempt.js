// models/LoginAttempt.js
import mongoose from 'mongoose';

const LoginAttemptSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        lowercase: true,
        index: true
    },
    ipAddress: {
        type: String,
        required: true,
        index: true
    },
    userAgent: {
        type: String,
        default: ''
    },
    deviceFingerprint: {
        type: String,
        default: null
    },
    success: {
        type: Boolean,
        required: true,
        default: false
    },
    failureReason: {
        type: String,
        enum: ['invalid_password', 'account_locked', 'account_not_found', 'ip_blocked', 'captcha_failed', null],
        default: null
    },
    geoLocation: {
        country: { type: String, default: 'Unknown' },
        city: { type: String, default: 'Unknown' },
        region: { type: String, default: 'Unknown' }
    },
    riskScore: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: 60 * 60 * 24 * 30  // Auto-delete after 30 days (TTL)
    }
});

// Compound index for fast lookups: recent attempts by email
LoginAttemptSchema.index({ email: 1, createdAt: -1 });
// Index for IP-based queries
LoginAttemptSchema.index({ ipAddress: 1, createdAt: -1 });

export default mongoose.model('LoginAttempt', LoginAttemptSchema);
