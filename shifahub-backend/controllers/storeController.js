// controllers/storeController.js
import Store from '../models/Store.js';
import Sale from '../models/Sale.js';
import Medicine from '../models/Medicine.js';
import Expense from '../models/Expense.js'; // Import Expense
import GlobalAnnouncement from '../models/GlobalAnnouncement.js';
import mongoose from 'mongoose';

// ✅ Get Store Dashboard Stats (Owner Only)
export const getStoreStats = async (req, res) => {
    const storeId = req.storeId;

    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // 1. Total Sales Today
        const dailySales = await Sale.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId), createdAt: { $gte: today } } },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$total' },
                    count: { $sum: 1 },
                    tax: { $sum: '$taxAmount' }
                }
            }
        ]);

        const todayRevenue = dailySales.length > 0 ? dailySales[0].total : 0;
        const todayTax = dailySales.length > 0 ? dailySales[0].tax : 0;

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
        const todayExpenses = todayExp.length > 0 ? todayExp[0].total : 0;

        // 2. Monthly Sales & Revenue
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const monthlySales = await Sale.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId), createdAt: { $gte: startOfMonth } } },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$total' },
                    totalTax: { $sum: '$taxAmount' }
                }
            }
        ]);

        const monthlyRevenue = monthlySales.length > 0 ? monthlySales[0].total : 0;
        const monthlyTax = monthlySales.length > 0 ? monthlySales[0].totalTax : 0;

        // Calculate COGS and Net Profit components
        const monthlySalesData = await Sale.find({
            storeId: new mongoose.Types.ObjectId(storeId),
            createdAt: { $gte: startOfMonth }
        });

        // Calculate COGS (Cost of Goods Sold)
        let totalCOGS = 0;
        monthlySalesData.forEach(sale => {
            sale.items.forEach(item => {
                totalCOGS += (item.purchasePrice || 0) * item.quantity;
            });
        });

        // Calculate Monthly Expenses
        const expenses = await Expense.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    date: { $gte: startOfMonth }
                }
            },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        const monthlyExpenses = expenses.length > 0 ? expenses[0].total : 0;

        // Gross Profit = Total Revenue - COGS
        const grossProfit = monthlyRevenue - totalCOGS;
        // Net Profit = (Total Revenue - Tax Collected) - COGS - Monthly Expenses
        const netProfit = (monthlyRevenue - monthlyTax) - totalCOGS - monthlyExpenses;

        // 3. Low Stock Count
        const lowStockCount = await Medicine.countDocuments({
            storeId,
            deleted: { $ne: true },
            $expr: { $lt: ["$totalStock", "$minStock"] }
        });

        // 4. Expiring Soon Count (within alertDays)
        const store = await Store.findById(storeId);
        // 4. Inventory Alerts (Low Stock & Expiry)
        const expiryDays = store.inventorySettings?.expiryAlertDays || store.alertDays || 30;
        const alertThreshold = new Date(today.getTime() + expiryDays * 24 * 60 * 60 * 1000);
        const expiringCount = await Medicine.countDocuments({
            storeId,
            deleted: { $ne: true },
            'batches.expiry': { $gte: today, $lte: alertThreshold }
        });

        // 5. Subscription Expiry Warning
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

        // 6. Global Announcements (Broadcasts)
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
            todayCount: dailySales.length > 0 ? dailySales[0].count : 0,
            monthlySales: monthlyRevenue,
            monthlyExpenses,
            grossProfit,
            netProfit: parseFloat(netProfit.toFixed(2)),
            lowStockCount,
            expiringCount,
            alertDays: store.alertDays,
            subscriptionAlert,
            broadcasts: announcements, // Add announcements here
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

// ✅ Get My Store Details
export const getMyStore = async (req, res) => {
    try {
        const store = await Store.findById(req.storeId);
        res.json(store);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};
