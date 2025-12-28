// cron/analyticsAlerts.js
import cron from 'node-cron';
import Store from '../models/Store.js';
import Sale from '../models/Sale.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { sendEmail, getTemplate } from '../services/emailService.js';
import { createNotification } from '../services/notificationService.js';
import moment from 'moment';

let jobStarted = {
    daily: false,
    monthly: false
};

const runDailyAnalytics = async () => {
    console.log('📊 Running daily analytics alert logic...');
    try {
        const stores = await Store.find({ isActive: true });
        const yesterday = moment().subtract(1, 'day').startOf('day');
        const today = moment().startOf('day');

        for (const store of stores) {
            const yesterdaySales = await Sale.aggregate([
                {
                    $match: {
                        storeId: store._id,
                        createdAt: { $gte: yesterday.toDate(), $lt: today.toDate() }
                    }
                },
                { $group: { _id: null, total: { $sum: '$total' } } }
            ]);

            const totalAmount = yesterdaySales[0]?.total || 0;

            if (totalAmount > 0) {
                // Check if already notified today
                const existing = await Notification.findOne({
                    storeId: store._id,
                    type: 'info',
                    message: { $regex: 'کل آپ کی کل سیلز' },
                    createdAt: { $gte: moment().startOf('day').toDate() }
                });

                if (!existing) {
                    const notif = await Notification.create({
                        storeId: store._id,
                        recipientId: store.ownerId,
                        type: 'info',
                        title: store.language === 'ur' ? 'یومیہ سیلز رپورٹ' : 'Daily Sales Report',
                        message: store.language === 'ur'
                            ? `کل آپ کی کل سیلز ${totalAmount.toLocaleString()} روپیہ رہیں۔`
                            : `Your total sales yesterday were Rs. ${totalAmount.toLocaleString()}.`,
                        actionUrl: '/reports/sales',
                        severity: 'info'
                    });

                    const owner = await User.findById(store.ownerId);
                    if (owner && owner.email) {
                        const template = getTemplate('info', notif);
                        await sendEmail(owner.email, template.subject, notif.message, template.html);
                    }
                }
            }
        }
        console.log('✅ Daily analytics logic completed.');
    } catch (err) {
        console.error('❌ Daily analytics failed:', err.message);
    }
};

export const startAnalyticsCron = () => {
    if (jobStarted.daily) return;
    jobStarted.daily = true;

    // Daily at 9 AM
    cron.schedule('0 9 * * *', async () => {
        await runDailyAnalytics();
    });

    // Monthly report - 1st of month at 10:00
    if (!jobStarted.monthly) {
        jobStarted.monthly = true;
        cron.schedule('0 10 1 * *', async () => {
            try {
                const stores = await Store.find({ isActive: true });
                const startOfMonth = moment().startOf('month').toDate();
                const endOfMonth = moment().endOf('month').toDate();

                for (const store of stores) {
                    const monthSales = await Sale.aggregate([
                        {
                            $match: {
                                storeId: store._id,
                                createdAt: { $gte: startOfMonth, $lte: endOfMonth }
                            }
                        },
                        { $group: { _id: null, total: { $sum: '$total' } } }
                    ]);

                    const totalAmount = monthSales[0]?.total || 0;
                    if (totalAmount > 0) {
                        const message = store.language === 'ur'
                            ? `آپ کی پچھلے ماہ کی کل سیلز ${totalAmount.toLocaleString()} روپیہ رہیں۔`
                            : `Your total sales last month were Rs. ${totalAmount.toLocaleString()}.`;

                        await createNotification({
                            storeId: store._id,
                            recipientId: store.ownerId,
                            type: 'info',
                            title: store.language === 'ur' ? 'ماہانہ سیلز رپورٹ' : 'Monthly Sales Report',
                            message,
                            actionUrl: '/reports/sales',
                            severity: 'info'
                        });
                    }
                }
            } catch (err) {
                console.error('❌ Monthly analytics failed:', err.message);
            }
        });
    }

    // Run once on startup
    setTimeout(async () => {
        console.log('🚀 Running initial analytics job...');
        await runDailyAnalytics();
    }, 10000);

    console.log('✅ Analytics cron started (and initial trigger)');
};
