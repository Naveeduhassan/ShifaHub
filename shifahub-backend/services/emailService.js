// services/emailService.js
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Create a transporter using SMTP
// NOTE: Support both EMAIL_PASS and EMAIL_PASSWORD env var names for compatibility
const emailUser = process.env.EMAIL_USER;
const emailPass = process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD;
const emailHost = process.env.EMAIL_HOST || 'smtp.gmail.com';
const emailPort = parseInt(process.env.EMAIL_PORT || '587', 10);
const emailSecure = process.env.EMAIL_SECURE === 'true' || emailPort === 465;

// For development, you can use Mailtrap or a similar service.
const transporter = nodemailer.createTransport({
    host: emailHost,
    port: emailPort,
    secure: emailSecure,
    auth: {
        user: emailUser,
        pass: emailPass,
    },
});

export const sendEmail = async (to, subject, text, html) => {
    try {
        if (!emailUser || !emailPass) {
            console.warn('⚠️ Email credentials not found in .env (EMAIL_USER/EMAIL_PASS or EMAIL_PASSWORD). Skipping email...');
            return;
        }

        const fromName = process.env.EMAIL_FROM_NAME || 'ShifaHub Alerts';
        const fromAddress = `${fromName} <${emailUser}>`;

        const info = await transporter.sendMail({
            from: fromAddress,
            to,
            subject,
            text,
            html,
        });

        console.log('📧 Email sent: %s', info.messageId);
        return info;
    } catch (error) {
        console.error('❌ Email failed to send:', error.message);
    }
};

export const getTemplate = (type, data) => {
    const key = (type || '').toString().toLowerCase().replace(/[-\s]/g, '_');

    const containerStyle = `font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial; color: #222;`;
    const cardStyle = `max-width: 680px; margin: 0 auto; padding: 24px; border: 1px solid #ececec; border-radius: 8px; background: #ffffff;`;
    const headerHtml = `<div style="padding-bottom: 12px; border-bottom: 1px solid #f1f1f1; margin-bottom: 18px;"><h1 style=\"margin:0; font-size:18px; color:#0f172a;\">ShifaHub</h1><p style=\"margin:6px 0 0; color:#6b7280; font-size:13px;\">Smart Medical Store Management</p></div>`;
    const footerHtml = `<div style="margin-top:20px; border-top:1px solid #f3f4f6; padding-top:12px; color:#6b7280; font-size:12px;">© ${new Date().getFullYear()} ShifaHub. <a href=\"https://shifahub.pk\" style=\"color:#2563eb; text-decoration:none;\">Visit Dashboard</a></div>`;
    const button = (url, label, color = '#2563eb') => `<a href=\"${url}\" style=\"display:inline-block; padding:10px 16px; border-radius:6px; background:${color}; color:#fff; text-decoration:none; font-weight:600;\">${label}</a>`;

    const templates = {
        expiry: {
            subject: 'ShifaHub: Medicine Expiry Notice',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#b91c1c;">Medicine Expiry Alert</h2>
                        <p style="margin:0 0 12px; color:#374151;">Hello,</p>
                        <p style="color:#374151; margin:0 0 12px;">The following items are nearing expiry:</p>
                        <pre style="background:#f8fafc;padding:10px;border-radius:6px;color:#111;">${data.message || 'No details provided'}</pre>
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/inventory?filter=expiring','View Inventory')}</div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        low_stock: {
            subject: 'ShifaHub: Low Stock Warning',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#b45309;">Low Stock Alert</h2>
                        <p style="color:#374151; margin:0 0 12px;">Some items have reached low stock levels.</p>
                        <pre style="background:#f8fafc;padding:10px;border-radius:6px;color:#111;">${data.message || 'No details provided'}</pre>
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/dashboard/medicines','Check Stock')}</div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        subscription_expiring: {
            subject: 'ShifaHub: Subscription Expiring Soon',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#b45309;">Subscription Expiry Notice</h2>
                        <p style="color:#374151; margin:0 0 12px;">Your subscription will expire soon. Please renew to avoid any interruption.</p>
                        <p style="color:#374151; font-weight:600;">${data.message || ''}</p>
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/subscription','Renew Now','#16a34a')}</div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        out_of_stock: {
            subject: 'ShifaHub: Item Out of Stock',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#b91c1c;">Out of Stock Alert</h2>
                        <p style="color:#374151; margin:0 0 12px;">The following items are out of stock:</p>
                        <pre style="background:#f8fafc;padding:10px;border-radius:6px;color:#111;">${data.message || 'No details provided'}</pre>
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/dashboard/medicines','Manage Inventory')}</div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        welcome: {
            subject: 'Welcome to ShifaHub',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#064e3b;">Welcome aboard!</h2>
                        <p style="color:#374151; margin:0 0 12px;">Hi ${data?.name || ''},</p>
                        <p style="color:#374151;">Thanks for joining ShifaHub. Your account is ready — log in to get started.</p>
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/login','Go to Dashboard')}</div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        trial_started: {
            subject: 'Your ShifaHub Free Trial Started',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#064e3b;">Free Trial Activated</h2>
                        <p style="color:#374151; margin:0 0 12px;">Your 7-day free trial for <strong>${data?.name || 'your store'}</strong> started.</p>
                        <p style="color:#374151;">Trial ends on <strong>${new Date(data?.endDate || Date.now()).toDateString()}</strong>.</p>
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/subscription','View Subscription')}</div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        trial_ended: {
            subject: 'Your ShifaHub Free Trial Ended',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#b91c1c;">Free Trial Ended</h2>
                        <p style="color:#374151; margin:0 0 12px;">Your 7-day free trial has ended. To keep using ShifaHub, please subscribe.</p>
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/subscription','Subscribe Now','#16a34a')}</div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        otp: {
            subject: 'Your ShifaHub Verification Code',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#0f172a;">Verify Your Email</h2>
                        <p style="color:#374151; margin:0 0 12px;">Use the following verification code. It expires in 10 minutes.</p>
                        <div style="font-size:22px; font-weight:700; background:#f8fafc; padding:12px; display:inline-block; border-radius:6px;">${data.otp || ''}</div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        password_reset: {
            subject: 'ShifaHub Password Reset',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#b91c1c;">Password Reset Request</h2>
                        <p style="color:#374151; margin:0 0 12px;">We received a request to reset your password. This link expires in 1 hour.</p>
                        <div style="margin-top:14px">${button(data.resetUrl || '#','Reset Password')}</div>
                        <p style="margin-top:12px; color:#6b7280; font-size:13px;">If you didn't request this, please ignore this email.</p>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        info: {
            subject: data.title || 'ShifaHub Notification',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <p style="color:#374151;">${data.message || ''}</p>
                        ${data.actionUrl ? `<div style=\"margin-top:14px\">${button(data.actionUrl, data.actionLabel || 'View')}</div>` : ''}
                        ${footerHtml}
                    </div>
                </div>
            `
        }
    };

    // Normalize keys that map to same template
    const map = {
        'low-stock': 'low_stock',
        'low stock': 'low_stock',
        'subscription-expiring': 'subscription_expiring',
        'out-of-stock': 'out_of_stock'
    };

    const finalKey = map[key] || key || 'info';
    return templates[finalKey] || templates.info;
};
