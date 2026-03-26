import express from 'express';
import { getNotifications, markAsRead, getUnreadCount, markAllRead, deleteNotification, deleteNotifications } from '../controllers/notificationController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.get('/', auth, getNotifications);
router.get('/unread-count', auth, getUnreadCount);
router.patch('/:id/read', auth, markAsRead);
router.patch('/mark-all-read', auth, markAllRead);
router.delete('/:id', auth, deleteNotification);
router.delete('/', auth, deleteNotifications);

export default router;