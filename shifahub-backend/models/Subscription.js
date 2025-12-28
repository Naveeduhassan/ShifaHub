// models/Subscription.js
import mongoose from 'mongoose';

const SubscriptionSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true
    },
    planId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SubscriptionPlan',
        required: false // allow null for trial subscriptions created during onboarding
    },
    startDate: {
        type: Date,
        required: true,
        default: Date.now
    },
    endDate: {
        type: Date,
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'active', 'expired', 'grace_period', 'blocked'],
        default: 'active'
    },
    autoRenew: {
        type: Boolean,
        default: false
    },
    gracePeriodDays: {
        type: Number,
        default: 7
    },
    gracePeriodEndDate: {
        type: Date,
        default: null
    },
    lastPaymentDate: {
        type: Date
    },
    nextPaymentDate: {
        type: Date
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

// SubscriptionSchema.pre('save', function (next) {
//     this.updatedAt = Date.now();
//     next();
// });

// Index for performance
SubscriptionSchema.index({ storeId: 1, status: 1 });
SubscriptionSchema.index({ endDate: 1 });

export default mongoose.model('Subscription', SubscriptionSchema);
