// controllers/reportController.js
import Medicine from '../models/Medicine.js';
import Sale from '../models/Sale.js';
import Expense from '../models/Expense.js';
import mongoose from 'mongoose';

// ✅ Get Inventory/Purchase Report
export const getInventoryReport = async (req, res) => {
    const { startDate, endDate, groupBy, filter } = req.body;
    const storeId = req.storeId;

    try {
        // If no startDate provided, we'll show all (be lenient)
        const start = startDate ? new Date(startDate) : new Date(0);
        const end = endDate ? new Date(endDate) : new Date();
        end.setHours(23, 59, 59, 999);

        const pipeline = [
            { $match: { storeId: new mongoose.Types.ObjectId(storeId) } },
            { $unwind: '$batches' },
            {
                $match: {
                    // If startDate is 1970 (new Date(0)), we basically show all batches
                    'batches.createdAt': { $gte: start, $lte: end },
                    ...(filter?.company && { 'batches.supplierName': { $regex: filter.company, $options: 'i' } }),
                    ...(filter?.salesman && { 'batches.salesman': { $regex: filter.salesman, $options: 'i' } })
                }
            },
            {
                $project: {
                    medicineName: '$name',
                    genericName: '$genericName',
                    manufacturer: '$manufacturer',
                    batch: '$batches',
                }
            }
        ];

        // Grouping
        let groupStage = {};

        switch (groupBy) {
            case 'medicine':
                groupStage = {
                    _id: '$medicineName',
                    genericName: { $first: '$genericName' },
                    manufacturer: { $first: '$manufacturer' },
                    items: {
                        $push: {
                            batchNumber: '$batch.batchNumber',
                            expiry: '$batch.expiry',
                            quantity: '$batch.quantity',
                            purchasePrice: '$batch.purchasePrice'
                        }
                    },
                    totalQuantity: { $sum: '$batch.quantity' },
                    totalCost: { $sum: { $multiply: ['$batch.quantity', '$batch.purchasePrice'] } }
                };
                break;
            case 'company':
                groupStage = {
                    _id: '$batch.supplierName',
                    items: {
                        $push: {
                            medicine: '$medicineName',
                            genericName: '$genericName',
                            batch: {
                                batchNumber: '$batch.batchNumber',
                                expiry: '$batch.expiry',
                                quantity: '$batch.quantity',
                                purchasePrice: '$batch.purchasePrice'
                            }
                        }
                    },
                    totalQuantity: { $sum: '$batch.quantity' },
                    totalCost: { $sum: { $multiply: ['$batch.quantity', '$batch.purchasePrice'] } }
                };
                break;
            case 'salesman':
                groupStage = {
                    _id: '$batch.salesman',
                    items: {
                        $push: {
                            medicine: '$medicineName',
                            genericName: '$genericName',
                            batch: {
                                batchNumber: '$batch.batchNumber',
                                expiry: '$batch.expiry',
                                quantity: '$batch.quantity',
                                purchasePrice: '$batch.purchasePrice'
                            }
                        }
                    },
                    totalQuantity: { $sum: '$batch.quantity' },
                    totalCost: { $sum: { $multiply: ['$batch.quantity', '$batch.purchasePrice'] } }
                };
                break;
            default:
                groupStage = {
                    _id: null,
                    items: { $push: { medicine: '$medicineName', batch: '$batch' } },
                    totalQuantity: { $sum: '$batch.quantity' },
                    totalCost: { $sum: { $multiply: ['$batch.quantity', '$batch.purchasePrice'] } }
                };
        }

        pipeline.push({ $group: groupStage });
        pipeline.push({ $sort: { _id: 1 } });

        const report = await Medicine.aggregate(pipeline);

        res.json({ report, meta: { startDate, endDate, groupBy } });
    } catch (err) {
        console.error('Report Error:', err);
        res.status(500).json({ msg: 'Server error generating report' });
    }
};

// ✅ Get Daily Sales Report
export const getDailySalesReport = async (req, res) => {
    const { date, startDate, endDate } = req.query;
    const storeId = req.storeId;

    try {
        let start, end;
        if (startDate && endDate) {
            start = new Date(startDate);
            end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
        } else {
            const queryDate = date ? new Date(date) : new Date();
            start = new Date(queryDate.setHours(0, 0, 0, 0));
            end = new Date(queryDate.setHours(23, 59, 59, 999));
        }

        const sales = await Sale.find({
            storeId: new mongoose.Types.ObjectId(storeId),
            createdAt: { $gte: start, $lte: end },
            paymentStatus: { $ne: 'Cancelled' }
        }).sort({ createdAt: -1 });

        const totalSales = sales.reduce((sum, sale) => sum + (sale.total || 0), 0);
        const totalDiscount = sales.reduce((sum, sale) => sum + (sale.discountAmount || 0), 0);
        const totalTax = sales.reduce((sum, sale) => sum + (sale.taxAmount || 0), 0);
        const totalTransactions = sales.length;

        // Fetch Expenses for the period
        const expenses = await Expense.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    date: { $gte: start, $lte: end }
                }
            },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        const totalExpenses = expenses[0]?.total || 0;

        // Calculate total profit
        const totalCOGS = sales.reduce((sum, sale) => {
            return sum + sale.items.reduce((itemSum, item) => itemSum + ((item.purchasePrice || 0) * item.quantity), 0);
        }, 0);

        const grossProfit = totalSales - totalCOGS;
        const netProfit = (totalSales - totalTax) - totalCOGS - totalExpenses;

        res.json({
            period: { start, end },
            summary: {
                totalSales,
                totalTax,
                totalExpenses,
                totalCOGS,
                grossProfit: parseFloat(grossProfit.toFixed(2)),
                netProfit: parseFloat(netProfit.toFixed(2)),
                totalTransactions,
                totalDiscount
            },
            sales
        });
    } catch (err) {
        console.error('Daily Sales Report Error:', err);
        res.status(500).json({ msg: 'Server error fetching daily sales' });
    }
};



// ✅ Get Profit & Loss Report
export const getProfitLossReport = async (req, res) => {
    const { startDate, endDate } = req.query;
    const storeId = req.storeId;

    try {
        const start = startDate ? new Date(startDate) : new Date(new Date().setDate(new Date().getDate() - 30));
        const end = endDate ? new Date(endDate) : new Date();
        end.setHours(23, 59, 59, 999);

        // 1. Calculate Revenue (Total Sales)
        const sales = await Sale.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    createdAt: { $gte: start, $lte: end },
                    paymentStatus: { $ne: 'Cancelled' }
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$total' },
                    totalCOGS: { $sum: '$totalCOGS' }, // Assuming totalCOGS is stored in Sale
                    totalRefunds: { $sum: '$refundedAmount' },
                    totalDiscounts: { $sum: '$discountAmount' }
                }
            }
        ]);

        const { totalRevenue = 0, totalCOGS = 0, totalRefunds = 0, totalDiscounts = 0 } = sales[0] || {};

        // 2. Calculate Expenses
        const expenses = await Expense.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    date: { $gte: start, $lte: end }
                }
            },
            {
                $group: {
                    _id: null,
                    totalExpenses: { $sum: '$amount' }
                }
            }
        ]);

        const { totalExpenses = 0 } = expenses[0] || {};

        // 3. Net Profit Calculation
        const netSales = totalRevenue - totalRefunds;

        // If totalCOGS is not saved in Sale, we need to calculate it from items
        // Since we are inside aggregate, let's assume it might be missing and fallback
        let effectiveCOGS = totalCOGS;
        if (totalCOGS === 0 && totalRevenue > 0) {
            // Fallback calculation if totalCOGS was not pre-calculated on record
            const salesWithItems = await Sale.find({
                storeId,
                createdAt: { $gte: start, $lte: end },
                paymentStatus: { $ne: 'Cancelled' }
            });
            effectiveCOGS = salesWithItems.reduce((sum, sale) => {
                return sum + sale.items.reduce((itemSum, item) => itemSum + ((item.purchasePrice || 0) * item.quantity), 0);
            }, 0);
        }

        const grossProfit = netSales - effectiveCOGS;
        const netProfit = grossProfit - totalExpenses;
        const profitMargin = netSales > 0 ? (netProfit / netSales) * 100 : 0;

        res.json({
            period: { start, end },
            summary: {
                totalRevenue,
                totalCost: effectiveCOGS + totalExpenses,
                totalExpenses,
                totalCOGS: effectiveCOGS,
                totalRefunds,
                netSales,
                grossProfit,
                netProfit,
                profitMargin
            }
        });

    } catch (err) {
        console.error('Profit/Loss Report Error:', err);
        res.status(500).json({ msg: 'Server error fetching profit/loss report' });
    }
};

// ✅ Get Expiry Loss Report
export const getExpiryLossReport = async (req, res) => {
    const storeId = req.storeId;
    const { days = 30, startDate, endDate } = req.query;

    try {
        let limitDate;
        if (startDate && endDate) {
            // If range provided, we might want to see what expires in that range
            limitDate = new Date(endDate);
        } else {
            limitDate = new Date();
            limitDate.setDate(limitDate.getDate() + parseInt(days));
        }

        const expiredBatches = await Medicine.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId) } },
            { $unwind: '$batches' },
            {
                $match: {
                    'batches.expiry': { $lte: limitDate },
                    'batches.quantity': { $gt: 0 }
                }
            },
            {
                $project: {
                    name: 1,
                    category: 1,
                    batchNumber: '$batches.batchNumber',
                    expiryDate: '$batches.expiry',
                    quantity: '$batches.quantity',
                    purchasePrice: '$batches.purchasePrice',
                    lossAmount: { $multiply: ['$batches.quantity', '$batches.purchasePrice'] }
                }
            },
            { $sort: { 'expiryDate': 1 } }
        ]);

        const totalLoss = expiredBatches.reduce((acc, batch) => acc + batch.lossAmount, 0);
        const totalUnits = expiredBatches.reduce((acc, batch) => acc + batch.quantity, 0);

        res.json({
            params: { days: parseInt(days) },
            summary: {
                totalLoss,
                totalExpiredItems: expiredBatches.length,
                totalUnits
            },
            batches: expiredBatches
        });

    } catch (err) {
        console.error('Expiry Loss Report Error:', err);
        res.status(500).json({ msg: 'Server error fetching expiry report' });
    }
};

// ✅ Get Top Selling Products
export const getTopSellingProducts = async (req, res) => {
    const { limit = 5, startDate, endDate } = req.query;
    const storeId = req.storeId;

    try {
        const start = startDate ? new Date(startDate) : new Date(0);
        const end = endDate ? new Date(endDate) : new Date();

        const topSellingMedicines = await Sale.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    createdAt: { $gte: start, $lte: end },
                    paymentStatus: { $ne: 'Cancelled' }
                }
            },
            { $unwind: '$items' },
            {
                $group: {
                    _id: '$items.medicineId',
                    name: { $first: '$items.name' },
                    totalQuantity: { $sum: '$items.quantity' },
                    totalRevenue: { $sum: '$items.total' }
                }
            },
            // Lookup category if needed
            {
                $lookup: {
                    from: 'medicines',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'medDetails'
                }
            },
            {
                $addFields: {
                    category: { $arrayElemAt: ['$medDetails.category', 0] }
                }
            },
            { $sort: { totalQuantity: -1 } },
            { $limit: parseInt(limit) }
        ]);

        res.json({ topSellingMedicines });
    } catch (err) {
        console.error('Top Selling Error:', err);
        res.status(500).json({ msg: 'Server error fetching top selling products' });
    }
};

