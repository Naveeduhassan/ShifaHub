// models/StoreConfig.js
import mongoose from 'mongoose';

const StoreConfigSchema = new mongoose.Schema({
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: [true, 'Store ID is required'],
    unique: true,
  },
  
  // Margin configuration
  defaultMargin: {
    type: Number,
    default: 15, // percentage
    min: [0, 'Margin cannot be negative'],
    max: [100, 'Margin cannot exceed 100%'],
  },
  
  categoryMargins: {
    type: Map,
    of: Number, // category name → margin percentage
    default: new Map(),
  },
  
  // Feature flags
  features: {
    globalCatalogEnabled: {
      type: Boolean,
      default: true,
    },
    smartReceiveEnabled: {
      type: Boolean,
      default: true,
    },
    autoMarginEnabled: {
      type: Boolean,
      default: true,
    },
    autoBatchEnabled: {
      type: Boolean,
      default: true,
    },
    barcodeScanningEnabled: {
      type: Boolean,
      default: false,
    },
  },
  
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Update the updatedAt timestamp on save
StoreConfigSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

export default mongoose.model('StoreConfig', StoreConfigSchema);
