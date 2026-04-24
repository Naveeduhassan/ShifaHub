// services/emailService.js
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Create a transporter using SMTP
// NOTE: Support both EMAIL_PASS and EMAIL_PASSWORD env var names for compatibility
const emailUser = (process.env.EMAIL_USER || '').trim();
const emailPass = (process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD || '').trim();
const emailHost = (process.env.EMAIL_HOST || 'smtp.gmail.com').trim();
const emailPort = parseInt((process.env.EMAIL_PORT || '587').trim(), 10);
const emailSecure = (process.env.EMAIL_SECURE || '').trim() === 'true' || emailPort === 465;

// Initialize transporter
let transporterConfig;

if (emailHost.includes('gmail.com')) {
    transporterConfig = {
        service: 'gmail',
        auth: {
            user: emailUser,
            pass: emailPass,
        },
    };
} else {
    transporterConfig = {
        host: emailHost,
        port: emailPort,
        secure: emailSecure,
        auth: {
            user: emailUser,
            pass: emailPass,
        },
    };
}

const transporter = nodemailer.createTransport(transporterConfig);

export const sendEmail = async (to, subject, text, html) => {
    try {
        if (!emailUser || !emailPass) {
            console.warn('⚠️ Email credentials not found in .env (EMAIL_USER/EMAIL_PASS or EMAIL_PASSWORD). Skipping email...');
            return;
        }

        // Professional Debug Logging (Safely masked)
        const passPreview = emailPass.length > 3 ? emailPass.substring(0, 2) + '*'.repeat(emailPass.length - 2) : '***';
        console.log(`📧 Connection Debug: User=${emailUser}, Host=${emailHost}, Port=${emailPort}, Secure=${emailSecure}`);
        console.log(`📧 Password Check: Length=${emailPass.length}, Preview=${passPreview}`);
        console.log(`📧 Attempting to send email to ${to} with subject: ${subject}`);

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
        if (error.message.includes('535')) {
            console.error('💡 PRO TIP: This usually means "Invalid login". If using Gmail, please use an App Password.');
        }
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
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/inventory?filter=expiring', 'View Inventory')}</div>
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
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/dashboard/medicines', 'Check Stock')}</div>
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
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/subscription', 'Renew Now', '#16a34a')}</div>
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
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/dashboard/medicines', 'Manage Inventory')}</div>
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
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/login', 'Go to Dashboard')}</div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        trial_started: {
            subject: 'Welcome to ShifaHub: Your 30-Day Free Trial Started',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#064e3b;">Free Trial Activated 🎁</h2>
                        <p style="color:#374151; margin:0 0 12px;">Hi,</p>
                        <p style="color:#374151; margin:0 0 12px;">Your <strong>30-day free trial</strong> for <strong>${data?.name || 'your store'}</strong> has been activated. You now have full access to all premium features of ShifaHub.</p>
                        <p style="color:#374151; font-weight:600;">Trial Expiry: ${new Date(data?.endDate || Date.now()).toDateString()}</p>
                        <p style="color:#374151;">Digitize your store, manage inventory, and track sales with ease.</p>
                        <div style="margin-top:14px">${button('https://app.shifahub.pk/dashboard', 'Explore Dashboard', '#10b981')}</div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        trial_reminder: {
            subject: `ShifaHub Alert: Your Free Trial expires in ${data?.daysLeft} days`,
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#b45309;">Trial Expiry Notice ⏳</h2>
                        <p style="color:#374151; margin:0 0 12px;">Your free trial for <strong>${data?.storeName || 'your pharmacy'}</strong> is coming to an end in <strong>${data?.daysLeft} days</strong>.</p>
                        <p style="color:#374151; margin:0 0 12px; font-style:italic; border-left:4px solid #f59e0b; padding-left:12px; background:#fffbeb;">${data?.message || ''}</p>
                        <p style="color:#374151;">To ensure uninterrupted access to your data and services, please choose a plan and upgrade before the trial ends.</p>
                        <div style="margin-top:20px">${button('https://app.shifahub.pk/subscription', 'Upgrade Now', '#2563eb')}</div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        trial_ended: {
            subject: 'Important: Your ShifaHub Free Trial has Ended',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#b91c1c;">Free Trial Ended 🛑</h2>
                        <p style="color:#374151; margin:0 0 12px;">Your 30-day free trial has expired. To keep using ShifaHub and access your store data, please select a subscription plan.</p>
                        <p style="color:#374151;">Don't worry, your data is safe. Simply upgrade to pick up right where you left off.</p>
                        <div style="margin-top:20px">${button('https://app.shifahub.pk/subscription', 'Upgrade to Premium', '#2563eb')}</div>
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
                        <div style="margin-top:14px">${button(data.resetUrl || '#', 'Reset Password')}</div>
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
        },
        support_reply: {
            subject: `Re: ${data.originalSubject || 'Your Inquiry'}`,
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <h2 style="margin:0 0 8px; color:#0f172a;">Support Reply</h2>
                        <p style="color:#374151; margin:0 0 16px;">Hi ${data.name || ''},</p>
                        <div style="color:#111; font-size:15px; border-left:4px solid #2e659a; padding-left:16px; margin-bottom:24px; line-height:1.6;">
                            ${data.replyText || ''}
                        </div>
                        <div style="background:#f8fafc; border-radius:10px; padding:20px; border:1px solid #eef2f6;">
                            <p style="margin:0 0 10px; font-size:12px; font-weight:700; color:#64748b; text-transform:uppercase; tracking:0.05em;">Original Message (${new Date(data.date || Date.now()).toLocaleDateString()})</p>
                            <p style="margin:0; font-size:14px; color:#475569; font-style:italic; line-height:1.5;">"${data.originalMessage || ''}"</p>
                        </div>
                        <p style="margin:24px 0 0; color:#374151;">If you have any further questions, simply reply to this email or visit our dashboard.</p>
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
