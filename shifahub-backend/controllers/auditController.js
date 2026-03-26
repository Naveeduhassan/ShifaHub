import AuditLog from '../models/AuditLog.js';

// ✅ Get Audit Logs
export const getAuditLogs = async (req, res) => {
    try {
        const { limit = 50, action } = req.query;
        const query = { storeId: req.storeId };

        if (action) query.action = action;

        const logs = await AuditLog.find(query)
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .populate('staffId', 'name employeeId role');

        res.json({ logs });
    } catch (err) {
        console.error('Get Audit Logs Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};
