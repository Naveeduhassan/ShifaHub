// models/SubscriptionPlan.js
import mongoose from 'mongoose';

const SubscriptionPlanSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Plan name is required'],
        enum: ['Standard Plan', 'Professional Plan', 'Enterprise Plan'],
        unique: true
    },
    duration: {
        type: Number,
        required: [true, 'Duration is required'],
        min: 1
    },
    durationType: {
        type: String,
        required: [true, 'Duration type is required'],
        enum: ['monthly', '3-months', '6-months', 'yearly']
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: 0
    },
    features: {
        type: [String],
        default: []
    },
    maxStaff: {
        type: Number,
        default: 2,
        min: 1
    },
    maxMedicines: {
        type: Number,
        default: 500
    },
    isActive: {
        type: Boolean,
        default: true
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

SubscriptionPlanSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

export default mongoose.model('SubscriptionPlan', SubscriptionPlanSchema);
