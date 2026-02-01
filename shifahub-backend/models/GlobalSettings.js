import mongoose from 'mongoose';

const GlobalSettingsSchema = new mongoose.Schema({
    maintenanceMode: {
        type: Boolean,
        default: false
    },
    maintenanceMessage: {
        type: String,
        default: 'ShifaHub is undergoing scheduled maintenance. We will be back shortly.'
    },
    allowNewRegistrations: {
        type: Boolean,
        default: true
    },
    marketplaceEnabled: {
        type: Boolean,
        default: true
    },
    systemAlert: {
        title: { type: String, default: '' },
        message: { type: String, default: '' },
        type: { type: String, enum: ['info', 'warning', 'danger'], default: 'info' },
        active: { type: Boolean, default: false }
    },
    lastBackup: { type: Date },
    version: { type: String, default: '1.0.0' }
}, { timestamps: true });

export default mongoose.model('GlobalSettings', GlobalSettingsSchema);
