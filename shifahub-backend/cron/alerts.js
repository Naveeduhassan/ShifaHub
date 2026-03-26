// cron/alerts.js
import cron from 'node-cron';
import mongoose from 'mongoose';
import Store from '../models/Store.js';
import Medicine from '../models/Medicine.js';
import Notification from '../models/Notification.js';
import { createNotification } from '../services/notificationService.js';
import moment from 'moment';
import { sendSMS } from '../utils/sms.js';
import User from '../models/User.js';
import { sendEmail, getTemplate } from '../services/emailService.js';

let jobStarted = false;

const runAlertsJob = async () => {
  console.log('⏰ Running daily alerts job logic...');

  if (mongoose.connection.readyState !== 1) {
    console.error('❌ Alert job skipped: Database not connected.');
    return;
  }

  try {
    const stores = await Store.find({ isBlocked: false, approvalStatus: 'approved' });

    const LOW_STOCK_THRESHOLD = 15; // Trigger low stock when <= 15

    for (const store of stores) {
      // 1. Expiry Alerts
      const today = new Date();
      const alertThreshold = new Date(today.getTime() + store.alertDays * 24 * 60 * 60 * 1000);

      const expiringMedicines = await Medicine.find({
        storeId: store._id,
        expiry: { $gte: today, $lte: alertThreshold },
      });

      if (expiringMedicines.length > 0) {
        // Check if we already sent an expiry alert for this store today
        const existingExpiry = await Notification.findOne({
          storeId: store._id,
          type: 'expiry',
          createdAt: { $gte: moment().startOf('day').toDate() }
        });

        if (!existingExpiry) {
          await createNotification({
            storeId: store._id,
            recipientId: store.ownerId,
            type: 'expiry',
            title: store.language === 'ur' ? `${expiringMedicines.length} دوائیں جلد ختم ہو رہی ہیں` : `${expiringMedicines.length} Medicines Expiring Soon`,
            message: store.language === 'ur'
              ? `ان دوائیوں کی میعاد ${store.alertDays} دنوں میں ختم ہو جائے گی۔`
              : `These medicines will expire within ${store.alertDays} days.`,
            actionUrl: '/inventory?filter=expiring',
            severity: 'warning'
          });
        }
      }

      // 2. Low Stock Alerts (threshold: LOW_STOCK_THRESHOLD)
      const lowStockMedicines = await Medicine.find({
        storeId: store._id,
        stock: { $lte: LOW_STOCK_THRESHOLD }
      });

      if (lowStockMedicines.length > 0) {
        const existingLowStock = await Notification.findOne({
          storeId: store._id,
          type: 'low-stock',
          createdAt: { $gte: moment().startOf('day').toDate() }
        });

        if (!existingLowStock) {
          // Build message with sample of medicine names
          const names = lowStockMedicines.map(m => m.name).slice(0, 20).join(', ');
          const message = store.language === 'ur'
            ? `آپ کے پاس ${lowStockMedicines.length} دوائیں (${names}) اسٹاک ${LOW_STOCK_THRESHOLD} یا اس سے کم ہیں۔`
            : `You have ${lowStockMedicines.length} medicines (${names}) with stock <= ${LOW_STOCK_THRESHOLD}.`;

          try {
            await createNotification({
              storeId: store._id,
              recipientId: store.ownerId,
              type: 'low-stock',
              title: store.language === 'ur' ? 'اسٹاک الرٹ' : 'Stock Alert',
              message,
              actionUrl: '/dashboard/medicines',
              severity: 'warning'
            });
          } catch (notifyErr) {
            console.error('Low stock notification failed:', notifyErr.message);
          }
        }
      }
    }

    console.log('✅ Daily alerts logic completed.');

  } catch (err) {
    console.error('❌ Alert job failed:', err.message);
  }
};

export const start = () => {
  if (jobStarted) return;
  jobStarted = true;

  // Run daily at 8 AM
  cron.schedule('0 8 * * *', async () => {
    await runAlertsJob();
  });

  // Run once on startup (with 5s delay to ensure DB/Server is ready)
  setTimeout(async () => {
    console.log('🚀 Running initial alerts job...');
    await runAlertsJob();
  }, 5000);

  console.log('✅ Cron job started: Daily alerts at 8 AM (and initial trigger)');
};
