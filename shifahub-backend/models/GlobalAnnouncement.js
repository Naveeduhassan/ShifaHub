// models/GlobalAnnouncement.js
import mongoose from 'mongoose';

const GlobalAnnouncementSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    message: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['info', 'warning', 'success', 'danger', 'maintenance'],
        default: 'info'
    },
    targetAudience: {
        type: String,
        enum: ['all', 'expired_stores', 'active_stores'],
        default: 'all'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    expiryDate: {
        type: Date
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

export default mongoose.model('GlobalAnnouncement', GlobalAnnouncementSchema);
