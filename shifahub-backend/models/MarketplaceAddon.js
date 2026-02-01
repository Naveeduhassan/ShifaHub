// models/MarketplaceAddon.js
import mongoose from 'mongoose';

const MarketplaceAddonSchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        help: "Technical key for store.optionalExtras mapping (e.g., hasScannerSupport)"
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
    price: {
        type: String,
        required: true,
        placeholder: "e.g. 25,000 PKR or 15k / yr"
    },
    icon: {
        type: String,
        default: 'Zap',
        help: "Lucide icon name"
    },
    color: {
        type: String,
        default: 'blue',
        enum: ['blue', 'emerald', 'indigo', 'amber', 'rose', 'purple', 'slate', 'cyan']
    },
    isActive: {
        type: Boolean,
        default: true,
        help: "Global visibility in the Marketplace"
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

export default mongoose.model('MarketplaceAddon', MarketplaceAddonSchema);
