// controllers/securityController.js
import SecurityEvent from '../models/SecurityEvent.js';
import BlockedIP from '../models/BlockedIP.js';
import LoginAttempt from '../models/LoginAttempt.js';
import { logAudit } from '../services/auditService.js';

/**
 * Get Security Overview Stats for Super Admin
 */
export const getSecurityOverview = async (req, res) => {
    try {
        const [totalBlocked, totalAnomalies, failedLogins24h] = await Promise.all([
            BlockedIP.countDocuments(),
            SecurityEvent.countDocuments({ severity: { $in: ['high', 'critical'] } }),
            LoginAttempt.countDocuments({
                success: false,
                createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
            })
        ]);

        res.json({
            success: true,
            stats: {
                totalBlocked,
                totalAnomalies,
                failedLogins24h
            }
        });
    } catch (err) {
        res.status(500).json({ msg: 'Overview Error', error: err.message });
    }
};

/**
 * Get Recent Anomalies (Paginated)
 */
export const getRecentAnomalies = async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const events = await SecurityEvent.find()
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        const total = await SecurityEvent.countDocuments();

        res.json({
            success: true,
            events,
            pagination: { page: Number(page), limit: Number(limit), total }
        });
    } catch (err) {
        res.status(500).json({ msg: 'Anomalies Error', error: err.message });
    }
};

/**
 * Manage Blacklist (Get/Add/Delete)
 */
export const getBlacklist = async (req, res) => {
    try {
        const blacklist = await BlockedIP.find().sort({ createdAt: -1 });
        res.json({ success: true, blacklist });
    } catch (err) {
        res.status(500).json({ msg: 'Blacklist Error', error: err.message });
    }
};

export const unblockIP = async (req, res) => {
    const { ip } = req.params;
    try {
        await BlockedIP.deleteOne({ ip });

        await logAudit({
            staffId: req.user.id,
            action: 'IP_UNBLOCKED',
            details: `Super Admin unblocked IP: ${ip}`,
            metadata: { ip },
            req
        });

        res.json({ success: true, msg: `IP ${ip} unblocked successfully` });
    } catch (err) {
        res.status(500).json({ msg: 'Unblock Error', error: err.message });
    }
};

/**
 * Manually Block an IP
 */
export const blockIP = async (req, res) => {
    const { ip, reason, durationHours = 24 } = req.body;
    try {
        if (!ip) return res.status(400).json({ msg: 'IP Address is required' });

        const expiresAt = new Date(Date.now() + durationHours * 60 * 60 * 1000);

        await BlockedIP.findOneAndUpdate(
            { ip },
            {
                ip,
                reason: reason || 'Manually blocked by Super Admin',
                expiresAt
            },
            { upsert: true, new: true }
        );

        await logAudit({
            staffId: req.user.id,
            action: 'IP_BLOCKED_MANUAL',
            details: `Super Admin manually blocked IP: ${ip} for ${durationHours}h`,
            metadata: { ip, reason, durationHours },
            req
        });

        res.json({ success: true, msg: `IP ${ip} has been blocked for ${durationHours} hours` });
    } catch (err) {
        res.status(500).json({ msg: 'Block IP Error', error: err.message });
    }
};

/**
 * Resolve/Dismiss Anomaly
 */
export const resolveAnomaly = async (req, res) => {
    const { id } = req.params;
    try {
        const event = await SecurityEvent.findByIdAndUpdate(
            id,
            { resolved: true },
            { new: true }
        );

        if (!event) return res.status(404).json({ msg: 'Event not found' });

        await logAudit({
            staffId: req.user.id,
            action: 'SECURITY_EVENT_RESOLVED',
            details: `Super Admin resolved security event: ${event.type} (${event.ipAddress})`,
            metadata: { eventId: id, type: event.type },
            req
        });

        res.json({ success: true, msg: 'Anomaly marked as resolved' });
    } catch (err) {
        res.status(500).json({ msg: 'Resolve Anomaly Error', error: err.message });
    }
};

