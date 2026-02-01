import Medicine from '../models/Medicine.js';
import Sale from '../models/Sale.js';
import mongoose from 'mongoose';
import moment from 'moment';

/**
 * @desc    Get Detailed Inventory Valuation using WAC
 * @route   GET /api/inventory-report/valuation
 */
export const getInventoryValuation = async (req, res) => {
    const { storeId } = req.user;

    try {
        const medicines = await Medicine.find({ storeId, deleted: { $ne: true } })
            .select('name averagePurchasePrice totalStock category batches');

        let totalValue = 0;
        const categoryBreakdown = {};

        medicines.forEach(med => {
            // WAC logic: Use averagePurchasePrice if > 0, else fallback to average of active batches
            let wac = med.averagePurchasePrice || 0;
            if (wac <= 0 && med.batches?.length > 0) {
                const totalCost = med.batches.reduce((sum, b) => sum + (b.purchasePrice * b.quantity), 0);
                const totalQty = med.batches.reduce((sum, b) => sum + b.quantity, 0);
                wac = totalQty > 0 ? totalCost / totalQty : 0;
            }

            const medValue = wac * (med.totalStock || 0);
            totalValue += medValue;

            if (!categoryBreakdown[med.category]) {
                categoryBreakdown[med.category] = 0;
            }
            categoryBreakdown[med.category] += medValue;
        });

        res.json({
            summary: {
                totalAssetValue: totalValue,
                totalItems: medicines.length,
                lastUpdated: new Date()
            },
            categoryBreakdown
        });
    } catch (err) {
        console.error('Valuation Error:', err);
        res.status(500).json({ msg: 'Server error calculating valuation' });
    }
};

/**
 * @desc    Get Expiry Heat Map (Distribution of stock by months)
 * @route   GET /api/inventory-report/expiry-heatmap
 */
export const getExpiryHeatMap = async (req, res) => {
    const { storeId } = req.user;
    const today = moment().startOf('day');

    try {
        const medicines = await Medicine.find({
            storeId,
            deleted: { $ne: true },
            'batches.quantity': { $gt: 0 }
        }).select('name batches');

        const buckets = {
            expired: { id: 'expired', label: 'Expired', count: 0, value: 0, items: [] },
            critical: { id: 'critical', label: '0-30 Days', count: 0, value: 0, items: [] },
            warning: { id: 'warning', label: '31-90 Days', count: 0, value: 0, items: [] },
            near: { id: 'near', label: '91-180 Days', count: 0, value: 0, items: [] },
            safe: { id: 'safe', label: '180+ Days', count: 0, value: 0, items: [] }
        };

        medicines.forEach(med => {
            med.batches.forEach(batch => {
                if (batch.quantity <= 0) return;

                const expiry = moment(batch.expiry);
                const diffDays = expiry.diff(today, 'days');
                const value = (batch.purchasePrice || 0) * batch.quantity;

                let bucketKey = 'safe';
                if (diffDays < 0) bucketKey = 'expired';
                else if (diffDays <= 30) bucketKey = 'critical';
                else if (diffDays <= 90) bucketKey = 'warning';
                else if (diffDays <= 180) bucketKey = 'near';

                buckets[bucketKey].count += batch.quantity;
                buckets[bucketKey].value += value;
                if (buckets[bucketKey].items.length < 50) {
                    buckets[bucketKey].items.push({
                        id: med._id,
                        name: med.name,
                        batchNumber: batch.batchNumber,
                        quantity: batch.quantity,
                        expiry: batch.expiry,
                        value
                    });
                }
            });
        });

        res.json(buckets);
    } catch (err) {
        console.error('Expiry Map Error:', err);
        res.status(500).json({ msg: 'Server error generating expiry map' });
    }
};

/**
 * @desc    Get Reorder Suggestions (PO Builder Data)
 * @route   GET /api/inventory-report/reorder-list
 */
export const getReorderSuggestions = async (req, res) => {
    const { storeId } = req.user;
    const daysLookback = parseInt(req.query.daysLookback) || 30;

    try {
        // 1. Get Sales Velocity for all items in period
        const startDate = moment().subtract(daysLookback, 'days').toDate();
        const salesData = await Sale.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId), createdAt: { $gte: startDate }, paymentStatus: { $ne: 'Cancelled' } } },
            { $unwind: '$items' },
            { $group: { _id: '$items.medicineId', totalSold: { $sum: '$items.quantity' } } }
        ]);

        const velocityMap = new Map(salesData.map(s => [s._id.toString(), s.totalSold]));

        // 2. Fetch all medicines
        const medicines = await Medicine.find({ storeId, deleted: { $ne: true } })
            .select('name totalStock minStock packing averagePurchasePrice');

        const reorderList = [];

        medicines.forEach(med => {
            const soldInPeriod = velocityMap.get(med._id.toString()) || 0;
            const avgDailySales = soldInPeriod / daysLookback;

            // Coverage calculation: How many days will current stock last?
            let daysCoverage = avgDailySales > 0 ? Math.floor(med.totalStock / avgDailySales) : 999;

            // Trigger reorder if:
            // 1. Stock is below manual minimum threshold
            // 2. OR Coverage is less than 7 days (and there is movement)
            if (med.totalStock <= med.minStock || (daysCoverage < 7 && avgDailySales > 0)) {

                // Suggested Order: Enough to cover next 30 days or double the minStock
                const suggestedQty = Math.max(
                    (med.minStock * 2) - med.totalStock,
                    Math.ceil(avgDailySales * 30) - med.totalStock
                );

                if (suggestedQty > 0) {
                    reorderList.push({
                        id: med._id,
                        name: med.name,
                        currentStock: med.totalStock,
                        minStock: med.minStock,
                        avgDailySales: avgDailySales.toFixed(2),
                        daysCoverage: daysCoverage === 999 ? '∞' : daysCoverage,
                        suggestedOrder: suggestedQty,
                        estimatedCost: suggestedQty * (med.averagePurchasePrice || 0)
                    });
                }
            }
        });

        // Sort by urgency: shortest coverage first, then highest cost
        reorderList.sort((a, b) => {
            if (a.daysCoverage === '∞') return 1;
            if (b.daysCoverage === '∞') return -1;
            return a.daysCoverage - b.daysCoverage || b.estimatedCost - a.estimatedCost;
        });

        res.json(reorderList);
    } catch (err) {
        console.error('Reorder List Error:', err);
        res.status(500).json({ msg: 'Server error generating reorder list' });
    }
};
