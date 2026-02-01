// models/Customer.js
import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true,
  },
  name: {
    type: String,
    required: [true, 'Customer name is required'],
    trim: true,
    maxlength: 100
  },
  customerType: {
    type: String,
    enum: ['Regular', 'Walk-in', 'Credit', 'VIP'],
    default: 'Regular'
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    match: [/^[+]?[0-9\s\-()]{10,20}$/, 'Invalid phone number']
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    maxlength: 100,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*\.\w{2,}$/i, 'Invalid email']
  },
  address: {
    type: String,
    trim: true,
    maxlength: 200
  },
  totalPurchases: {
    type: Number,
    default: 0,
    min: 0
  },
  outstandingBalance: {
    type: Number,
    default: 0,
    min: 0
  },
  // New fields for enhanced customer management
  discount: {
    // total cumulative discount applied to customer (currency)
    type: Number,
    default: 0,
    min: 0
  },
  credit: {
    // credit issued to customer (currency)
    type: Number,
    default: 0,
    min: 0
  },
  creditLimit: {
    // Pro Feature: Limit on udhaari
    type: Number,
    default: 5000, // Safe default
  },
  trustScore: {
    // Pro Feature: Auto-calculated score (0-100)
    type: Number,
    default: 100,
    min: 0,
    max: 100
  },
  paidAmount: {
    // total amount paid by customer
    type: Number,
    default: 0,
    min: 0
  },
  lastPurchaseDate: {
    type: Date,
  },
  medicineHistory: [
    {
      name: String,
      quantity: Number,
      date: Date,
      price: Number,
      invoiceNumber: String
    }
  ],
  udharHistory: [
    {
      date: { type: Date, default: Date.now },
      amount: { type: Number, required: true },
      description: String,
      invoiceNumber: String,
      paid: { type: Boolean, default: false },
      paidDate: Date
    }
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// ✅ Critical indexes
customerSchema.index({ storeId: 1, phone: 1 }, { unique: true });
customerSchema.index({ storeId: 1, name: 1 });

export default mongoose.model('Customer', customerSchema);