// services/emailService.js
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Create a transporter using SMTP
const emailUser = (process.env.EMAIL_USER || '').trim();
const emailPass = (process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD || '').trim();
const emailHost = (process.env.EMAIL_HOST || 'smtp.gmail.com').trim();
const emailPort = parseInt((process.env.EMAIL_PORT || '587').trim(), 10);
const emailSecure = (process.env.EMAIL_SECURE || '').trim() === 'true' || emailPort === 465;

// Initialize transporter
let transporterConfig = {
    pool: true, // Use pooling for better performance in loops (cron jobs)
    maxConnections: 5,
    maxMessages: 100,
    rateDelta: 1000,
    rateLimit: 5, // 5 messages per second
    socketTimeout: 30000, // 30 seconds
    connectionTimeout: 30000,
};

if (emailHost.includes('gmail.com')) {
    transporterConfig = {
        ...transporterConfig,
        service: 'gmail',
        auth: {
            user: emailUser,
            pass: emailPass,
        },
    };
} else {
    transporterConfig = {
        ...transporterConfig,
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
            console.warn('⚠️ Email credentials not found in .env. Skipping email...');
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

/**
 * PRO Template Generator
 */
export const getTemplate = (type, data) => {
    const key = (type || '').toString().toLowerCase().replace(/[-\s]/g, '_');
    const lang = data.lang || 'en'; // 'en', 'ur', or 'both'

    // Design Tokens (Pro Palette)
    const colors = {
        primary: '#3b82f6',   // Blue 500
        emerald: '#10b981',   // Success
        amber: '#f59e0b',     // Warning
        rose: '#f43f5e',      // Critical
        slate: '#0f172a',     // Dark
        gray: '#64748b'       // Muted
    };

    const containerStyle = `
        background-color: #f8fafc;
        font-family: 'Inter', 'Noto Sans Arabic', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        padding: 40px 20px;
        color: #1e293b;
        margin: 0;
    `;

    const cardStyle = `
        max-width: 600px;
        margin: 0 auto;
        background: #ffffff;
        border-radius: 16px;
        overflow: hidden;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    `;

    const headerHtml = `
        <div style="background: ${colors.slate}; padding: 32px; text-align: center;">
            <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 800; letter-spacing: -0.025em;">Shifa<span style="color: ${colors.primary};">Hub</span></h1>
            <p style="margin: 4px 0 0; color: #94a3b8; font-size: 14px;">Smart Medical Store Management</p>
        </div>
    `;

    const footerHtml = `
        <div style="padding: 32px; text-align: center; background: #f1f5f9;">
            <p style="margin: 0; font-size: 12px; color: ${colors.gray};">
                © ${new Date().getFullYear()} ShifaHub Platform. All rights reserved.
            </p>
            <div style="margin-top: 16px;">
                <a href="https://shifahub.pk" style="color: ${colors.primary}; text-decoration: none; font-size: 12px; font-weight: 600;">Visit Dashboard</a>
                <span style="margin: 0 8px; color: #cbd5e1;">•</span>
                <a href="https://shifahub.pk/support" style="color: ${colors.primary}; text-decoration: none; font-size: 12px; font-weight: 600;">Support Center</a>
            </div>
        </div>
    `;

    const buttonHelper = (url, label, color = colors.primary) => `
        <div style="margin-top: 32px; text-align: center;">
            <a href="${url}" style="display: inline-block; padding: 14px 28px; border-radius: 8px; background: ${color}; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 15px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                ${label}
            </a>
        </div>
    `;

    const bilingualContent = (en, ur) => {
        if (lang === 'en') return `<p style="line-height: 1.6; color: ${colors.gray}; margin-bottom: 24px;">${en}</p>`;
        if (lang === 'ur') return `<p dir="rtl" style="line-height: 1.8; color: ${colors.gray}; margin-bottom: 24px; font-size: 18px; text-align: right;">${ur}</p>`;
        // Default to both
        return `
            <p style="line-height: 1.6; color: ${colors.gray}; margin-bottom: 12px;">${en}</p>
            <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 20px 0;">
            <p dir="rtl" style="line-height: 1.8; color: ${colors.gray}; margin-bottom: 24px; font-size: 18px; text-align: right;">${ur}</p>
        `;
    };

    const summaryTable = (items) => {
        if (!items || !items.length) return '';
        let rows = items.map(item => `
            <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px;">${item.name}</td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; text-align: right; font-weight: 600;">${item.value}</td>
            </tr>
        `).join('');
        return `
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                ${rows}
            </table>
        `;
    };

    const templates = {
        expiry: {
            subject: '🚨 Immediate Action: Medicine Expiry Notice',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <div style="padding: 32px;">
                            <div style="background: #fff1f2; color: ${colors.rose}; padding: 12px; border-radius: 8px; font-weight: 700; font-size: 14px; margin-bottom: 20px; text-align: center;">
                                EXPIRY ALERT
                            </div>
                            <h2 style="margin: 0 0 16px; font-size: 20px; color: ${colors.slate};">Inventory Expiry Alert</h2>
                            ${bilingualContent(
                'The following items are nearing their expiry. Please remove or discount them.',
                'درج ذیل ادویات کی میعاد ختم ہونے والی ہے۔ براہ کرم انہیں چیک کریں اور ضروری کارروائی کریں۔'
            )}
                            <div style="background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; font-family: monospace; font-size: 13px; color: ${colors.slate};">
                                ${data.message || ''}
                            </div>
                            ${buttonHelper('https://app.shifahub.pk/inventory?filter=expiringSoon', lang === 'ur' ? 'انوینٹری دیکھیں' : 'Manage Expiry', colors.rose)}
                        </div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        grace_period_started: {
            subject: '⭐ Subscription Alert: Grace Period Started',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <div style="padding: 32px;">
                            <div style="background: #fffbeb; color: ${colors.amber}; padding: 12px; border-radius: 8px; font-weight: 700; font-size: 14px; margin-bottom: 20px; text-align: center;">
                                GRACE PERIOD ACTIVE
                            </div>
                            <h2 style="margin: 0 0 16px; font-size: 20px; color: ${colors.slate};">Renew Your Subscription</h2>
                            ${bilingualContent(
                `Your subscription has expired, but we have started a **${data.gracePeriodDays || 7} day grace period** to keep your store running.`,
                `آپ کی سبسکرپشن ختم ہو گئی ہے، لیکن ہم نے آپ کے اسٹور کو جاری رکھنے کے لیے **${data.gracePeriodDays || 7} دن کی رعایت (Grace Period)** شروع کر دی ہے۔`
            )}
                            <div style="background: #f0f9ff; border-left: 4px solid ${colors.primary}; padding: 16px; margin: 24px 0; border-radius: 0 8px 8px 0;">
                                <p style="margin: 0; font-size: 14px; color: ${colors.slate}; font-weight: 600;">
                                    Deadline: ${data.deadline || '7 days from now'}
                                </p>
                            </div>
                            ${buttonHelper('https://app.shifahub.pk/subscription', lang === 'ur' ? 'ابھی ادائیگی کریں' : 'Renew Subscription', colors.primary)}
                        </div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        subscription_blocked: {
            subject: '❌ Access Restricted: Subscription Required',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <div style="padding: 32px; text-align: center;">
                            <div style="font-size: 48px; margin-bottom: 16px;">🚫</div>
                            <h2 style="margin: 0 0 16px; font-size: 20px; color: ${colors.slate};">Store Access Blocked</h2>
                            ${bilingualContent(
                'Your account has been restricted due to an expired subscription. Please pay to regain access to your data.',
                'سبسکرپشن ختم ہونے کی وجہ سے آپ کے اکاؤنٹ تک رسائی عارضی طور پر روک دی گئی ہے۔ براہ کرم رسائی بحال کرنے کے لیے ادائیگی کریں۔'
            )}
                            ${buttonHelper('https://app.shifahub.pk/subscription', lang === 'ur' ? 'تجدید کریں' : 'Unlock Dashboard', colors.rose)}
                        </div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        daily_report: {
            subject: `📊 Daily Business Summary: ${new Date().toLocaleDateString()}`,
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <div style="padding: 32px;">
                            <h2 style="margin: 0 0 8px; font-size: 20px; color: ${colors.slate};">Sales Performance</h2>
                            <p style="color: ${colors.gray}; font-size: 14px; margin-bottom: 24px;">Daily summary for your medical store.</p>
                            
                            <div style="background: ${colors.emerald}; padding: 24px; border-radius: 16px; text-align: center; color: #fff; margin-bottom: 24px;">
                                <p style="margin: 0; font-size: 14px; opacity: 0.9;">Total Revenue</p>
                                <h3 style="margin: 8px 0 0; font-size: 32px; font-weight: 800;">${data.revenue || '0'}</h3>
                                ${data.growth ? `<p style="margin: 8px 0 0; font-size: 13px; font-weight: 600; background: rgba(0,0,0,0.1); display: inline-block; padding: 4px 12px; border-radius: 12px;">${data.growth} vs yesterday</p>` : ''}
                            </div>

                            ${data.stats ? summaryTable(data.stats) : ''}

                            ${buttonHelper('https://app.shifahub.pk/reports/sales', lang === 'ur' ? 'تفصیلی رپورٹ' : 'View Full Analytics', colors.slate)}
                        </div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        trial_reminder: {
            subject: `🎁 Free Trial: ${data.daysLeft} days remaining`,
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <div style="padding: 32px; text-align: center;">
                            <div style="font-size: 48px; margin-bottom: 16px;">⏳</div>
                            <h2 style="margin: 0 0 12px; font-size: 20px; color: ${colors.slate};">Trial Period Ending</h2>
                            ${bilingualContent(
                `Your 30-day free trial ends in **${data.daysLeft} days**. Subscribe soon to maintain uninterrupted service.`,
                `آپ کا 30 دن کا ٹرائل ختم ہونے میں صرف **${data.daysLeft} دن** باقی ہیں۔ اپنی سروس جاری رکھنے کے لیے آج ہی رجسٹر ہوں۔`
            )}
                            ${buttonHelper('https://app.shifahub.pk/subscription', lang === 'ur' ? 'پلان منتخب کریں' : 'Explore Plans')}
                        </div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        otp: {
            subject: '🔐 Your Verification Code',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <div style="padding: 32px; text-align: center;">
                            <h2 style="margin: 0 0 12px; font-size: 20px; color: ${colors.slate};">Verify Identity</h2>
                            <p style="color: ${colors.gray}; margin-bottom: 24px;">Use the code below to complete your verification.</p>
                            <div style="background: #f1f5f9; padding: 24px; border-radius: 12px; font-size: 32px; font-weight: 800; letter-spacing: 4px; color: ${colors.primary};">
                                ${data.otp || '000000'}
                            </div>
                            <p style="margin-top: 24px; color: ${colors.gray}; font-size: 12px;">Valid for 10 minutes.</p>
                        </div>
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
                        <div style="padding: 32px;">
                            <h2 style="margin: 0 0 16px; font-size: 20px; color: ${colors.slate};">${data.title}</h2>
                            <p style="line-height: 1.6; color: ${colors.gray}; margin-bottom: 24px;">${data.message}</p>
                            ${data.actionUrl ? buttonHelper(data.actionUrl, data.actionLabel || 'View Details') : ''}
                        </div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        // ─── Security Templates ───
        suspicious_login: {
            subject: '🚨 Suspicious Login Detected on Your Account',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <div style="padding: 32px;">
                            <div style="background: #fff1f2; color: ${colors.rose}; padding: 12px; border-radius: 8px; font-weight: 700; font-size: 14px; margin-bottom: 20px; text-align: center;">
                                🛡️ SECURITY ALERT
                            </div>
                            <h2 style="margin: 0 0 16px; font-size: 20px; color: ${colors.slate};">New Login From Unrecognized Device</h2>
                            <p style="line-height: 1.6; color: ${colors.gray}; margin-bottom: 24px;">
                                Hi <strong>${data.name || 'User'}</strong>, we detected a login to your account from an unrecognized device or location.
                            </p>
                            <div style="background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 24px;">
                                <table style="width: 100%; font-size: 14px; color: ${colors.slate};">
                                    <tr><td style="padding: 6px 0; font-weight: 600;">📍 Location</td><td style="text-align: right;">${data.city || 'Unknown'}, ${data.country || 'Unknown'}</td></tr>
                                    <tr><td style="padding: 6px 0; font-weight: 600;">🌐 IP Address</td><td style="text-align: right;">${data.ip || 'Unknown'}</td></tr>
                                    <tr><td style="padding: 6px 0; font-weight: 600;">💻 Device</td><td style="text-align: right;">${data.device || 'Unknown'}</td></tr>
                                    <tr><td style="padding: 6px 0; font-weight: 600;">🕐 Time</td><td style="text-align: right;">${data.time || new Date().toLocaleString()}</td></tr>
                                </table>
                            </div>
                            <p style="line-height: 1.6; color: ${colors.rose}; font-weight: 600; margin-bottom: 24px;">
                                If this wasn't you, please reset your password immediately.
                            </p>
                            ${buttonHelper(process.env.FRONTEND_URL || 'https://app.shifahub.pk' + '/auth/forgot', 'Reset Password Now', colors.rose)}
                        </div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        account_locked: {
            subject: '🔒 Account Temporarily Locked',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <div style="padding: 32px; text-align: center;">
                            <div style="font-size: 48px; margin-bottom: 16px;">🔒</div>
                            <h2 style="margin: 0 0 16px; font-size: 20px; color: ${colors.slate};">Account Locked</h2>
                            <p style="line-height: 1.6; color: ${colors.gray}; margin-bottom: 24px;">
                                Hi <strong>${data.name || 'User'}</strong>, your account has been temporarily locked due to <strong>${data.attempts || 'multiple'}</strong> failed login attempts.
                            </p>
                            <div style="background: #fffbeb; border-left: 4px solid ${colors.amber}; padding: 16px; margin: 24px 0; border-radius: 0 8px 8px 0; text-align: left;">
                                <p style="margin: 0; font-size: 14px; color: ${colors.slate}; font-weight: 600;">
                                    ⏳ Your account will automatically unlock in <strong>${data.lockMinutes || 5} minutes</strong>.
                                </p>
                            </div>
                            <p style="color: ${colors.gray}; font-size: 13px;">
                                If you didn't attempt these logins, someone may be trying to access your account. Please reset your password.
                            </p>
                            ${buttonHelper(process.env.FRONTEND_URL || 'https://app.shifahub.pk' + '/auth/forgot', 'Reset Password', colors.amber)}
                        </div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        ip_blocked: {
            subject: '⛔ IP Address Auto-Blocked',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <div style="padding: 32px;">
                            <div style="background: #fef2f2; color: ${colors.rose}; padding: 12px; border-radius: 8px; font-weight: 700; font-size: 14px; margin-bottom: 20px; text-align: center;">
                                ⛔ IP AUTO-BLOCKED
                            </div>
                            <h2 style="margin: 0 0 16px; font-size: 20px; color: ${colors.slate};">Suspicious IP Blocked</h2>
                            <p style="line-height: 1.6; color: ${colors.gray}; margin-bottom: 24px;">${data.message || ''}</p>
                        </div>
                        ${footerHtml}
                    </div>
                </div>
            `
        },
        security_alert: {
            subject: data.title || '🛡️ ShifaHub Security Alert',
            html: `
                <div style="${containerStyle}">
                    <div style="${cardStyle}">
                        ${headerHtml}
                        <div style="padding: 32px;">
                            <div style="background: #fff1f2; color: ${colors.rose}; padding: 12px; border-radius: 8px; font-weight: 700; font-size: 14px; margin-bottom: 20px; text-align: center;">
                                🛡️ SECURITY ALERT
                            </div>
                            <h2 style="margin: 0 0 16px; font-size: 20px; color: ${colors.slate};">${data.title || 'Security Event'}</h2>
                            <div style="line-height: 1.6; color: ${colors.gray}; margin-bottom: 24px;">${data.message || ''}</div>
                        </div>
                        ${footerHtml}
                    </div>
                </div>
            `
        }
    };

    const map = {
        'low_stock': 'low_stock',
        'low-stock': 'low_stock',
        'grace-period-started': 'grace_period_started',
        'subscription-blocked': 'subscription_blocked',
        'suspicious-login': 'suspicious_login',
        'account-locked': 'account_locked',
        'ip-blocked': 'ip_blocked',
        'security-alert': 'security_alert'
    };

    const finalKey = map[key] || key;
    return templates[finalKey] || templates.info;
};

export default { sendEmail, getTemplate };
