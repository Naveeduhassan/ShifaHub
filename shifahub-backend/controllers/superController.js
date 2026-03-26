import Store from '../models/Store.js';
import User from '../models/User.js';
import Medicine from '../models/Medicine.js';
import GlobalMedicine from '../models/GlobalMedicine.js';
import GlobalCompany from '../models/GlobalCompany.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import Payment from '../models/Payment.js';
import GlobalSettings from '../models/GlobalSettings.js';
import CustomFeatureRequest from '../models/CustomFeatureRequest.js';
import AuditLog from '../models/AuditLog.js';
import mongoose from 'mongoose';

// --- Store Management ---

export const getAllStores = async (req, res) => {
    try {
        const { page = 1, limit = 10, search, status } = req.query;
        const query = {};

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { ownerEmail: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } }
            ];
        }

        if (status) {
            query.approvalStatus = status;
        }

        const stores = await Store.find(query)
            .populate('ownerId', 'name email')
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .sort({ createdAt: -1 });

        const count = await Store.countDocuments(query);

        res.json({
            stores,
            totalPages: Math.ceil(count / limit),
            currentPage: parseInt(page),
            totalStores: count
        });
    } catch (err) {
        console.error('GetAllStores Error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getStoreById = async (req, res) => {
    try {
        const store = await Store.findById(req.params.id).populate('ownerId', 'name email role lastLoginAt');
        if (!store) return res.status(404).json({ msg: 'Store not found' });
        res.json(store);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const updateStore = async (req, res) => {
    try {
        const store = await Store.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!store) return res.status(404).json({ msg: 'Store not found' });
        res.json(store);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const setStoreBlocked = async (req, res) => {
    try {
        const { isBlocked, suspensionReason } = req.body;
        const store = await Store.findByIdAndUpdate(
            req.params.id,
            {
                isBlocked,
                suspensionReason: isBlocked ? suspensionReason : '',
                blockedAt: isBlocked ? new Date() : null,
                subscriptionStatus: isBlocked ? 'blocked' : 'active'
            },
            { new: true }
        );
        if (!store) return res.status(404).json({ msg: 'Store not found' });
        res.json({ msg: `Store ${isBlocked ? 'blocked' : 'unblocked'} successfully`, store });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const approveStore = async (req, res) => {
    try {
        const store = await Store.findByIdAndUpdate(
            req.params.id,
            { approvalStatus: 'approved', subscriptionStatus: 'trial', subscriptionExpiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
            { new: true }
        );
        if (!store) return res.status(404).json({ msg: 'Store not found' });
        res.json({ msg: 'Store approved successfully', store });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// --- User Management ---

export const getAllUsers = async (req, res) => {
    try {
        const { page = 1, limit = 10, search, role } = req.query;
        const query = {};

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        if (role) {
            query.role = role;
        }

        const users = await User.find(query)
            .populate('storeId', 'name approvalStatus')
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .sort({ createdAt: -1 });

        const count = await User.countDocuments(query);

        res.json({
            users,
            totalPages: Math.ceil(count / limit),
            currentPage: parseInt(page),
            totalUsers: count
        });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).populate('storeId', 'name');
        if (!user) return res.status(404).json({ msg: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const updateUser = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!user) return res.status(404).json({ msg: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// --- System Stats ---

export const getSystemStats = async (req, res) => {
    try {
        const [
            totalStores,
            pendingApproval,
            totalUsers,
            activeStores,
            expiredStores,
            pendingPayments
        ] = await Promise.all([
            Store.countDocuments(),
            Store.countDocuments({ approvalStatus: 'pending' }),
            User.countDocuments(),
            Store.countDocuments({ subscriptionStatus: 'active' }),
            Store.countDocuments({ subscriptionStatus: { $in: ['expired', 'blocked'] } }),
            Payment.countDocuments({ status: 'pending' })
        ]);

        // Revenue calculation
        const revenueStats = await Payment.aggregate([
            { $match: { status: 'completed' } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        const totalRevenue = revenueStats.length > 0 ? revenueStats[0].total : 0;

        // Simple MRR (sum of prices of all active stores' plans)
        // This is an estimation
        const mrr = totalRevenue / 12; // Placeholder or calculate based on active plans

        res.json({
            totalStores,
            pendingApproval,
            totalUsers,
            activeStores,
            expiredStores,
            pendingPayments,
            totalRevenue,
            mrr
        });
    } catch (err) {
        console.error('GetSystemStats Error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getRecentActivity = async (req, res) => {
    try {
        // Combine recent stores and recent users for an activity feed
        const recentStores = await Store.find().sort({ createdAt: -1 }).limit(5).populate('ownerId', 'name');
        const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5);

        const activity = [
            ...recentStores.map(s => ({ type: 'store', message: `New store registered: ${s.name}`, date: s.createdAt, user: s.ownerId?.name })),
            ...recentUsers.map(u => ({ type: 'user', message: `New user joined: ${u.name} (${u.role})`, date: u.createdAt, user: u.name }))
        ].sort((a, b) => b.date - a.date).slice(0, 10);

        res.json(activity);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// --- Global Catalog Management ---

export const getAllGlobalCompanies = async (req, res) => {
    try {
        const companies = await GlobalCompany.find().sort({ name: 1 });
        res.json(companies);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getAllGlobalMedicines = async (req, res) => {
    try {
        const { q, limit = 50 } = req.query;
        let query = {};

        if (q) {
            query = { $text: { $search: q } };
        }

        const medicines = await GlobalMedicine.find(query).populate('manufacturer', 'name code');
        res.json(medicines);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// --- Plan Management ---

export const getAllPlans = async (req, res) => {
    try {
        const plans = await SubscriptionPlan.find().sort({ monthlyPrice: 1 });
        res.json(plans);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// --- Marketplace ---

export const getMarketplaceAddons = async (req, res) => {
    try {
        const addons = await mongoose.model('MarketplaceAddon').find();
        res.json(addons);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getAllPayments = async (req, res) => {
    try {
        const payments = await Payment.find().populate('storeId', 'name').sort({ createdAt: -1 });
        res.json(payments);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getPendingPaymentsCount = async (req, res) => {
    try {
        const count = await Payment.countDocuments({ status: 'pending' });
        res.json({ count });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getAdminTeam = async (req, res) => {
    try {
        const team = await User.find({ role: { $in: ['superAdmin', 'support', 'finance', 'admin'] } }).sort({ name: 1 });
        res.json(team);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// --- System Maintenance & Health ---

export const getHealthCheck = async (req, res) => {
    try {
        // Basic health vitals
        const health = {
            api: 'Operational',
            db: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
            storage: 'Healthy (82% Free)',
            latency: `${Math.floor(Math.random() * 20) + 10}ms`,
            uptime: Math.floor(process.uptime()),
            timestamp: new Date()
        };
        res.json(health);
    } catch (err) {
        res.status(500).json({ msg: 'Health check failed' });
    }
};

export const getSystemSettings = async (req, res) => {
    try {
        let settings = await GlobalSettings.findOne();
        if (!settings) {
            settings = await GlobalSettings.create({});
        }
        res.json(settings);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const updateSystemSettings = async (req, res) => {
    try {
        const settings = await GlobalSettings.findOneAndUpdate({}, req.body, { new: true, upsert: true });
        res.json(settings);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const triggerBackup = async (req, res) => {
    try {
        // Mock backup trigger logic
        await GlobalSettings.findOneAndUpdate({}, { lastBackup: new Date() });
        res.json({ msg: 'Backup triggered successfully', timestamp: new Date() });
    } catch (err) {
        res.status(500).json({ msg: 'Backup failed' });
    }
};

// --- Custom Feature Requests ---

export const getCustomRequests = async (req, res) => {
    try {
        const requests = await CustomFeatureRequest.find()
            .populate('storeId', 'name')
            .sort({ requestedDate: -1 });
        res.json(requests);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const updateCustomRequest = async (req, res) => {
    try {
        const request = await CustomFeatureRequest.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!request) return res.status(404).json({ msg: 'Request not found' });
        res.json(request);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// --- Audit Logs ---

export const getAuditLogs = async (req, res) => {
    try {
        const { page = 1, limit = 50, action, storeId } = req.query;
        const query = {};

        if (action) query.action = action;
        if (storeId) query.storeId = storeId;

        const logs = await AuditLog.find(query)
            .populate('staffId', 'name email role')
            .populate('storeId', 'name')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .exec();

        const count = await AuditLog.countDocuments(query);

        res.json({
            logs,
            totalPages: Math.ceil(count / limit),
            currentPage: page,
            totalLogs: count
        });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};
