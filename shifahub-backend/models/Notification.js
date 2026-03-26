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
      'low_stock',
      'out-of-stock',
      'out_of_stock',
      'payment-received',
      'payment_received',
      'info',
      'system',
      'subscription-expiring',
      'subscription_expiring',
      'grace-period-started',
      'grace_period_started',
      'subscription-blocked',
      'subscription',
      'welcome',
      'trial-reminder',
      'trial_reminder',
      'trial-ended',
      'trial_ended',
      'backup_reminder',
      'daily-report',
      'monthly-report'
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
    enum: ['info', 'warning', 'error', 'critical'],
    default: 'info'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for unread count and recipient-based lookup
NotificationSchema.index({ recipientId: 1, read: 1, createdAt: -1 });

export default mongoose.model('Notification', NotificationSchema);