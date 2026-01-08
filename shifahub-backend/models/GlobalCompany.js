// models/GlobalCompany.js
import mongoose from 'mongoose';

const GlobalCompanySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        unique: true
    },
    code: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        uppercase: true
    },
    country: {
        type: String,
        default: 'Pakistan'
    },
    logo: {
        type: String // URL to logo
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

GlobalCompanySchema.index({ name: 'text', code: 'text' });

export default mongoose.model('GlobalCompany', GlobalCompanySchema);
