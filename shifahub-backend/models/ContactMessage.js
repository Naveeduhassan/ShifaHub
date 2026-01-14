import mongoose from 'mongoose';

const ContactMessageSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    phone: {
        type: String,
        trim: true
    },
    subject: {
        type: String,
        required: true,
        trim: true,
        default: 'General Inquiry'
    },
    message: {
        type: String,
        required: true
    },
    replyText: {
        type: String,
        default: null
    },
    status: {
        type: String,
        enum: ['pending', 'replied'],
        default: 'pending'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

export default mongoose.model('ContactMessage', ContactMessageSchema);
