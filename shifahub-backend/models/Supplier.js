// models/Supplier.js
import mongoose from 'mongoose';

const SupplierSchema = new mongoose.Schema({
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true,
  },
  name: {
    type: String,
    required: [true, 'Contact person name is required'],
    trim: true,
    maxlength: 100,
  },
  company: {
    type: String,
    required: [true, 'Company name is required'],
    trim: true,
    maxlength: 100,
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    match: [/^[+]?[0-9\s\-()]{10,20}$/, 'Please enter a valid phone number'],
  },
  email: {
    type: String,
    lowercase: true,
    match: [/^\w+([-.]?\w+)*@\w+([-.]?\w+)*\.\w{2,}$/i, 'Invalid email'],
  },
  address: {
    type: String,
    trim: true,
  },
  country: {
    type: String,
    default: 'Pakistan'
  },
  companyCode: {
    type: String, // Unique company identifier
    trim: true,
    index: true
  },
  areaCode: {
    type: String, // Code for specific area/region
    trim: true,
    index: true
  },
  globalCompanyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GlobalCompany'
  },
  notes: {
    type: String,
    maxlength: 500,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  // Pro Features: B2B Logic
  paymentTerms: {
    type: String,
    enum: ['Net 15', 'Net 30', 'Net 60', 'Immediate'],
    default: 'Net 30'
  },
  creditLimit: {
    type: Number,
    default: 0 // 0 = Unknown/Unlimited
  },
  taxId: {
    type: String, // NTN/STRN
    trim: true
  },
  totalPurchases: {
    type: Number,
    default: 0,
    min: 0,
  },
  paidAmount: {
    type: Number,
    default: 0,
    min: 0,
  },
  outstandingBalance: {
    type: Number,
    default: 0,
    min: 0,
  },
  lastPurchaseDate: {
    type: Date,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Pre-save middleware
SupplierSchema.pre('save', async function () {
  this.updatedAt = Date.now();
});

// Indexes
SupplierSchema.index({ storeId: 1, name: 1 });
SupplierSchema.index({ storeId: 1, company: 1 });
SupplierSchema.index({ storeId: 1, phone: 1 });

export default mongoose.model('Supplier', SupplierSchema);