// models/Policy.js
import mongoose from 'mongoose';

const PolicySchema = new mongoose.Schema({
    type: {
        type: String,
        required: true,
        unique: true,
        enum: ['terms', 'privacy', 'refund', 'sla']
    },
    title: {
        type: String,
        required: true
    },
    content: {
        type: String, // Stored as Markdown or HTML
        required: true
    },
    lastUpdated: {
        type: Date,
        default: Date.now
    },
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

export default mongoose.model('Policy', PolicySchema);
