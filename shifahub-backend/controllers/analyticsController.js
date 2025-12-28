// controllers/analyticsController.js
import Store from '../models/Store.js';
import Subscription from '../models/Subscription.js';
import Payment from '../models/Payment.js';
import Sale from '../models/Sale.js';
import User from '../models/User.js';

// ✅ Get Platform Overview (Super Admin)
export const getPlatformOverview = async (req, res) => {
    try {
        const [
            totalStores,
            activeStores,
            blockedStores,
            totalUsers,
            totalRevenue,
            monthlyRevenue
        ] = await Promise.all([
            Store.countDocuments(),
            Store.countDocuments({ subscriptionStatus: 'active' }),
            Store.countDocuments({ isBlocked: true }),
            User.countDocuments({ role: { $ne: 'superAdmin' } }),
            Payment.aggregate([
                { $match: { status: 'completed' } },
                { $group: { _id: null, total: { $sum: '$amount' } } }
            ]),
            Payment.aggregate([
                {
                    $match: {
                        status: 'completed',
                        createdAt: { $gte: new Date(new Date().setDate(1)) }
                    }
                },
                { $group: { _id: null, total: { $sum: '$amount' } } }
            ])
        ]);

        res.json({
            overview: {
                totalStores,
                activeStores,
                blockedStores,
                totalUsers,
                totalRevenue: totalRevenue[0]?.total || 0,
                monthlyRevenue: monthlyRevenue[0]?.total || 0
            }
        });
    } catch (err) {
        console.error('Platform Overview Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get Revenue Analytics (Super Admin)
export const getRevenueAnalytics = async (req, res) => {
    try {
        const [monthlyRevenue, revenueByPlan] = await Promise.all([
            Payment.aggregate([
                {
                    $match: {
                        status: 'completed',
                        createdAt: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 12)) }
                    }
                },
                {
                    $group: {
                        _id: {
                            year: { $year: '$createdAt' },
                            month: { $month: '$createdAt' }
                        },
                        revenue: { $sum: '$amount' },
                        count: { $sum: 1 }
                    }
                },
                { $sort: { '_id.year': 1, '_id.month': 1 } }
            ]),
            Payment.aggregate([
                { $match: { status: 'completed' } },
                {
                    $lookup: {
                        from: 'subscriptionplans',
                        localField: 'planId',
                        foreignField: '_id',
                        as: 'plan'
                    }
                },
                { $unwind: '$plan' },
                {
                    $group: {
                        _id: '$plan.name',
                        revenue: { $sum: '$amount' },
                        count: { $sum: 1 }
                    }
                }
            ])
        ]);

        res.json({
            monthlyRevenue,
            revenueByPlan
        });
    } catch (err) {
        console.error('Revenue Analytics Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get Store Growth Analytics (Super Admin)
export const getStoreGrowth = async (req, res) => {
    try {
        const [storeGrowth, subscriptionBreakdown] = await Promise.all([
            Store.aggregate([
                {
                    $match: {
                        createdAt: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 12)) }
                    }
                },
                {
                    $group: {
                        _id: {
                            year: { $year: '$createdAt' },
                            month: { $month: '$createdAt' }
                        },
                        count: { $sum: 1 }
                    }
                },
                { $sort: { '_id.year': 1, '_id.month': 1 } }
            ]),
            Store.aggregate([
                {
                    $group: {
                        _id: '$subscriptionStatus',
                        count: { $sum: 1 }
                    }
                }
            ])
        ]);

        res.json({
            storeGrowth,
            subscriptionBreakdown
        });
    } catch (err) {
        console.error('Store Growth Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get Top Performing Stores (Super Admin)
export const getTopStores = async (req, res) => {
    try {
        const topStores = await Sale.aggregate([
            {
                $group: {
                    _id: '$storeId',
                    totalSales: { $sum: '$total' },
                    transactionCount: { $sum: 1 }
                }
            },
            { $sort: { totalSales: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: 'stores',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'store'
                }
            },
            { $unwind: '$store' },
            {
                $project: {
                    _id: 0,
                    storeName: '$store.name',
                    storeAddress: '$store.address',
                    totalSales: 1,
                    transactionCount: 1
                }
            }
        ]);

        res.json({ topStores });
    } catch (err) {
        console.error('Top Stores Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get Subscription Analytics (Super Admin)
export const getSubscriptionAnalytics = async (req, res) => {
    try {
        const [subscriptionsByPlan, expiringSoonCount, cancelledLastMonth] = await Promise.all([
            Subscription.aggregate([
                { $match: { status: 'active' } },
                {
                    $lookup: {
                        from: 'subscriptionplans',
                        localField: 'planId',
                        foreignField: '_id',
                        as: 'plan'
                    }
                },
                { $unwind: '$plan' },
                {
                    $group: {
                        _id: '$plan.name',
                        count: { $sum: 1 }
                    }
                }
            ]),
            Subscription.countDocuments({
                status: 'active',
                endDate: {
                    $gte: new Date(),
                    $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                }
            }),
            Subscription.countDocuments({
                status: 'blocked',
                updatedAt: { 
                    $gte: new Date(new Date().setMonth(new Date().getMonth() - 1)) 
                }
            })
        ]);

        res.json({
            subscriptionsByPlan,
            expiringSoon: expiringSoonCount,
            cancelledLastMonth
        });
    } catch (err) {
        console.error('Subscription Analytics Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};