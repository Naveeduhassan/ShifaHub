// models/Store.js
import mongoose from 'mongoose';

const StoreSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Store name is required'],
    trim: true,
  },
  address: {
    type: String,
    required: [true, 'Address is required'],
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    match: [/^[+]?[0-9]{10,15}$/, 'Please enter a valid phone number'],
  },
  licenseNumber: { type: String, default: '' },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  ownerEmail: {
    type: String,
    lowercase: true,
    trim: true,
  },
  alertDays: {
    type: Number,
    default: 30, // Default 30 days before expiry
    min: 1,
    max: 90,
  },
  language: {
    type: String,
    enum: ['en', 'ur'],
    default: 'en',
  },
  layout: {
    type: String,
    enum: ['sidebar', 'navbar'],
    default: 'sidebar'
  },
  defaultReportRange: {
    type: String,
    enum: ['1', '7', '15', '30', 'custom'],
    default: '1',
  },
  subscriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subscription',
    default: null
  },
  subscriptionStatus: {
    type: String,
    enum: ['active', 'expired', 'grace_period', 'blocked', 'trial'],
    default: 'trial'
  },
  subscriptionExpiryDate: {
    type: Date,
    default: null
  },
  gracePeriodEndDate: {
    type: Date,
    default: null
  },
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'approved' // Default to approved for existing ones, new ones will be pending
  },
  suspensionReason: { type: String, default: '' },
  blockedAt: { type: Date },
  isBlocked: {
    type: Boolean,
    default: false
  },
  logoUrl: { type: String, default: '' },
  ntn: { type: String, default: '' },
  gstNumber: { type: String, default: '' },
  whatsapp: { type: String, default: '' },
  currency: { type: String, default: 'PKR' },

  receiptSettings: {
    footerMessage: { type: String, default: 'Medicines once sold cannot be returned without invoice.' },
    showFooterMessage: { type: Boolean, default: true },
    showLogo: { type: Boolean, default: true },
    showQrCode: { type: Boolean, default: true },
    enableCameraScanner: { type: Boolean, default: true },
    enableHandheldScanner: { type: Boolean, default: true },
    paperSize: { type: String, enum: ['thermal', 'a4', 'a5'], default: 'thermal' },
    headerMessage: { type: String, default: '' }
  },

  inventorySettings: {
    lowStockThreshold: { type: Number, default: 10 },
    expiryAlertDays: { type: Number, default: 30 },
    autoOutOfStock: { type: Boolean, default: true },
    batchTracking: { type: Boolean, default: true }
  },

  financialSettings: {
    profitCalculationMethod: { type: String, enum: ['FIFO', 'Average'], default: 'Average' },
    creditSaleLimit: { type: Number, default: 0 },
    taxPercentage: { type: Number, default: 0 },
    expenseCategories: { type: [String], default: ['Rent', 'Electricity', 'Salaries', 'Others'] }
  },

  notificationSettings: {
    expiryAlerts: { type: Boolean, default: true },
    lowStockAlerts: { type: Boolean, default: true },
    emailAlerts: { type: Boolean, default: false },
    whatsappAlerts: { type: Boolean, default: false },
    dailySummary: { type: Boolean, default: true }
  },

  advancedSettings: {
    scannerMode: { type: String, enum: ['standard', 'pro'], default: 'standard' },
    aiMode: { type: String, enum: ['disabled', 'predictive', 'financial'], default: 'disabled' },
  },

  brandingColors: {
    primary: { type: String, default: '#0ea5e9' }, // Default shifa blue
    secondary: { type: String, default: '#0f172a' } // Default slate 900
  },

  enabledFeatures: {
    type: [String],
    default: []
  },

  optionalExtras: {
    hasScannerSupport: { type: Boolean, default: false }, // Paid hardware integration
    hasCustomDev: { type: Boolean, default: false }, // Custom invoice/features
    hasManagedBackups: { type: Boolean, default: false }, // Automated cloud backups
    hasHosting: { type: Boolean, default: false } // Domain/SSL management
  },
  backupSettings: {
    frequency: { type: String, enum: ['daily', '3-day', 'weekly'], default: 'weekly' },
    lastBackupDate: { type: Date },
    lastBackupStatus: { type: String, enum: ['success', 'failed'], default: 'success' },
    notifyOnSuccess: { type: Boolean, default: false },
    notifyOnFailure: { type: Boolean, default: true },
  },
});

export default mongoose.model('Store', StoreSchema);