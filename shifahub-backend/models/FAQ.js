import mongoose from 'mongoose';

const FAQSchema = new mongoose.Schema({
    question: {
        en: { type: String, required: true },
        ur: { type: String, required: true }
    },
    answer: {
        en: { type: String, required: true },
        ur: { type: String, required: true }
    },
    category: {
        type: String,
        enum: ['billing', 'inventory', 'sales', 'account', 'technical', 'general', 'security', 'finance'],
        default: 'general'
    },
    order: {
        type: Number,
        default: 0
    },
    isPublished: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

export default mongoose.model('FAQ', FAQSchema);
