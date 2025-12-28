import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema({
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: false // Null for Super Admin global notifications
  },
  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  role: {
    type: String,
    enum: ['superAdmin', 'owner', 'staff'],
    required: false
  },
  type: {
    type: String,
    enum: [
      'expiry',
      'low-stock',
      'payment-received',
      'info',
      'system',
      'subscription-expiring',
      'grace-period-started',
      'subscription-blocked'
    ],
    required: true
  },
  title: {
    type: String,
    required: true,
    default: 'Notification'
  },
  message: {
    type: String,
    required: true
  },
  actionUrl: {
    type: String,
    default: null
  },
  read: {
    type: Boolean,
    default: false
  },
  severity: {
    type: String,
    enum: ['info', 'warning', 'error'],
    default: 'info'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('Notification', NotificationSchema);