// controllers/storeController.js
import Store from '../models/Store.js';
import Sale from '../models/Sale.js';
import Medicine from '../models/Medicine.js';
import Expense from '../models/Expense.js'; // Import Expense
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
            { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } }
        ]);

        // 2. Monthly Sales
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const monthlySales = await Sale.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId), createdAt: { $gte: startOfMonth } } },
            { $group: { _id: null, total: { $sum: '$total' } } }
        ]);

        // Calculate COGS and Net Profit components
        const monthlySalesData = await Sale.find({
            storeId: new mongoose.Types.ObjectId(storeId),
            createdAt: { $gte: startOfMonth }
        });

        // Calculate COGS (Cost of Goods Sold)
        let totalCOGS = 0;
        monthlySalesData.forEach(sale => {
            sale.items.forEach(item => {
                // If purchasePrice was saved, use it. Otherwise approximate from current batch (risky but fallback)
                // For now, assume 0 if missing to avoid breaking calculation, or maybe 70% of sale? 
                // Let's rely on purchasePrice being there for new sales.
                totalCOGS += (item.purchasePrice || 0) * item.quantity;
            });
        });

        // Calculate Monthly Expenses
        const expenses = await Expense.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId), date: { $gte: startOfMonth } } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        const monthlyExpenses = expenses.length > 0 ? expenses[0].total : 0;

        const monthlyRevenue = monthlySales.length > 0 ? monthlySales[0].total : 0;
        const netProfit = monthlyRevenue - totalCOGS - monthlyExpenses;

        // 3. Low Stock Count
        const lowStockCount = await Medicine.countDocuments({ storeId, stock: { $lt: 5 } });

        // 4. Expiring Soon Count (within alertDays)
        const store = await Store.findById(storeId);
        const alertThreshold = new Date(today.getTime() + (store.alertDays || 30) * 24 * 60 * 60 * 1000);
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
                    link: '/subscription'
                };
            } else if (daysToExpiry < 0) {
                subscriptionAlert = {
                    type: 'danger',
                    message: 'Your subscription has expired!',
                    daysLeft: daysToExpiry,
                    link: '/subscription'
                };
            }
        }

        res.json({
            todaySales: dailySales.length > 0 ? dailySales[0].total : 0,
            todayCount: dailySales.length > 0 ? dailySales[0].count : 0,
            todaySales: dailySales.length > 0 ? dailySales[0].total : 0,
            todayCount: dailySales.length > 0 ? dailySales[0].count : 0,
            monthlySales: monthlyRevenue,
            monthlyExpenses,
            netProfit,
            lowStockCount,
            expiringCount,
            alertDays: store.alertDays,
            subscriptionAlert
        });
    } catch (err) {
        console.error('Store Stats Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Update Store Settings (Owner Only)
export const updateStoreSettings = async (req, res) => {
    const { name, address, phone, alertDays, language } = req.body;
    const storeId = req.storeId;

    try {
        const store = await Store.findById(storeId);
        if (!store) return res.status(404).json({ msg: 'Store not found' });

        if (name) store.name = name;
        if (address) store.address = address;
        if (phone) store.phone = phone;
        if (alertDays !== undefined) store.alertDays = alertDays;
        if (language) store.language = language;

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
