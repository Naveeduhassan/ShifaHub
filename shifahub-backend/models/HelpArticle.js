import mongoose from 'mongoose';

const HelpArticleSchema = new mongoose.Schema({
    title: {
        en: { type: String, required: true },
        ur: { type: String, required: true }
    },
    content: {
        en: { type: String, required: true }, // Markdown supported
        ur: { type: String, required: true }
    },
    slug: {
        type: String,
        required: true,
        unique: true
    },
    category: {
        type: String,
        required: true
    },
    icon: {
        type: String, // Lucide icon name string
        default: 'BookOpen'
    },
    audience: {
        type: String,
        enum: ['all', 'owner', 'staff', 'superAdmin'],
        default: 'all'
    },
    isPublished: {
        type: Boolean,
        default: true
    },
    order: {
        type: Number,
        default: 0
    },
    difficultWord: {
        type: String,
        default: ''
    },
    urduExample: {
        type: String,
        default: ''
    },
    isHighlight: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

export default mongoose.model('HelpArticle', HelpArticleSchema);
