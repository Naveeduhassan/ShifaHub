import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { sendEmail, getTemplate } from './emailService.js';

/**
 * Create a notification and optionally send email to recipient
 * opts: { storeId, recipientId, role, type, title, message, actionUrl, severity }
 */
export const createNotification = async (opts = {}) => {
  try {
    const notif = await Notification.create({
      storeId: opts.storeId || null,
      recipientId: opts.recipientId || null,
      role: opts.role || null,
      type: opts.type,
      title: opts.title,
      message: opts.message,
      actionUrl: opts.actionUrl || null,
      severity: opts.severity || 'info',
      read: false
    });

    // If recipientId found, fetch user email and send
    if (opts.sendEmail !== false) {
      try {
        const user = opts.recipientId ? await User.findById(opts.recipientId) : null;
        if (user && user.email) {
          const template = getTemplate(opts.type, notif);
          await sendEmail(user.email, template.subject, notif.message, template.html);
        }
      } catch (emailErr) {
        console.error('Notification email send failed:', emailErr.message);
      }
    }

    return notif;
  } catch (err) {
    console.error('Create Notification Error:', err.message);
    throw err;
  }
};

export default { createNotification };
