// services/emailService.js
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Create a transporter using SMTP
// NOTE: User needs to provide EMAIL_USER and EMAIL_PASS in .env
// For development, you can use Mailtrap or a similar service.
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

export const sendEmail = async (to, subject, text, html) => {
    try {
        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            console.warn('⚠️ Email credentials not found in .env. Skipping email...');
            return;
        }

        const info = await transporter.sendMail({
            from: `"ShifaHub Alerts" <${process.env.EMAIL_USER}>`,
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
    // Basic dynamic templates
    const t = (type || '').toString().replace(/[-\s]/g, '_');
    switch (t) {
        case 'expiry':
            return {
                subject: `ShifaHub Alert: Medicine Expiry Warning`,
                html: `
                    <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee;">
                        <h2 style="color: #d9534f;">Medicine Expiry Alert</h2>
                        <p>Hello,</p>
                        <p>Several medicines in your store are expiring soon.</p>
                        <p><strong>Message:</strong> ${data.message}</p>
                        <a href="https://app.shifahub.pk/inventory?filter=expiring" style="background: #0275d8; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Inventory</a>
                        <p style="margin-top: 20px; color: #888;">ShifaHub - Smart Medical Store Management</p>
                    </div>
                `
            };
        case 'low_stock':
        case 'low-stock':
            return {
                subject: `ShifaHub Alert: Low Stock Warning`,
                html: `
                    <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee;">
                        <h2 style="color: #f0ad4e;">Low Stock Alert</h2>
                        <p>Hello,</p>
                        <p>Items in your store are below their minimum stock level.</p>
                        <p><strong>Message:</strong> ${data.message}</p>
                        <a href="https://app.shifahub.pk/dashboard/medicines" style="background: #0275d8; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Check Stock</a>
                        <p style="margin-top: 20px; color: #888;">ShifaHub - Smart Medical Store Management</p>
                    </div>
                `
            };
        case 'subscription_expiring':
        case 'subscription_expiring':
        case 'subscription-expiring':
            return {
                subject: `ShifaHub Alert: Subscription Expiring Soon`,
                html: `
                    <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee;">
                        <h2 style="color: #f0ad4e;">Subscription Expiry Alert</h2>
                        <p>Hello,</p>
                        <p>Your subscription is expiring soon. Renew now to avoid service interruption.</p>
                        <p><strong>Message:</strong> ${data.message}</p>
                        <a href="https://app.shifahub.pk/subscription" style="background: #5cb85c; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Renew Now</a>
                        <p style="margin-top: 20px; color: #888;">ShifaHub - Smart Medical Store Management</p>
                    </div>
                `
            };
        case 'out_of_stock':
        case 'out-of-stock':
            return {
                subject: `ShifaHub Alert: Out of Stock`,
                html: `
                    <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee;">
                        <h2 style="color: #d9534f;">Out of Stock Alert</h2>
                        <p>Hello,</p>
                        <p>The following item(s) are out of stock:</p>
                        <p><strong>Message:</strong> ${data.message}</p>
                        <a href="https://app.shifahub.pk/dashboard/medicines" style="background: #0275d8; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Check Stock</a>
                        <p style="margin-top: 20px; color: #888;">ShifaHub - Smart Medical Store Management</p>
                    </div>
                `
            };
        case 'welcome':
            return {
                subject: `Welcome to ShifaHub`,
                html: `
                    <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee;">
                        <h2 style="color: #2b8a3e;">Welcome to ShifaHub</h2>
                        <p>Hi ${data?.message?.split(' ')[1] || ''},</p>
                        <p>Thank you for joining ShifaHub. Your account is ready — log in to access your dashboard and start managing your store.</p>
                        <a href="https://app.shifahub.pk/login" style="background: #0275d8; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Go to Dashboard</a>
                        <p style="margin-top: 20px; color: #888;">ShifaHub - Smart Medical Store Management</p>
                    </div>
                `
            };
        default:
            return {
                subject: data.title || 'ShifaHub Notification',
                html: `<p>${data.message}</p>`
            };
    }
};
