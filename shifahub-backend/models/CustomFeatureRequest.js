import mongoose from 'mongoose';

const CustomFeatureRequestSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'medium'
    },
    status: {
        type: String,
        enum: ['pending', 'reviewed', 'quoted', 'in-progress', 'completed', 'rejected'],
        default: 'pending'
    },
    quotedPrice: {
        type: Number,
        default: 0
    },
    adminNotes: {
        type: String,
        default: ''
    },
    requestedDate: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

export default mongoose.model('CustomFeatureRequest', CustomFeatureRequestSchema);
