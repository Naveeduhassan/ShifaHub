// controllers/storeController.js
import Store from '../models/Store.js';
import Sale from '../models/Sale.js';
import Medicine from '../models/Medicine.js';
import Expense from '../models/Expense.js'; // Import Expense
import GlobalAnnouncement from '../models/GlobalAnnouncement.js';
import CustomFeatureRequest from '../models/CustomFeatureRequest.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import MarketplaceAddon from '../models/MarketplaceAddon.js';
import GlobalSettings from '../models/GlobalSettings.js';
import Payment from '../models/Payment.js';
import mongoose from 'mongoose';
import { validationResult } from 'express-validator';
import { createNotification } from '../services/notificationService.js';


// ✅ Get Store Dashboard Stats (Owner Only) - OPTIMIZED
export const getStoreStats = async (req, res) => {
    const storeId = req.storeId;

    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

        // Define all promises for parallel execution
        const dashboardSettingsPromise = GlobalSettings.findOne().lean();
        const storePromise = Store.findById(storeId).lean();
        const pendingPaymentPromise = Payment.findOne({ storeId, status: 'pending' }).lean();

        // 1. Daily Stats (Today)
        const dailyStatsPromise = Sale.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId), createdAt: { $gte: today }, paymentStatus: { $ne: 'Cancelled' } } },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$total' },
                    count: { $sum: 1 },
                    tax: { $sum: '$taxAmount' },
                    cogs: {
                        $sum: {
                            $reduce: {
                                input: '$items',
                                initialValue: 0,
                                in: { $add: ['$$value', { $multiply: [{ $ifNull: ['$$this.purchasePrice', 0] }, '$$this.quantity'] }] }
                            }
                        }
                    }
                }
            }
        ]);

        // 2. Monthly Stats
        const monthlyStatsPromise = Sale.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId), createdAt: { $gte: startOfMonth }, paymentStatus: { $ne: 'Cancelled' } } },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$total' },
                    tax: { $sum: '$taxAmount' },
                    cogs: {
                        $sum: {
                            $reduce: {
                                input: '$items',
                                initialValue: 0,
                                in: { $add: ['$$value', { $multiply: [{ $ifNull: ['$$this.purchasePrice', 0] }, '$$this.quantity'] }] }
                            }
                        }
                    }
                }
            }
        ]);

        // 3. Expenses
        const todayExpPromise = Expense.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId), date: { $gte: today } } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        const monthlyExpPromise = Expense.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId), date: { $gte: startOfMonth } } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        // 4. Inventory Metrics
        const lowStockCountPromise = Medicine.countDocuments({
            storeId,
            deleted: { $ne: true },
            $expr: { $lt: ["$totalStock", "$minStock"] }
        });

        // Resolve all core data in parallel
        const [
            dashboardSettings,
            store,
            pendingPayment,
            dailyStats,
            monthlyStats,
            todayExp,
            monthlyExp,
            lowStockCount
        ] = await Promise.all([
            dashboardSettingsPromise,
            storePromise,
            pendingPaymentPromise,
            dailyStatsPromise,
            monthlyStatsPromise,
            todayExpPromise,
            monthlyExpPromise,
            lowStockCountPromise
        ]);

        if (!store) return res.status(404).json({ msg: 'Store not found' });

        // Calculate Expiry separately (it needs store settings)
        const expiryDays = store.inventorySettings?.expiryAlertDays || store.alertDays || 30;
        const alertThreshold = new Date(today.getTime() + expiryDays * 24 * 60 * 60 * 1000);

        const expiringCountPromise = Medicine.countDocuments({
            storeId,
            deleted: { $ne: true },
            'batches.expiry': { $gte: today, $lte: alertThreshold }
        });

        const announcementsPromise = GlobalAnnouncement.find({
            isActive: true,
            $or: [
                { targetAudience: 'all' },
                { targetAudience: store.subscriptionStatus === 'active' ? 'active_stores' : 'expired_stores' }
            ]
        }).sort({ createdAt: -1 }).limit(3).lean();

        const [expiringCount, announcements] = await Promise.all([expiringCountPromise, announcementsPromise]);

        // Calculations
        const todayRevenue = dailyStats[0]?.total || 0;
        const todayCount = dailyStats[0]?.count || 0;
        const todayExpenses = todayExp[0]?.total || 0;

        const monthlyRevenue = monthlyStats[0]?.total || 0;
        const monthlyCOGS = monthlyStats[0]?.cogs || 0;
        const monthlyTax = monthlyStats[0]?.tax || 0;
        const monthlyExpenses = monthlyExp[0]?.total || 0;

        const grossProfit = monthlyRevenue - monthlyCOGS;
        const netProfit = (monthlyRevenue - monthlyTax) - monthlyCOGS - monthlyExpenses;

        // Subscription Alerts logic
        let subscriptionAlert = null;
        if (store.subscriptionExpiryDate) {
            const expiryDate = new Date(store.subscriptionExpiryDate);
            const daysToExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

            if (pendingPayment) {
                subscriptionAlert = {
                    type: 'info',
                    status: 'pending_verification',
                    message: store.language === 'ur'
                        ? 'آپ کی ادائیگی کی تصدیق ہو رہی ہے۔ جلد ہی پلان فعال ہو جائے گا۔'
                        : 'Your payment is being verified. Your plan will be updated shortly.',
                    link: '/dashboard/subscription'
                };
            } else if (store.subscriptionStatus === 'grace_period' && store.gracePeriodEndDate) {
                const graceEnd = new Date(store.gracePeriodEndDate);
                const daysInGrace = Math.ceil((graceEnd - today) / (1000 * 60 * 60 * 24));

                if (daysInGrace > 0) {
                    subscriptionAlert = {
                        type: 'warning',
                        status: 'grace_period',
                        message: store.language === 'ur'
                            ? `آپ کی سبسکرپشن ختم ہو چکی ہے، لیکن آپ ${daysInGrace} دن کی گریس پیریڈ میں ہیں۔`
                            : `Your subscription has expired, but you are in a ${daysInGrace}-day grace period.`,
                        daysLeft: daysInGrace,
                        link: '/dashboard/subscription'
                    };
                } else {
                    subscriptionAlert = {
                        type: 'danger',
                        status: 'expired',
                        message: store.language === 'ur' ? 'آپ کی گریس پیریڈ ختم ہو گئی ہے!' : 'Your grace period has expired!',
                        daysLeft: 0,
                        link: '/dashboard/subscription'
                    };
                }
            } else if (daysToExpiry <= 7 && daysToExpiry >= 0) {
                subscriptionAlert = {
                    type: 'warning',
                    status: 'expiring_soon',
                    message: store.language === 'ur'
                        ? `آپ کی سبسکرپشن ${daysToExpiry} دن میں ختم ہو جائے گی۔`
                        : `Your subscription expires in ${daysToExpiry} days.`,
                    daysLeft: daysToExpiry,
                    link: '/dashboard/subscription'
                };
            }
        }

        // Insights
        const insights = [];
        if (lowStockCount > 5) {
            insights.push({
                type: 'inventory',
                title: 'Stock Optimization',
                message: `${lowStockCount} items are below critical buffer.`,
                priority: 'high'
            });
        }
        if (monthlyExpenses > (monthlyRevenue * 0.3)) {
            insights.push({
                type: 'finance',
                title: 'High Burn Rate',
                message: `Expenses exceed 30% of revenue. Audit utility costs.`,
                priority: 'high'
            });
        }

        res.json({
            todaySales: todayRevenue,
            todayExpenses,
            todayCount,
            monthlySales: monthlyRevenue,
            monthlyExpenses,
            grossProfit,
            netProfit: parseFloat(netProfit.toFixed(2)),
            lowStockCount,
            expiringCount,
            alertDays: store.alertDays,
            subscriptionAlert,
            insights,
            broadcasts: announcements,
            systemAlert: dashboardSettings?.systemAlert,
            advancedSettings: store.advancedSettings,
            branding: store.brandingColors,
            backupSettings: store.backupSettings,
            layout: store.layout,
            currency: store.currency || 'PKR'
        });
    } catch (err) {
        console.error('Store Stats Error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Update Store Settings (Owner Only)
export const updateStoreSettings = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const {

        name, address, phone, alertDays, language, defaultReportRange,
        layout, // ✅ Layout Preference
        logoUrl, ntn, whatsapp, currency,
        receiptSettings, inventorySettings, financialSettings,
        notificationSettings, advancedSettings, brandingColors,
        backupSettings
    } = req.body;
    const storeId = req.storeId;

    try {
        const store = await Store.findById(storeId);
        if (!store) return res.status(404).json({ msg: 'Store not found' });

        if (name) store.name = name;
        if (address) store.address = address;
        if (phone) store.phone = phone;
        if (alertDays !== undefined) store.alertDays = alertDays;
        if (language) store.language = language;
        if (layout) store.layout = layout; // ✅ Update Layout
        if (defaultReportRange) store.defaultReportRange = defaultReportRange;
        if (logoUrl !== undefined) store.logoUrl = logoUrl;
        if (ntn !== undefined) store.ntn = ntn;
        if (whatsapp !== undefined) store.whatsapp = whatsapp;
        if (currency) store.currency = currency;

        if (receiptSettings) {
            store.receiptSettings = { ...store.receiptSettings?.toObject(), ...receiptSettings };
        }
        if (inventorySettings) {
            store.inventorySettings = { ...store.inventorySettings?.toObject(), ...inventorySettings };
        }
        if (financialSettings) {
            store.financialSettings = { ...store.financialSettings?.toObject(), ...financialSettings };
        }
        if (notificationSettings) {
            store.notificationSettings = { ...store.notificationSettings?.toObject(), ...notificationSettings };
        }
        if (advancedSettings) {
            store.advancedSettings = { ...store.advancedSettings?.toObject(), ...advancedSettings };
        }
        if (brandingColors) {
            store.brandingColors = { ...store.brandingColors?.toObject(), ...brandingColors };
        }
        if (backupSettings) {
            store.backupSettings = { ...store.backupSettings?.toObject(), ...backupSettings };
        }

        await store.save();
        res.json({ msg: 'Store settings updated successfully', store });

    } catch (err) {
        console.error('Update Store Settings Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Trigger Daily Summary (Manual/Auto)
export const triggerDailySummary = async (req, res) => {
    const storeId = req.storeId;
    try {
        const store = await Store.findById(storeId);
        if (!store?.notificationSettings?.dailySummary) {
            return res.status(400).json({ msg: 'Daily summary is disabled in settings' });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Fetch sales for today
        const sales = await Sale.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId), createdAt: { $gte: today }, paymentStatus: { $ne: 'Cancelled' } } },
            { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } }
        ]);

        const totalRevenue = sales[0]?.total || 0;
        const totalSales = sales[0]?.count || 0;

        // Fetch expenses for today
        const expenses = await Expense.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId), date: { $gte: today } } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        const totalExpenses = expenses[0]?.total || 0;

        const summaryData = {
            date: today.toLocaleDateString(),
            totalRevenue,
            totalSales,
            totalExpenses,
            netPerformance: totalRevenue - totalExpenses
        };

        // Create notification (which will send email if settings.emailAlerts is true)
        await createNotification({
            storeId,
            recipientId: store.ownerId,
            type: 'system',
            title: 'Daily Business Summary',
            message: `Summary for ${summaryData.date}: Revenue PKR ${totalRevenue.toLocaleString()}, Sales: ${totalSales}, Expenses: PKR ${totalExpenses.toLocaleString()}. Net: PKR ${summaryData.netPerformance.toLocaleString()}`,
            severity: 'info',
            forceEmail: true // Force email for summary even if global email alerts are off (since it's a specific summary request)
        });

        res.json({ msg: 'Daily summary sent successfully', summary: summaryData });
    } catch (err) {
        console.error('Daily Summary Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get My Store Details
export const getMyStore = async (req, res) => {
    try {
        const store = await Store.findById(req.storeId).lean();
        const storeSettings = await GlobalSettings.findOne().lean();

        res.json({
            ...store,
            systemAlert: storeSettings?.systemAlert,
            marketplaceEnabled: storeSettings?.marketplaceEnabled ?? true
        });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Create Custom Feature Request
export const createCustomRequest = async (req, res) => {
    try {
        const { title, description, priority } = req.body;
        const newRequest = new CustomFeatureRequest({
            storeId: req.storeId,
            title,
            description,
            priority
        });
        await newRequest.save();

        // Notify Super Admins
        const admins = await User.find({ role: 'superAdmin' });
        for (const admin of admins) {
            await Notification.create({
                recipientId: admin._id,
                role: 'superAdmin',
                type: 'system',
                title: 'New Feature Request',
                message: `Store "${newRequest.storeId}" has requested: ${title}`,
                actionUrl: '/admin/custom-features',
                severity: priority === 'high' || priority === 'urgent' ? 'warning' : 'info'
            });
        }

        res.status(201).json(newRequest);
    } catch (err) {
        console.error('Create custom request error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get My Custom Requests
export const getMyCustomRequests = async (req, res) => {
    try {
        const requests = await CustomFeatureRequest.find({ storeId: req.storeId }).sort({ createdAt: -1 });
        res.json(requests);
    } catch (err) {
        console.error('Get my custom requests error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get Available Marketplace Add-ons
export const getAvailableAddons = async (req, res) => {
    try {
        const addonSettings = await GlobalSettings.findOne().lean();
        if (addonSettings && addonSettings.marketplaceEnabled === false) {
            return res.json([]); // Return empty list if disabled
        }

        const addons = await MarketplaceAddon.find({ isActive: true }).sort({ createdAt: 1 });
        res.json(addons);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};
