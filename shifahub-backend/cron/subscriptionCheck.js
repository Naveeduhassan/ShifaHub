// cron/subscriptionCheck.js
import cron from 'node-cron';
import mongoose from 'mongoose';
import Subscription from '../models/Subscription.js';
import Store from '../models/Store.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { sendEmail, getTemplate } from '../services/emailService.js';
import { createNotification } from '../services/notificationService.js';
import moment from 'moment';

let jobStarted = false;

const runSubscriptionCheck = async () => {
  console.log('📆 Running subscription expiry check logic...');

  if (mongoose.connection.readyState !== 1) {
    console.error('❌ Subscription check skipped: Database not connected.');
    return;
  }

  try {
    const now = new Date();

    // 1. FIND SUBSCRIPTIONS EXPIRING IN 7, 3, or 1 DAYS → Send warnings
    const relevantDays = [7, 3, 1];
    for (const days of relevantDays) {
      const dayStart = new Date(now.getTime() + (days - 1) * 24 * 60 * 60 * 1000);
      const dayEnd = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

      const expiringInDays = await Subscription.find({
        status: 'active',
        endDate: { $gte: dayStart, $lt: dayEnd }
      }).populate('storeId');

      for (const sub of expiringInDays) {
        const store = sub.storeId;
        if (!store) continue;

        const existing = await Notification.findOne({
          storeId: store._id,
          type: 'subscription-expiring',
          message: { $regex: `${days} (دن|day)` },
          createdAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
        });

        if (!existing) {
          await createNotification({
            storeId: store._id,
            recipientId: store.ownerId,
            type: 'subscription-expiring',
            title: store.language === 'ur' ? 'سبسکرپشن الرٹ' : 'Subscription Alert',
            message: store.language === 'ur'
              ? `آپ کی سبسکرپشن ${days} دن میں ختم ہو جائے گی۔ براہ کرم بروقت تجدید کریں۔`
              : `Your subscription will expire in ${days} days. Please renew on time.`,
            actionUrl: '/subscription',
            severity: days === 1 ? 'critical' : 'warning',
            lang: 'both'
          });
        }
      }
    }

    // 2. FIND SUBSCRIPTIONS EXPIRING TODAY
    const expiringToday = await Subscription.find({
      status: 'active',
      endDate: { $gte: now, $lt: new Date(now.getTime() + 24 * 60 * 60 * 1000) }
    }).populate('storeId');

    for (const sub of expiringToday) {
      const store = sub.storeId;
      const existingToday = await Notification.findOne({
        storeId: store._id,
        type: 'subscription-expiring',
        message: { $regex: 'آج' },
        createdAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
      });

      if (!existingToday) {
        await createNotification({
          storeId: store._id,
          recipientId: store.ownerId,
          type: 'subscription-expiring',
          title: store.language === 'ur' ? 'سبسکرپشن ختم ہونے والی ہے' : 'Subscription Expiring Today',
          message: 'Your subscription is expiring today. Please subscribe to continue services. | آپ کی سبسکرپشن آج ختم ہو رہی ہے۔ براہ کرم اپ گریڈ کریں۔',
          actionUrl: '/subscription',
          severity: 'warning',
          lang: 'both'
        });
      }
    }

    // 3. MOVE TO GRACE PERIOD
    const expiredSubs = await Subscription.find({
      status: 'active',
      endDate: { $lt: now }
    }).populate('storeId');

    for (const sub of expiredSubs) {
      const store = sub.storeId;
      const graceEnd = new Date(sub.endDate);
      graceEnd.setDate(graceEnd.getDate() + sub.gracePeriodDays);

      sub.status = 'grace_period';
      sub.gracePeriodEndDate = graceEnd;
      await sub.save();

      await Store.findByIdAndUpdate(sub.storeId, {
        subscriptionStatus: 'grace_period',
        gracePeriodEndDate: graceEnd
      });

      await createNotification({
        storeId: store._id,
        recipientId: store.ownerId,
        type: 'grace-period-started',
        title: store.language === 'ur' ? 'گریس پیریڈ شروع ہو گئی ہے' : 'Grace Period Started',
        message: `Your subscription has expired. You have a ${sub.gracePeriodDays}-day grace period to renew. | آپ کی سبسکرپشن ختم ہو گئی ہے۔ آپ کے پاس ${sub.gracePeriodDays} دن ہیں۔`,
        actionUrl: '/subscription',
        severity: 'warning',
        forceEmail: true,
        lang: 'both',
        gracePeriodDays: sub.gracePeriodDays,
        deadline: moment(graceEnd).format('DD MMM YYYY')
      });
    }

    // 4. HANDLE TRIAL EXPIRY & REMINDERS
    const trials = await Store.find({ subscriptionStatus: 'trial' });

    for (const store of trials) {
      const expiry = new Date(store.subscriptionExpiryDate);
      const diffDays = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));

      // CASE: Expiring in 7 days
      if (diffDays === 7) {
        await createTrialReminder(store, 7);
      }
      // CASE: Expiring in 3 days
      else if (diffDays === 3) {
        await createTrialReminder(store, 3);
      }
      // CASE: Expired Today
      else if (diffDays <= 0) {
        store.subscriptionStatus = 'blocked';
        store.isBlocked = true;
        await store.save();

        await createNotification({
          storeId: store._id,
          recipientId: store.ownerId,
          type: 'subscription-blocked',
          title: store.language === 'ur' ? 'ٹرائل ختم ہو گیا ہے' : 'Trial Ended',
          message: `Your 30-day free trial has ended. Please subscribe to keep your account active. | آپ کا 30 دن کا مفت ٹرائل ختم ہو گیا ہے۔ براہ کرم خدمات جاری رکھنے کے لیے سبسکرائب کریں۔`,
          actionUrl: '/subscription',
          severity: 'critical',
          forceEmail: true,
          lang: 'both'
        });
      }
    }

    // 5. MOVE FROM GRACE PERIOD TO BLOCKED
    const graceExpiredSubs = await Subscription.find({
      status: 'grace_period',
      gracePeriodEndDate: { $lt: now }
    }).populate('storeId');

    for (const sub of graceExpiredSubs) {
      sub.status = 'blocked';
      await sub.save();

      await Store.findByIdAndUpdate(sub.storeId, {
        subscriptionStatus: 'blocked',
        isBlocked: true
      });

      await createNotification({
        storeId: sub.storeId._id,
        recipientId: sub.storeId.ownerId,
        type: 'subscription-blocked',
        title: sub.storeId.language === 'ur' ? 'اکاؤنٹ معطل کر دیا گیا ہے' : 'Account Suspended',
        message: 'Your grace period has ended. Please renew your subscription to reactivate your store. | آپ کی رعایت کی مدت ختم ہو گئی ہے۔ اپنے اسٹور کو دوبارہ فعال کرنے کے لیے دوبارہ سبسکرائب کریں۔',
        actionUrl: '/subscription',
        severity: 'critical',
        forceEmail: true,
        lang: 'both'
      });
    }

    console.log('✅ Subscription check logic completed');
  } catch (error) {
    console.error('❌ Subscription check error:', error);
  }
};

// HELPER: Create Trial Reminder Notification & Email
const createTrialReminder = async (store, daysLeft) => {
  const existing = await Notification.findOne({
    storeId: store._id,
    type: 'trial-reminder',
    message: { $regex: `${daysLeft}` },
    createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
  });

  if (!existing) {
    const enMsg = daysLeft === 7
      ? `Your free trial will end in 7 days. Now is the perfect time to choose your favorite plan!`
      : `Only 3 days left! Your trial is about to end. Upgrade today to keep your services running.`;

    const urMsg = daysLeft === 7
      ? `آپ کا مفت ٹرائل 7 دن میں ختم ہو جائے گا۔ اب وقت ہے کہ آپ اپنے پسندیدہ پلان کا انتخاب کریں!`
      : `صرف 3 دن باقی! آپ کا ٹرائل ختم ہونے والا ہے۔ اپنی خدمات جاری رکھنے کے لیے آج ہی اپ گریڈ کریں۔`;

    const message = `${enMsg} | ${urMsg}`;

    await createNotification({
      storeId: store._id,
      recipientId: store.ownerId,
      type: 'trial-reminder',
      title: store.language === 'ur' ? 'ٹرائل ریمائنڈر' : 'Trial Reminder',
      message,
      actionUrl: '/subscription',
      severity: 'warning',
      forceEmail: true,
      lang: 'both',
      daysLeft
    });
  }
};

export const startSubscriptionCron = () => {
  if (jobStarted) return;
  jobStarted = true;

  cron.schedule('0 0 * * *', async () => {
    await runSubscriptionCheck();
  });

  setTimeout(async () => {
    console.log('🚀 Running initial subscription check...');
    await runSubscriptionCheck();
  }, 7000);

  console.log('✅ Subscription cron started (and initial trigger)');
};