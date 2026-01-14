// cron/subscriptionCheck.js
import cron from 'node-cron';
import Subscription from '../models/Subscription.js';
import Store from '../models/Store.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { sendEmail, getTemplate } from '../services/emailService.js';

let jobStarted = false;

const runSubscriptionCheck = async () => {
  console.log('📆 Running subscription expiry check logic...');
  try {
    const now = new Date();

    // 1. FIND SUBSCRIPTIONS EXPIRING IN 7 DAYS → Send warning
    const expiringIn7Days = await Subscription.find({
      status: 'active',
      endDate: {
        $gte: new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000),
        $lt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
      }
    }).populate('storeId');

    for (const sub of expiringIn7Days) {
      const existing = await Notification.findOne({
        storeId: sub.storeId._id,
        type: 'subscription-expiring',
        message: { $regex: '7 دن' },
        createdAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
      });

      if (!existing) {
        const notif = await Notification.create({
          storeId: sub.storeId._id,
          recipientId: sub.storeId.ownerId,
          type: 'subscription-expiring',
          title: 'سبسکرپشن الرٹ',
          message: 'آپ کی سبسکرپشن 7 دن میں ختم ہو جائے گی۔ براہ کرم بروقت تجدید کریں۔',
          actionUrl: '/subscription',
          severity: 'warning'
        });

        const owner = await User.findById(sub.storeId.ownerId);
        if (owner && owner.email) {
          const template = getTemplate('subscription-expiring', notif);
          await sendEmail(owner.email, template.subject, notif.message, template.html);
        }
      }
    }

    // 2. FIND SUBSCRIPTIONS EXPIRING TODAY
    const expiringToday = await Subscription.find({
      status: 'active',
      endDate: { $gte: now, $lt: new Date(now.getTime() + 24 * 60 * 60 * 1000) }
    }).populate('storeId');

    for (const sub of expiringToday) {
      const existingToday = await Notification.findOne({
        storeId: sub.storeId._id,
        type: 'subscription-expiring',
        message: { $regex: 'آج' },
        createdAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
      });

      if (!existingToday) {
        const notif = await Notification.create({
          storeId: sub.storeId._id,
          recipientId: sub.storeId.ownerId,
          type: 'subscription-expiring',
          title: 'سبسکرپشن ختم ہونے والی ہے',
          message: 'آپ کی سبسکرپشن آج ختم ہو رہی ہے۔ براہ کرم اپ گریڈ کریں۔',
          actionUrl: '/subscription',
          severity: 'warning'
        });

        const owner = await User.findById(sub.storeId.ownerId);
        if (owner && owner.email) {
          const template = getTemplate('subscription-expiring', notif);
          await sendEmail(owner.email, template.subject, notif.message, template.html);
        }
      }
    }

    // 3. MOVE TO GRACE PERIOD
    const expiredSubs = await Subscription.find({
      status: 'active',
      endDate: { $lt: now }
    });

    for (const sub of expiredSubs) {
      const graceEnd = new Date(sub.endDate);
      graceEnd.setDate(graceEnd.getDate() + sub.gracePeriodDays);

      sub.status = 'grace_period';
      sub.gracePeriodEndDate = graceEnd;
      await sub.save();

      await Store.findByIdAndUpdate(sub.storeId, {
        subscriptionStatus: 'grace_period',
        gracePeriodEndDate: graceEnd
      });

      const store = await Store.findById(sub.storeId);
      await Notification.create({
        storeId: sub.storeId,
        recipientId: store.ownerId,
        type: 'grace-period-started',
        title: 'گریس پیریڈ شروع ہو گئی ہے',
        message: `آپ کی سبسکرپشن ختم ہو گئی ہے۔ آپ کے پاس ${sub.gracePeriodDays} دن ہیں۔`,
        actionUrl: '/subscription',
        severity: 'warning'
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

        await Notification.create({
          storeId: store._id,
          recipientId: store.ownerId,
          type: 'trial-ended',
          title: 'ٹرائل ختم ہو گیا ہے',
          message: 'آپ کا 30 دن کا مفت ٹرائل ختم ہو گیا ہے۔ براہ کرم خدمات جاری رکھنے کے لیے سبسکرائب کریں۔',
          actionUrl: '/subscription',
          severity: 'critical'
        });

        const owner = await User.findById(store.ownerId);
        if (owner && owner.email) {
          const t = getTemplate('trial_ended', { storeName: store.name });
          await sendEmail(owner.email, t.subject, 'Your free trial has ended', t.html);
        }
      }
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
    const message = daysLeft === 7
      ? `آپ کا مفت ٹرائل 7 دن میں ختم ہو جائے گا۔ اب وقت ہے کہ آپ اپنے پسندیدہ پلان کا انتخاب کریں!`
      : `صرف 3 دن باقی! آپ کا ٹرائل ختم ہونے والا ہے۔ اپنی خدمات جاری رکھنے کے لیے آج ہی اپ گریڈ کریں۔`;

    const notif = await Notification.create({
      storeId: store._id,
      recipientId: store.ownerId,
      type: 'trial-reminder',
      title: 'ٹرائل ریمائنڈر',
      message,
      actionUrl: '/subscription',
      severity: 'warning'
    });

    const owner = await User.findById(store.ownerId);
    if (owner && owner.email) {
      const template = getTemplate('trial_reminder', {
        storeName: store.name,
        daysLeft,
        message: notif.message
      });
      await sendEmail(owner.email, template.subject, notif.message, template.html);
    }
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