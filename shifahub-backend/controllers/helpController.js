import FAQ from '../models/FAQ.js';
import HelpArticle from '../models/HelpArticle.js';
import CustomFeatureRequest from '../models/CustomFeatureRequest.js';
import ContactMessage from '../models/ContactMessage.js';
import { logAudit } from '../services/auditService.js';

// --- FAQ Controllers ---
export const getFAQs = async (req, res) => {
    try {
        const faqs = await FAQ.find({ isPublished: true }).sort('order');
        res.json(faqs);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const createFAQ = async (req, res) => {
    try {
        const faq = new FAQ(req.body);
        await faq.save();
        res.json(faq);
    } catch (err) {
        res.status(500).json({ msg: 'Failed to create FAQ' });
    }
};

// --- Help Article Controllers ---
export const getHelpArticles = async (req, res) => {
    try {
        const { audience } = req.query;
        const query = { isPublished: true };
        if (audience) query.audience = { $in: ['all', audience] };

        const articles = await HelpArticle.find(query).sort('order');
        res.json(articles);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// --- Feature Request Controllers ---
export const submitFeatureRequest = async (req, res) => {
    try {
        const { title, description, priority } = req.body;
        const storeId = req.user.storeId;

        if (!title || !description) {
            return res.status(400).json({ msg: 'Title and description are required' });
        }

        const request = new CustomFeatureRequest({
            storeId,
            title,
            description,
            priority: priority || 'medium'
        });

        await request.save();

        await logAudit({
            storeId,
            staffId: req.user.id,
            action: 'FEATURE_REQUEST_SUBMITTED',
            details: `Submitted feature request: ${title}`
        });

        res.json({ msg: 'Feature request submitted for evaluation!', request });
    } catch (err) {
        res.status(500).json({ msg: 'Failed to submit request' });
    }
};

export const getMyFeatureRequests = async (req, res) => {
    try {
        const requests = await CustomFeatureRequest.find({ storeId: req.user.storeId })
            .sort('-createdAt');
        res.json(requests);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};
// --- FAQ Admin CRUD ---
export const updateFAQ = async (req, res) => {
    try {
        const faq = await FAQ.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(faq);
    } catch (err) {
        res.status(500).json({ msg: 'Failed to update FAQ' });
    }
};

export const deleteFAQ = async (req, res) => {
    try {
        await FAQ.findByIdAndDelete(req.params.id);
        res.json({ msg: 'FAQ deleted' });
    } catch (err) {
        res.status(500).json({ msg: 'Failed to delete FAQ' });
    }
};

// --- Help Article Admin CRUD ---
export const createHelpArticle = async (req, res) => {
    try {
        const article = new HelpArticle(req.body);
        await article.save();
        res.json(article);
    } catch (err) {
        res.status(500).json({ msg: 'Failed to create article' });
    }
};

export const updateHelpArticle = async (req, res) => {
    try {
        const article = await HelpArticle.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(article);
    } catch (err) {
        res.status(500).json({ msg: 'Failed to update article' });
    }
};

export const deleteHelpArticle = async (req, res) => {
    try {
        await HelpArticle.findByIdAndDelete(req.params.id);
        res.json({ msg: 'Article deleted' });
    } catch (err) {
        res.status(500).json({ msg: 'Failed to delete article' });
    }
};

export const getAdminArticles = async (req, res) => {
    try {
        const articles = await HelpArticle.find().sort('-createdAt');
        res.json(articles);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

export const submitSupportTicket = async (req, res) => {
    try {
        const { subject, message, phone } = req.body;
        const ticket = new ContactMessage({
            name: req.user.name,
            email: req.user.email,
            phone: phone || '',
            subject: `[SUPPORT] ${subject || 'Support Request'}`,
            message
        });

        await ticket.save();

        await logAudit({
            storeId: req.user.storeId,
            staffId: req.user.id,
            action: 'SUPPORT_TICKET_SUBMITTED',
            details: `Submitted support ticket: ${subject}`
        });

        res.json({ msg: 'Your support request has been received. We will contact you soon!', ticket });
    } catch (err) {
        res.status(500).json({ msg: 'Failed to submit support request' });
    }
};
