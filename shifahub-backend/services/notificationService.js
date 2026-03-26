import Notification from '../models/Notification.js';
import User from '../models/User.js';
import Store from '../models/Store.js';
import { sendEmail, getTemplate } from './emailService.js';

/**
 * Create a notification and optionally send email to recipient
 * opts: { storeId, recipientId, role, type, title, message, actionUrl, severity, sendEmail, forceEmail, ccSuperAdmin }
 */
export const createNotification = async (opts = {}) => {
  try {
    // ✅ Handle Opt-out settings if storeId is provided
    if (opts.storeId) {
      const store = await Store.findById(opts.storeId);
      if (store?.notificationSettings) {
        const settings = store.notificationSettings;
        if (opts.type === 'low-stock' && !settings.lowStockAlerts) return null;
        if (opts.type === 'expiry' && !settings.expiryAlerts) return null;

        // Block email if disabled in settings (unless forced)
        if (opts.sendEmail !== false && !settings.emailAlerts && !opts.forceEmail) {
          opts.sendEmail = false;
        }

        // Placeholder for WhatsApp Alert logic
        if (settings.whatsappAlerts) {
          // TODO: Integrate WhatsApp API
          console.log("WhatsApp alert triggered but not implemented yet:", opts.message);
        }
      }
    }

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

    // Send email to recipient
    if (opts.sendEmail !== false) {
      try {
        let recipientEmail = null;

        if (opts.recipientId) {
          const user = await User.findById(opts.recipientId);
          if (user && user.email) recipientEmail = user.email;
        } else if (opts.storeId) {
          // If no specific recipient, send to store owner
          const store = await Store.findById(opts.storeId);
          if (store && store.ownerEmail) recipientEmail = store.ownerEmail;
          else if (store && store.ownerId) {
            const owner = await User.findById(store.ownerId);
            if (owner && owner.email) recipientEmail = owner.email;
          }
        }

        if (recipientEmail) {
          const template = getTemplate(opts.type, { ...notif.toObject(), ...opts });
          await sendEmail(recipientEmail, template.subject, notif.message, template.html);
        }

        // ✅ Smarter CC Logic for Super Admins
        const adminRelevantTypes = ['payment_received', 'payment-received', 'system', 'info', 'subscription_expiring', 'trial_ended'];

        if ((adminRelevantTypes.includes(opts.type) || opts.ccSuperAdmin) && opts.type !== 'daily-report' && opts.type !== 'monthly-report') {
          const superAdmins = await User.find({ role: 'superAdmin', isActive: true });
          for (const admin of superAdmins) {
            // Don't sent twice if the recipient IS a super admin
            if (admin.email && admin._id.toString() !== opts.recipientId?.toString()) {
              const template = getTemplate(opts.type, { ...notif.toObject(), ...opts });
              const adminSubject = `[System Alert] ${template.subject}`;
              await sendEmail(admin.email, adminSubject, notif.message, template.html);
            }
          }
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
