import Sale from '../models/Sale.js';
import Expense from '../models/Expense.js';
import Medicine from '../models/Medicine.js';
import mongoose from 'mongoose';
import moment from 'moment';

// ✅ Get Profit & Loss (The "Brain" Financial Core)
export const getProfitAndLoss = async (req, res) => {
    try {
        const { startDate, endDate, period = 'thisMonth' } = req.query;
        const storeId = req.user.storeId;

        let start, end;

        // Date Handling
        if (startDate && endDate) {
            start = new Date(startDate);
            end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
        } else {
            const now = new Date();
            if (period === 'today') {
                start = new Date(now.setHours(0, 0, 0, 0));
                end = new Date(now.setHours(23, 59, 59, 999));
            } else if (period === 'yesterday') {
                const yester = new Date(now);
                yester.setDate(yester.getDate() - 1);
                start = new Date(yester.setHours(0, 0, 0, 0));
                end = new Date(yester.setHours(23, 59, 59, 999));
            } else if (period === 'thisMonth') {
                start = new Date(now.getFullYear(), now.getMonth(), 1);
                end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
            } else if (period === 'lastMonth') {
                start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
            } else {
                // Default last 30 days
                start = new Date();
                start.setDate(start.getDate() - 30);
                end = new Date();
            }
        }

        // 1. Fetch Sales (Revenue & COGS)
        const sales = await Sale.find({
            storeId,
            createdAt: { $gte: start, $lte: end },
            paymentStatus: { $ne: 'Cancelled' } // Exclude cancelled sales
        }).select('total subtotal discountAmount discountPercentage items createdAt');

        let totalRevenue = 0;
        let totalCOGS = 0; // Cost of Goods Sold
        let totalDiscount = 0;
        let itemsSold = 0;

        sales.forEach(sale => {
            totalRevenue += sale.total; // Net Sales (after discount)
            totalDiscount += sale.discountAmount || 0;

            // Calculate COGS from items
            sale.items.forEach(item => {
                // purchasePrice is stored per item in Sale schema (Snapshot of cost at time of sale)
                // If purchasePrice is missing (legacy data), fall back to 0 or generic logic could be added here
                const itemCost = (item.purchasePrice || 0) * item.quantity;
                totalCOGS += itemCost;
                itemsSold += item.quantity;
            });
        });

        // 2. Fetch Expenses (Operating Costs)
        const expenses = await Expense.find({
            storeId,
            date: { $gte: start, $lte: end }
        });

        const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);

        // 3. Calculate Key Metrics
        const grossProfit = totalRevenue - totalCOGS; // Gross Margin
        const netProfit = grossProfit - totalExpenses; // Net "Take Home"
        const grossMarginPercent = totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(2) : 0;
        const netMarginPercent = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(2) : 0;

        // 4. Daily Breakdown for Charts
        const dailyData = {};

        // Initialize map with all days in range to show 0s
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            const dateStr = d.toISOString().split('T')[0];
            dailyData[dateStr] = { date: dateStr, revenue: 0, cogs: 0, profit: 0, expense: 0 };
        }

        sales.forEach(sale => {
            const dateStr = new Date(sale.createdAt).toISOString().split('T')[0];
            if (dailyData[dateStr]) {
                dailyData[dateStr].revenue += sale.total;
                let saleCOGS = 0;
                sale.items.forEach(i => saleCOGS += (i.purchasePrice || 0) * i.quantity);
                dailyData[dateStr].cogs += saleCOGS;
                dailyData[dateStr].profit += (sale.total - saleCOGS); // Gross Profit Daily
            }
        });

        expenses.forEach(exp => {
            const dateStr = new Date(exp.date).toISOString().split('T')[0];
            if (dailyData[dateStr]) {
                dailyData[dateStr].expense += exp.amount;
                // Net Profit per day = Gross Profit - Expense
                // Note: The 'profit' field above is Gross. We can adjust or send both.
                // Let's send Gross and Net.
            }
        });

        const chartData = Object.values(dailyData).map(d => ({
            ...d,
            netProfit: d.profit - d.expense
        })).sort((a, b) => new Date(a.date) - new Date(b.date));

        res.json({
            range: { start, end },
            summary: {
                totalRevenue,
                totalCOGS,
                totalDiscount,
                grossProfit,
                totalExpenses,
                netProfit,
                grossMarginPercent,
                netMarginPercent,
                itemsSold
            },
            chartData
        });

    } catch (err) {
        console.error('Profit Report Error:', err);
        res.status(500).json({ msg: 'Server error calculating profitability' });
    }
};

// ✅ Sales Velocity & Inventory Health (The "Heartbeat")
export const getSalesVelocity = async (req, res) => {
    try {
        const storeId = req.user.storeId;
        const days = parseInt(req.query.days) || 30; // Analyse last 30 days by default

        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);

        // 1. Aggregation Pipeline to get Sales Volume per Medicine
        const salesStats = await Sale.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    createdAt: { $gte: startDate },
                    paymentStatus: { $ne: 'Cancelled' }
                }
            },
            { $unwind: '$items' },
            {
                $group: {
                    _id: '$items.medicineId',
                    totalQtySold: { $sum: '$items.quantity' },
                    totalRevenue: { $sum: '$items.total' },
                    lastSaleDate: { $max: '$createdAt' }
                }
            }
        ]);

        // Map for quick lookup
        const statsMap = new Map();
        salesStats.forEach(s => {
            if (s._id) statsMap.set(s._id.toString(), s);
        });

        // 2. Fetch All Active Medicines (Not Deleted)
        const medicines = await Medicine.find({
            storeId,
            deleted: { $ne: true }
        }).select('name totalStock minStock purchasePrice salePrice batches');

        const report = {
            fastMovers: [],
            slowMovers: [],
            deadStock: [],
            totalInventoryValue: 0,
            potentialProfit: 0
        };

        const today = new Date();
        // Threshold for Dead Stock: No sales in selected period (or even longer, e.g. 90 days, but using 'days' param for consistency)
        // A better Dead Stock definition might be: Has Stock > 0 BUT No Sales in 90 days.
        const deadStockThresholdDate = new Date();
        deadStockThresholdDate.setDate(deadStockThresholdDate.getDate() - 90);

        medicines.forEach(med => {
            const stat = statsMap.get(med._id.toString());
            const qtySold = stat ? stat.totalQtySold : 0;
            const revenue = stat ? stat.totalRevenue : 0;

            // Asset Valuation (WAC)
            let wac = med.averagePurchasePrice || 0;
            if (wac <= 0 && med.batches?.length > 0) {
                const totalCost = med.batches.reduce((sum, b) => sum + (b.purchasePrice * b.quantity), 0);
                const totalQty = med.batches.reduce((sum, b) => sum + b.quantity, 0);
                wac = totalQty > 0 ? totalCost / totalQty : 0;
            }

            // Total Stock Value
            const stockValue = med.totalStock * wac;
            const estimatedSalesValue = med.totalStock * (med.currentSalePrice || med.salePrice || 0);

            report.totalInventoryValue += stockValue;
            report.potentialProfit += (estimatedSalesValue - stockValue);

            const itemData = {
                id: med._id,
                name: med.name,
                stock: med.totalStock,
                sold: qtySold,
                revenue,
                stockValue,
                lastSale: stat ? stat.lastSaleDate : null
            };

            // Categorization
            if (qtySold === 0) {
                if (med.totalStock > 0) {
                    report.deadStock.push(itemData);
                }
            } else {
                report.slowMovers.push(itemData); // Temporary, will re-sort
            }
        });

        // Refine classification
        if (report.slowMovers.length > 0) {
            report.slowMovers.sort((a, b) => b.sold - a.sold);
            const fastMoverCount = Math.ceil(report.slowMovers.length * 0.2);
            report.fastMovers = report.slowMovers.slice(0, fastMoverCount);
            report.slowMovers = report.slowMovers.slice(fastMoverCount);
        }

        report.deadStock.sort((a, b) => b.stockValue - a.stockValue);

        res.json({
            period: `${days} Days`,
            inventoryValue: report.totalInventoryValue,
            potentialProfit: report.potentialProfit,
            counts: {
                totalMedicines: medicines.length,
                fastMovers: report.fastMovers.length,
                slowMovers: report.slowMovers.length,
                deadStock: report.deadStock.length
            },
            fastMovers: report.fastMovers.slice(0, 50),
            deadStock: report.deadStock.slice(0, 50)
        });

    } catch (err) {
        console.error('Inventory Velocity Error:', err);
        res.status(500).json({ msg: 'Server error analyzing inventory' });
    }
};

/**
 * @desc    Get Growth Trends (Multi-month revenue & profit)
 * @route   GET /api/analytics/growth-trends
 */
export const getGrowthTrends = async (req, res) => {
    try {
        const storeId = req.user.storeId;
        const months = 6;
        const startDate = moment().subtract(months, 'months').startOf('month').toDate();

        const trends = await Sale.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    createdAt: { $gte: startDate },
                    paymentStatus: { $ne: 'Cancelled' }
                }
            },
            {
                $group: {
                    _id: {
                        month: { $month: '$createdAt' },
                        year: { $year: '$createdAt' }
                    },
                    revenue: { $sum: '$total' },
                    transactions: { $sum: 1 },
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
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]);

        const formattedTrends = trends.map(t => ({
            month: moment().month(t._id.month - 1).format('MMM'),
            year: t._id.year,
            revenue: t.revenue,
            profit: t.revenue - t.cogs,
            transactions: t.transactions
        }));

        res.json(formattedTrends);
    } catch (err) {
        console.error('Growth Trends Error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

/**
 * @desc    Get Advanced Business Vitality (Turnover, etc.)
 * @route   GET /api/analytics/vitality
 */
export const getBusinessVitality = async (req, res) => {
    try {
        const storeId = req.user.storeId;
        const last30Days = moment().subtract(30, 'days').toDate();

        // 1. Calculate COGS for last 30 days
        const sales = await Sale.find({
            storeId,
            createdAt: { $gte: last30Days },
            paymentStatus: { $ne: 'Cancelled' }
        });

        let totalCOGS = 0;
        sales.forEach(s => {
            s.items.forEach(i => totalCOGS += (i.purchasePrice || 0) * i.quantity);
        });

        // 2. Current Inventory Value
        const medicines = await Medicine.find({ storeId, deleted: { $ne: true } });
        let currentInventoryValue = 0;
        medicines.forEach(m => {
            const lastBatchPrice = m.batches.length > 0 ? m.batches[m.batches.length - 1].purchasePrice : 0;
            currentInventoryValue += m.totalStock * lastBatchPrice;
        });

        // 3. Inventory Turnover Ratio (Monthly)
        // Ratio = COGS / Avg Inventory. We'll use Current as proxy for Avg.
        const turnoverRatio = currentInventoryValue > 0 ? (totalCOGS / currentInventoryValue).toFixed(2) : 0;

        res.json({
            turnoverRatio,
            inventoryValue: currentInventoryValue,
            cogs30Days: totalCOGS,
            message: turnoverRatio > 1 ? "Healthy inventory flow." : "Potential overstock or slow movement."
        });
    } catch (err) {
        console.error('Vitality Error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};
