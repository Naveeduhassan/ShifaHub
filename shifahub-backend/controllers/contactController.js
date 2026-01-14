import ContactMessage from '../models/ContactMessage.js';
import User from '../models/User.js';
import { sendEmail, getTemplate } from '../services/emailService.js';
import { createNotification } from '../services/notificationService.js';

// Public: Submit contact form
export const submitContactForm = async (req, res) => {
    const { name, email, subject, message, phone } = req.body;

    if (!name || !email || !message) {
        return res.status(400).json({ msg: 'Please provide name, email, and message' });
    }

    try {
        // 1. Save to Database
        const newMessage = new ContactMessage({
            name,
            email,
            phone,
            subject: subject || 'General Inquiry',
            message
        });
        await newMessage.save();

        // 2. Send Email to Admin(s)
        const superAdmins = await User.find({ role: 'superAdmin' });
        const adminEmails = superAdmins.map(sa => sa.email).filter(e => !!e);

        // Default admin email if no superAdmins found with emails
        if (adminEmails.length === 0) {
            adminEmails.push('naveedulhassan048@gmail.com');
        }

        const adminTemplate = getTemplate('info', {
            title: `New Contact Request: ${subject || 'General Inquiry'}`,
            message: `
        <strong>From:</strong> ${name} <br/>
        <strong>Email:</strong> ${email} <br/>
        <strong>Phone:</strong> ${phone || 'N/A'} <br/><br/>
        <strong>Message:</strong><br/>
        ${message}
      `
        });

        for (const adminEmail of adminEmails) {
            await sendEmail(adminEmail, `[ShifaHub Support] ${subject || 'New Message'}`, message, adminTemplate.html);
        }

        // 3. Send Confirmation Email to User
        const userTemplate = getTemplate('info', {
            title: 'We received your message!',
            message: `Hello ${name},<br/><br/>Thank you for contacting ShifaHub. We have received your message regarding "${subject || 'General Inquiry'}" and will get back to you within 24 hours.<br/><br/>Regards,<br/>Team ShifaHub`
        });

        await sendEmail(email, 'ShifaHub: Message Received', 'We have received your message.', userTemplate.html);

        // 4. Create Notification for Super Admin in dashboard
        await createNotification({
            role: 'superAdmin',
            type: 'info',
            title: 'New Contact Form Submission',
            message: `${name} has sent a new message: "${subject || 'General Inquiry'}". Check your email or Contact Inbox for details.`,
            sendEmail: false
        });

        res.json({ msg: 'Message sent successfully', id: newMessage._id });
    } catch (err) {
        console.error('Submit Contact Form Error:', err.message);
        res.status(500).json({ msg: 'Failed to send message. Please try again later.' });
    }
};

// Super Admin: Get all messages
export const getAllMessages = async (req, res) => {
    try {
        const messages = await ContactMessage.find().sort({ createdAt: -1 });
        res.json(messages);
    } catch (err) {
        console.error('Get All Messages Error:', err.message);
        res.status(500).send('Server Error');
    }
};

// Super Admin: Reply to message
export const replyToMessage = async (req, res) => {
    const { id } = req.params;
    const { replyText } = req.body;

    if (!replyText) {
        return res.status(400).json({ msg: 'Reply text is required' });
    }

    try {
        const message = await ContactMessage.findById(id);
        if (!message) return res.status(404).json({ msg: 'Message not found' });

        // Send email to user
        const templateData = {
            name: message.name,
            replyText,
            originalSubject: message.subject,
            originalMessage: message.message,
            date: message.createdAt
        };

        const template = getTemplate('support_reply', templateData);
        await sendEmail(message.email, template.subject, replyText, template.html);

        // Update status and save reply
        message.replyText = replyText;
        message.status = 'replied';
        await message.save();

        res.json({ msg: 'Reply sent successfully', message });
    } catch (err) {
        console.error('Reply to Message Error:', err.message);
        res.status(500).send('Server Error');
    }
};

// Super Admin: Delete message
export const deleteMessage = async (req, res) => {
    try {
        const message = await ContactMessage.findById(req.params.id);
        if (!message) return res.status(404).json({ msg: 'Message not found' });

        await ContactMessage.findByIdAndDelete(req.params.id);
        res.json({ msg: 'Message deleted successfully' });
    } catch (err) {
        console.error('Delete Message Error:', err.message);
        res.status(500).send('Server Error');
    }
};
