// controllers/reportController.js
import Sale from '../models/Sale.js';
import Medicine from '../models/Medicine.js';
import mongoose from 'mongoose';
import moment from 'moment';

// ✅ Sales Report (supports custom ranges)
export const getDailySalesReport = async (req, res) => {
    const { date, startDate, endDate } = req.query;
    const storeId = req.storeId;

    try {
        let start, end;

        if (startDate && endDate) {
            start = moment(startDate).startOf('day').toDate();
            end = moment(endDate).endOf('day').toDate();
        } else {
            const targetDate = date ? moment(date) : moment();
            start = targetDate.clone().startOf('day').toDate();
            end = targetDate.clone().endOf('day').toDate();
        }

        const sales = await Sale.find({
            storeId,
            createdAt: { $gte: start, $lte: end }
        });

        // Get unique medicine IDs from all sales to fetch in one query
        const medicineIds = [...new Set(sales.flatMap(sale => sale.items.map(item => item.medicineId)))];
        const medicines = await Medicine.find({ _id: { $in: medicineIds } });
        const medicineMap = new Map(medicines.map(med => [med._id.toString(), med]));

        // Calculate total sales and profit robustly
        let totalSalesCalculated = 0;
        let totalProfitCalculated = 0;

        for (const sale of sales) {
            let saleRevenue = 0;
            for (const item of sale.items) {
                const medicine = medicineMap.get(item.medicineId.toString());
                let itemPrice = item.salePrice || 0;

                // Robust Fallback: If item has 0 price, use current medicine price
                if (itemPrice === 0 && medicine) {
                    itemPrice = medicine.salePrice;
                }

                const itemRevenue = itemPrice * item.quantity;
                const itemCost = (medicine?.purchasePrice || 0) * item.quantity;

                saleRevenue += itemRevenue;
                totalProfitCalculated += (itemRevenue - itemCost);
            }
            // Fallback to sale.total if item calculation yields 0 but sale.total is populated
            totalSalesCalculated += (saleRevenue === 0 && sale.total > 0) ? sale.total : saleRevenue;
        }

        const totalDiscount = sales.reduce((sum, sale) => sum + (sale.discount || 0), 0);
        const totalTransactions = sales.length;
        const totalItems = sales.reduce((sum, sale) => sum + sale.items.length, 0);

        res.json({
            period: {
                start: start.toISOString(),
                end: end.toISOString()
            },
            summary: {
                totalSales: parseFloat(totalSalesCalculated.toFixed(2)),
                totalDiscount: parseFloat(totalDiscount.toFixed(2)),
                totalTransactions,
                totalItems,
                totalProfit: parseFloat(totalProfitCalculated.toFixed(2))
            },
            sales
        });
    } catch (err) {
        console.error('Sales Report Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Profit/Loss Report (supports ranges)
export const getProfitLossReport = async (req, res) => {
    const { startDate, endDate } = req.query;
    const storeId = req.storeId;

    try {
        const start = startDate ? moment(startDate).startOf('day').toDate() : moment().startOf('day').toDate();
        const end = endDate ? moment(endDate).endOf('day').toDate() : moment().endOf('day').toDate();

        const sales = await Sale.find({
            storeId,
            createdAt: { $gte: start, $lte: end }
        });

        let totalRevenue = 0;
        let totalCost = 0;
        let totalProfit = 0;

        // Get unique medicine IDs for mapping
        const medicineIds = [...new Set(sales.flatMap(s => s.items.map(i => i.medicineId)))];
        const medicines = await Medicine.find({ _id: { $in: medicineIds } });
        const medicineMap = new Map(medicines.map(m => [m._id.toString(), m]));

        for (const sale of sales) {
            let saleRevenue = 0;
            for (const item of sale.items) {
                const medicine = medicineMap.get(item.medicineId.toString());
                let itemPrice = item.salePrice || 0;

                // Fallback to current medicine price if historical price is missing/0
                if (itemPrice === 0 && medicine) {
                    itemPrice = medicine.salePrice;
                }

                const itemRevenue = itemPrice * item.quantity;
                const itemCost = (medicine?.purchasePrice || 0) * item.quantity;

                saleRevenue += itemRevenue;
                totalCost += itemCost;
                totalProfit += (itemRevenue - itemCost);
            }
            // Add saleRevenue (calculated) or fallback to sale.total
            totalRevenue += (saleRevenue === 0 && sale.total > 0) ? sale.total : saleRevenue;
        }

        const profitMargin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(2) : 0;

        res.json({
            period: { start, end },
            summary: {
                totalRevenue: parseFloat(totalRevenue.toFixed(2)),
                totalCost: parseFloat(totalCost.toFixed(2)),
                totalProfit: parseFloat(totalProfit.toFixed(2)),
                profitMargin: parseFloat(profitMargin),
                totalTransactions: sales.length
            }
        });
    } catch (err) {
        console.error('Profit/Loss Report Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Expiry Loss Report (supports ranges)
export const getExpiryLossReport = async (req, res) => {
    const { startDate, endDate } = req.query;
    const storeId = req.storeId;

    try {
        // By default, show loss from last 3 months to today
        const start = startDate ? moment(startDate).startOf('day').toDate() : moment().subtract(3, 'months').startOf('day').toDate();
        const end = endDate ? moment(endDate).endOf('day').toDate() : moment().endOf('day').toDate();

        const expiredMedicines = await Medicine.find({
            storeId,
            expiry: { $gte: start, $lte: end, $lt: new Date() }
        });

        let totalLoss = 0;
        const lossDetails = expiredMedicines.map(med => {
            const loss = med.purchasePrice * med.stock;
            totalLoss += loss;
            return {
                name: med.name,
                batchNumber: med.batchNumber,
                expiry: med.expiry,
                stock: med.stock,
                purchasePrice: med.purchasePrice,
                totalLoss: parseFloat(loss.toFixed(2))
            };
        });

        res.json({
            period: { start, end },
            summary: {
                totalExpiredItems: expiredMedicines.length,
                totalLoss: parseFloat(totalLoss.toFixed(2)),
                totalUnits: expiredMedicines.reduce((sum, med) => sum + med.stock, 0)
            },
            expiredMedicines: lossDetails
        });
    } catch (err) {
        console.error('Expiry Loss Report Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Top Selling Medicines Report (supports ranges)
export const getTopSellingReport = async (req, res) => {
    const { limit = 10, startDate, endDate } = req.query;
    const storeId = req.storeId;

    try {
        const start = startDate ? moment(startDate).startOf('day').toDate() : moment().startOf('day').toDate();
        const end = endDate ? moment(endDate).endOf('day').toDate() : moment().endOf('day').toDate();

        const sales = await Sale.find({
            storeId,
            createdAt: { $gte: start, $lte: end }
        });

        const medicineSales = {};
        for (const sale of sales) {
            for (const item of sale.items) {
                const medId = item.medicineId.toString();
                if (!medicineSales[medId]) {
                    medicineSales[medId] = {
                        medicineId: item.medicineId,
                        totalQuantity: 0,
                        totalRevenue: 0,
                        name: item.name // SaleItem keeps name/batch
                    };
                }
                medicineSales[medId].totalQuantity += item.quantity;
                medicineSales[medId].totalRevenue += (item.salePrice || 0) * item.quantity;
            }
        }

        const topSelling = Object.values(medicineSales)
            .sort((a, b) => b.totalQuantity - a.totalQuantity)
            .slice(0, parseInt(limit));

        const medicineIds = topSelling.map(s => s.medicineId);
        const medicines = await Medicine.find({ _id: { $in: medicineIds } });
        const medicineMap = new Map(medicines.map(m => [m._id.toString(), m]));

        const results = topSelling.map(item => {
            const medId = item.medicineId.toString();
            const med = medicineMap.get(medId);
            let finalRevenue = item.totalRevenue;

            // Fallback: If revenue is 0 (missing salePrice), use current salePrice
            if (finalRevenue === 0 && med) {
                finalRevenue = med.salePrice * item.totalQuantity;
            }

            return {
                name: item.name,
                category: med?.category || 'Medicine',
                totalQuantity: item.totalQuantity,
                totalRevenue: parseFloat(finalRevenue.toFixed(2))
            };
        });

        res.json({
            period: { start, end },
            topSellingMedicines: results
        });
    } catch (err) {
        console.error('Top Selling Report Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Monthly Summary (Custom Month Picker wrapper)
export const getMonthlySalesReport = async (req, res) => {
    const { month, year } = req.query;
    const storeId = req.storeId;

    try {
        const targetMonth = month ? parseInt(month) : moment().month() + 1;
        const targetYear = year ? parseInt(year) : moment().year();

        const startOfMonth = moment([targetYear, targetMonth - 1]).startOf('month').toDate();
        const endOfMonth = moment([targetYear, targetMonth - 1]).endOf('month').toDate();

        // Reuse the same logic as daily/range sales
        const sales = await Sale.find({
            storeId,
            createdAt: { $gte: startOfMonth, $lte: endOfMonth }
        });

        const medicineIds = [...new Set(sales.flatMap(s => s.items.map(i => i.medicineId)))];
        const medicines = await Medicine.find({ _id: { $in: medicineIds } });
        const medicineMap = new Map(medicines.map(m => [m._id.toString(), m]));

        let calculatedRevenue = 0;
        let calculatedProfit = 0;
        sales.forEach(sale => {
            let saleRevenue = 0;
            sale.items.forEach(item => {
                const med = medicineMap.get(item.medicineId.toString());
                let itemPrice = item.salePrice || 0;
                if (itemPrice === 0 && med) itemPrice = med.salePrice;

                const itemRevenue = itemPrice * item.quantity;
                const itemCost = (med?.purchasePrice || 0) * item.quantity;

                saleRevenue += itemRevenue;
                calculatedProfit += (itemRevenue - itemCost);
            });
            // Use calculated saleRevenue or fallback to sale.total
            calculatedRevenue += (saleRevenue === 0 && sale.total > 0) ? sale.total : saleRevenue;
        });

        res.json({
            month: targetMonth,
            year: targetYear,
            summary: {
                totalSales: parseFloat(calculatedRevenue.toFixed(2)),
                totalProfit: parseFloat(calculatedProfit.toFixed(2)),
                totalTransactions: sales.length,
                averageDailySales: parseFloat((calculatedRevenue / moment(endOfMonth).date()).toFixed(2))
            }
        });
    } catch (err) {
        console.error('Monthly Summary Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};
