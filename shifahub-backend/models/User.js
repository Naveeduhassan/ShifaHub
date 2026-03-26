// models/User.js
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*\.\w{2,}$/i, 'Please enter a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
    select: false, // Don't return password in responses
  },
  employeeId: {
    type: String, // Custom Staff ID (e.g., "S-001")
    trim: true,
  },
  role: {
    type: String,
    enum: ['superAdmin', 'owner', 'staff', 'support', 'finance', 'admin'],
    default: 'staff',
  },
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    default: null, // Super Admin has null
    index: true,
  },

  hasCompletedOnboarding: {
    type: Boolean,
    default: false
  },
  permissions: {
    type: [String],
    default: [],
    enum: [
      // Basic Access
      'view_dashboard',           // View dashboard statistics

      // Inventory Management
      'manage_medicines',         // Add, edit, delete medicines and batches
      'view_inventory',           // View-only access to inventory

      // Sales & Transactions
      'manage_sales',             // Process sales transactions
      'manage_returns',           // Process return transactions
      'void_sales',               // Void/cancel sales (sensitive)

      // Customer & Supplier Management
      'manage_customers',         // Manage customer records
      'manage_suppliers',         // Manage supplier records

      // Financial & Reporting
      'view_reports',             // View general business reports
      'view_financial_reports',   // View profit/loss and financial data
      'manage_expenses',          // Track and manage store expenses
      'export_data',              // Export reports and data to CSV/PDF

      // Staff & Administration
      'manage_staff',             // Create, edit, delete staff accounts
      'delete_records',           // Delete sensitive records (with audit trail)

      // Advanced Features
      'manage_settings',          // Modify store settings
      'view_audit_logs'           // View audit logs (typically owner-only)
    ]
  },
  isActive: {
    type: Boolean,
    default: true
  },
  // Email verification + OTP
  emailVerified: {
    type: Boolean,
    default: false
  },
  otpCode: {
    type: String,
    default: null
  },
  otpExpiry: {
    type: Date,
    default: null
  },
  // Trial period for self-registered owners
  trialStart: {
    type: Date,
    default: null
  },
  trialEnd: {
    type: Date,
    default: null
  },
  passwordResetToken: {
    type: String,
    default: null
  },
  passwordResetExpires: {
    type: Date,
    default: null
  },
  // ─── Security Fields ───
  failedLoginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date,
    default: null
  },
  lastLoginAt: {
    type: Date,
    default: null
  },
  lastLoginIP: {
    type: String,
    default: null
  },
  lastLoginDevice: {
    type: String,
    default: null
  },
  knownIPs: {
    type: [String],
    default: []
  },
  knownDevices: {
    type: [String],
    default: []
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: {
    type: String,
    select: false,
    default: null
  },
  securityScore: {
    type: Number,
    default: 100,     // 100 = fully trusted, decreases with anomalies
    min: 0,
    max: 100
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Virtual: check if account is currently locked
UserSchema.virtual('isLocked').get(function () {
  return !!(this.lockUntil && this.lockUntil > new Date());
});

// Hash password before saving
UserSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compare password
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model('User', UserSchema);