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
  isBlocked: {
    type: Boolean,
    default: false
  },
  logoUrl: { type: String, default: '' },
  receiptSettings: {
    footerMessage: { type: String, default: 'Medicines once sold cannot be returned without invoice.' },
    showFooterMessage: { type: Boolean, default: true },
    showLogo: { type: Boolean, default: true },
    showQrCode: { type: Boolean, default: true },
    enableCameraScanner: { type: Boolean, default: true },
    enableHandheldScanner: { type: Boolean, default: true }
  },

  isActive: {
    type: Boolean,
    default: true,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
  // models/Store.js (ADD THESE FIELDS)
  // ... existing fields ...

  // Subscription management
  subscriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subscription',
    default: null
  },
  subscriptionStatus: {
    type: String,
    enum: ['active', 'grace_period', 'blocked', 'trial'],
    default: 'trial'
  },
  subscriptionExpiryDate: {
    type: Date,
    default: null
  },
  gracePeriodEndDate: {  // ✅ CRITICAL ADDITION
    type: Date,
    default: null
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
});

export default mongoose.model('Store', StoreSchema);