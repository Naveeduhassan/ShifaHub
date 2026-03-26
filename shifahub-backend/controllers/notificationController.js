import Notification from '../models/Notification.js';

const baseQueryForUser = (user) => {
    const query = {
        $or: [
            { recipientId: user.id },
            { role: user.role }
        ]
    };

    // If user belongs to a store, they should see store-specific notifications too
    // even if they are not explicitly mentioned in recipientId
    if (user.storeId) {
        query.$or.push({
            storeId: user.storeId,
            recipientId: { $in: [null, undefined] },
            role: { $in: [null, undefined] }
        });
    }

    return query;
};

// Get Notifications for Current User (or Admin)
export const getNotifications = async (req, res) => {
    try {
        const query = baseQueryForUser(req.user);

        const notifications = await Notification.find(query)
            .sort({ createdAt: -1 })
            .limit(50);

        // return shape expected by frontend: { notifications: [...] }
        res.json({ notifications });
    } catch (err) {
        console.error('Get Notifications Error:', err.message);
        res.status(500).send('Server Error');
    }
};

// Get Unread Count
export const getUnreadCount = async (req, res) => {
    try {
        const query = { read: false, ...baseQueryForUser(req.user) };

        const count = await Notification.countDocuments(query);
        res.json({ count });
    } catch (err) {
        console.error('Get Unread Count Error:', err.message);
        res.status(500).send('Server Error');
    }
};

// Mark a single notification as read (only if it belongs to the user/role)
export const markAsRead = async (req, res) => {
    try {
        const notif = await Notification.findById(req.params.id);
        if (!notif) return res.status(404).json({ msg: 'Notification not found' });

        // Ensure the current user is allowed to mark this as read
        const allowed = (notif.recipientId && notif.recipientId.toString() === req.user.id)
            || (notif.role && notif.role === req.user.role)
            || (!notif.recipientId && !notif.role && notif.storeId && req.user.storeId && notif.storeId.toString() === req.user.storeId);

        if (!allowed) return res.status(403).json({ msg: 'Not allowed' });

        notif.read = true;
        await notif.save();
        res.json({ msg: 'Marked as read' });
    } catch (err) {
        console.error('Mark Read Error:', err.message);
        res.status(500).send('Server Error');
    }
};

// Mark all notifications as read for current user/role
export const markAllRead = async (req, res) => {
    try {
        const query = baseQueryForUser(req.user);

        await Notification.updateMany(query, { $set: { read: true } });
        res.json({ msg: 'All notifications marked as read' });
    } catch (err) {
        console.error('Mark All Read Error:', err.message);
        res.status(500).send('Server Error');
    }
};

// Delete a single notification
export const deleteNotification = async (req, res) => {
    try {
        const notif = await Notification.findById(req.params.id);
        if (!notif) return res.status(404).json({ msg: 'Notification not found' });

        // Ensure the current user is allowed to delete this
        const allowed = (notif.recipientId && notif.recipientId.toString() === req.user.id)
            || (notif.role && notif.role === req.user.role)
            || (!notif.recipientId && !notif.role && notif.storeId && req.user.storeId && notif.storeId.toString() === req.user.storeId);

        if (!allowed) return res.status(403).json({ msg: 'Not allowed' });

        await Notification.findByIdAndDelete(req.params.id);
        res.json({ msg: 'Notification deleted' });
    } catch (err) {
        console.error('Delete Notification Error:', err.message);
        res.status(500).send('Server Error');
    }
};

// Bulk delete notifications (e.g., all read notifications for this user)
export const deleteNotifications = async (req, res) => {
    try {
        const { type } = req.query; // optional: 'read' to only delete read ones
        const baseQuery = baseQueryForUser(req.user);

        const query = type === 'read' ? { ...baseQuery, read: true } : baseQuery;

        const result = await Notification.deleteMany(query);
        res.json({ msg: `${result.deletedCount} notifications deleted`, count: result.deletedCount });
    } catch (err) {
        console.error('Bulk Delete Notifications Error:', err.message);
        res.status(500).send('Server Error');
    }
};