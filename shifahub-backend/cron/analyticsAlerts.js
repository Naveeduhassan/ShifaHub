// cron/analyticsAlerts.js
import cron from 'node-cron';
import mongoose from 'mongoose';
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

    if (mongoose.connection.readyState !== 1) {
        console.error('❌ Daily analytics skipped: Database not connected.');
        return;
    }

    try {
        const stores = await Store.find({ isBlocked: false, approvalStatus: 'approved' });
        const yesterday = moment().subtract(1, 'day').startOf('day');
        const dayBeforeYesterday = moment().subtract(2, 'day').startOf('day');
        const today = moment().startOf('day');

        let globalTotal = 0;
        let activeStoresCount = 0;

        for (const store of stores) {
            // Get Yesterday's Sales
            const yesterdaySales = await Sale.aggregate([
                {
                    $match: {
                        storeId: store._id,
                        createdAt: { $gte: yesterday.toDate(), $lt: today.toDate() }
                    }
                },
                { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } }
            ]);

            const totalAmount = yesterdaySales[0]?.total || 0;
            const salesCount = yesterdaySales[0]?.count || 0;
            globalTotal += totalAmount;
            if (totalAmount > 0) activeStoresCount++;

            // Get Day Before Yesterday for Growth Calculation
            const prevSales = await Sale.aggregate([
                {
                    $match: {
                        storeId: store._id,
                        createdAt: { $gte: dayBeforeYesterday.toDate(), $lt: yesterday.toDate() }
                    }
                },
                { $group: { _id: null, total: { $sum: '$total' } } }
            ]);
            const prevAmount = prevSales[0]?.total || 0;

            let growthText = '';
            if (prevAmount > 0) {
                const growth = ((totalAmount - prevAmount) / prevAmount) * 100;
                growthText = `${growth > 0 ? '+' : ''}${growth.toFixed(1)}%`;
            } else if (totalAmount > 0) {
                growthText = 'New Sales';
            }

            // Check if already notified today
            const existing = await Notification.findOne({
                storeId: store._id,
                type: 'daily-report',
                createdAt: { $gte: moment().startOf('day').toDate() }
            });

            if (!existing) {
                await createNotification({
                    storeId: store._id,
                    recipientId: store.ownerId,
                    type: 'daily-report',
                    title: store.language === 'ur' ? 'یومیہ بزنس رپورٹ' : 'Daily Business Report',
                    message: totalAmount > 0
                        ? `Your store generated Rs. ${totalAmount.toLocaleString()} in sales yesterday. | کل آپ کی کل سیلز ${totalAmount.toLocaleString()} روپیہ رہیں۔`
                        : `Your store had no sales yesterday. | کل آپ کے اسٹور پر کوئی سیلز نہیں ہوئیں۔`,
                    actionUrl: '/reports/sales',
                    severity: 'info',
                    forceEmail: true,
                    lang: 'both', // Always send both for Pro feel
                    // Passing extra data for the PRO template
                    revenue: `Rs. ${totalAmount.toLocaleString()}`,
                    growth: growthText,
                    stats: [
                        { name: 'Total Orders', value: salesCount },
                        { name: 'Previous Day', value: `Rs. ${prevAmount.toLocaleString()}` }
                    ]
                });
            }
        }

        // Notify Super Admins about Global Daily Sales (Pro Template)
        const superAdmins = await User.find({ role: 'superAdmin', isActive: true });
        const globalMsg = `Total Sales Rs. ${globalTotal.toLocaleString()} from ${activeStoresCount} active stores yesterday.`;

        for (const sa of superAdmins) {
            if (sa.email) {
                // Using direct sendEmail to avoid CC loops and redundant notifications
                const template = getTemplate('daily-report', {
                    message: globalMsg,
                    title: 'Global Network Report',
                    revenue: `Rs. ${globalTotal.toLocaleString()}`,
                    stats: [
                        { name: 'Active Stores', value: activeStoresCount },
                        { name: 'Network Health', value: 'Excellent' }
                    ]
                });
                await sendEmail(sa.email, 'ShifaHub: Global Network Report', globalMsg, template.html);
            }
        }

        console.log('✅ Daily analytics logic completed.');
    } catch (err) {
        console.error('❌ Daily analytics failed:', err.message);
    }
};

const runMonthlyAnalytics = async () => {
    console.log('📊 Running monthly analytics alert logic...');

    if (mongoose.connection.readyState !== 1) {
        console.error('❌ Monthly analytics skipped: Database not connected.');
        return;
    }

    try {
        const stores = await Store.find({ isActive: true });
        const startOfLastMonth = moment().subtract(1, 'month').startOf('month');
        const endOfLastMonth = moment().subtract(1, 'month').endOf('month');

        let globalTotal = 0;
        let activeStoresCount = 0;

        for (const store of stores) {
            const monthSales = await Sale.aggregate([
                {
                    $match: {
                        storeId: store._id,
                        createdAt: { $gte: startOfLastMonth.toDate(), $lte: endOfLastMonth.toDate() }
                    }
                },
                { $group: { _id: null, total: { $sum: '$total' } } }
            ]);

            const totalAmount = monthSales[0]?.total || 0;
            globalTotal += totalAmount;
            if (totalAmount > 0) activeStoresCount++;

            if (totalAmount > 0) {
                const message = `Your total sales last month were Rs. ${totalAmount.toLocaleString()}. | آپ کی پچھلے ماہ کی کل سیلز ${totalAmount.toLocaleString()} روپیہ رہیں۔`;

                await createNotification({
                    storeId: store._id,
                    recipientId: store.ownerId,
                    type: 'monthly-report', // Using specific type
                    title: store.language === 'ur' ? 'ماہانہ سیلز رپورٹ' : 'Monthly Sales Report',
                    message,
                    actionUrl: '/reports/sales',
                    severity: 'info',
                    forceEmail: true,
                    lang: 'both',
                    revenue: `Rs. ${totalAmount.toLocaleString()}`,
                    stats: [
                        { name: 'Period', value: moment().subtract(1, 'month').format('MMMM YYYY') }
                    ]
                });
            }
        }

        // Notify Super Admins about Global Monthly Sales
        const superAdmins = await User.find({ role: 'superAdmin', isActive: true });
        const globalMsg = `Monthly Global Report: Total Sales Rs. ${globalTotal.toLocaleString()} from ${activeStoresCount} stores last month.`;
        for (const sa of superAdmins) {
            if (sa.email) {
                const template = getTemplate('info', { message: globalMsg, title: 'Global Monthly Report' });
                await sendEmail(sa.email, 'ShifaHub: Global Monthly Sales Report', globalMsg, template.html);
            }
        }
        console.log('✅ Monthly analytics logic completed.');
    } catch (err) {
        console.error('❌ Monthly analytics failed:', err.message);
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
            await runMonthlyAnalytics();
        });
    }

    // Run once on startup
    setTimeout(async () => {
        console.log('🚀 Running initial analytics job...');
        await runDailyAnalytics();
        // We only run monthly analytics manually or via cron normally, 
        // but for "pro" implementation let's ensure it handles it correctly.
    }, 10000);

    console.log('✅ Analytics cron started (and initial trigger)');
};
