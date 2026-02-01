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
import mongoose from 'mongoose';
import { createNotification } from '../services/notificationService.js';

// ✅ Get Store Dashboard Stats (Owner Only)
export const getStoreStats = async (req, res) => {
    const storeId = req.storeId;

    try {
        const dashboardSettings = await GlobalSettings.findOne();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // 1. Daily Stats (Today)
        const dailyStats = await Sale.aggregate([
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

        const todayRevenue = dailyStats[0]?.total || 0;
        const todayCount = dailyStats[0]?.count || 0;
        const todayTax = dailyStats[0]?.tax || 0;
        const todayCOGS = dailyStats[0]?.cogs || 0;

        // Today's Expenses
        const todayExp = await Expense.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    date: { $gte: today }
                }
            },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        const todayExpenses = todayExp[0]?.total || 0;

        // 2. Monthly Stats
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const monthlyStats = await Sale.aggregate([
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

        const monthlyRevenue = monthlyStats[0]?.total || 0;
        const monthlyTax = monthlyStats[0]?.tax || 0;
        const monthlyCOGS = monthlyStats[0]?.cogs || 0;

        // Monthly Expenses
        const monthlyExp = await Expense.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    date: { $gte: startOfMonth }
                }
            },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        const monthlyExpenses = monthlyExp[0]?.total || 0;

        // Final Calculations (Consistent with Reports Engine)
        const netSales = monthlyRevenue; // total is already net of discounts in Sale schema
        const grossProfit = netSales - monthlyCOGS;
        const netProfit = (netSales - monthlyTax) - monthlyCOGS - monthlyExpenses;

        // 3. Inventory Stats
        const lowStockCount = await Medicine.countDocuments({
            storeId,
            deleted: { $ne: true },
            $expr: { $lt: ["$totalStock", "$minStock"] }
        });

        const store = await Store.findById(storeId);
        const expiryDays = store.inventorySettings?.expiryAlertDays || store.alertDays || 30;
        const alertThreshold = new Date(today.getTime() + expiryDays * 24 * 60 * 60 * 1000);
        const expiringCount = await Medicine.countDocuments({
            storeId,
            deleted: { $ne: true },
            'batches.expiry': { $gte: today, $lte: alertThreshold }
        });

        // 4. Subscription & System Alerts
        let subscriptionAlert = null;
        if (store.subscriptionExpiryDate) {
            const expiryDate = new Date(store.subscriptionExpiryDate);
            const daysToExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

            if (daysToExpiry <= 7 && daysToExpiry >= 0) {
                subscriptionAlert = {
                    type: 'warning',
                    message: `Your subscription expires in ${daysToExpiry} day${daysToExpiry !== 1 ? 's' : ''}. Renew now to avoid interruption.`,
                    daysLeft: daysToExpiry,
                    link: '/dashboard/subscription'
                };
            } else if (daysToExpiry < 0) {
                subscriptionAlert = {
                    type: 'danger',
                    message: 'Your subscription has expired!',
                    daysLeft: daysToExpiry,
                    link: '/dashboard/subscription'
                };
            }
        }

        // 5. Dynamic Smart Insights Engine (The "Pro" Logic)
        const insights = [];

        // Asset Health Insight
        if (lowStockCount > 5) {
            insights.push({
                type: 'inventory',
                title: 'Stock Optimization',
                message: `${lowStockCount} items are below critical buffer. Consider reordering to prevent stockouts.`,
                priority: 'high'
            });
        }

        // Revenue Insight
        const revenueTarget = 50000; // Generic baseline or could be dynamic
        if (monthlyRevenue > revenueTarget) {
            insights.push({
                type: 'growth',
                title: 'Strong Performance',
                message: `Monthly revenue is ${((monthlyRevenue / revenueTarget) * 100 - 100).toFixed(0)}% above baseline. Keep momentum!`,
                priority: 'medium'
            });
        }

        // Expense Warning
        if (monthlyExpenses > (monthlyRevenue * 0.3)) {
            insights.push({
                type: 'finance',
                title: 'High Burn Rate',
                message: `Expenses exceed 30% of revenue. Audit utility and staff costs to preserve net margin.`,
                priority: 'high'
            });
        }

        // 5. Global Announcements
        const announcements = await GlobalAnnouncement.find({
            isActive: true,
            $or: [
                { targetAudience: 'all' },
                { targetAudience: store.subscriptionStatus === 'active' ? 'active_stores' : 'expired_stores' }
            ]
        }).sort({ createdAt: -1 }).limit(3);

        res.json({
            todaySales: todayRevenue,
            todayExpenses,
            todayCount: todayCount,
            monthlySales: monthlyRevenue,
            monthlyExpenses,
            grossProfit,
            netProfit: parseFloat(netProfit.toFixed(2)),
            lowStockCount,
            expiringCount,
            alertDays: store.alertDays,
            subscriptionAlert,
            insights, // Dynamically generated
            broadcasts: announcements,
            systemAlert: dashboardSettings?.systemAlert,
            advancedSettings: store.advancedSettings,
            branding: store.brandingColors,
            name: store.name
        });
    } catch (err) {
        console.error('Store Stats Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Update Store Settings (Owner Only)
export const updateStoreSettings = async (req, res) => {
    const {
        name, address, phone, alertDays, language, defaultReportRange,
        layout, // ✅ Layout Preference
        logoUrl, ntn, whatsapp, currency,
        receiptSettings, inventorySettings, financialSettings,
        notificationSettings, advancedSettings, brandingColors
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
