import { Router } from 'express';
import {
    getFAQs,
    createFAQ,
    getHelpArticles,
    createHelpArticle,
    updateHelpArticle,
    deleteHelpArticle,
    getAdminArticles,
    submitFeatureRequest,
    getMyFeatureRequests,
    submitSupportTicket,
    updateFAQ,
    deleteFAQ
} from '../controllers/helpController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

// Public / Authenticated Routes
router.get('/faqs', getFAQs);
router.get('/articles', protect, getHelpArticles);

// Feature Requests (Authenticated Store Owners)
router.post('/feature-requests', protect, authorize('owner'), submitFeatureRequest);
router.get('/feature-requests/me', protect, authorize('owner'), getMyFeatureRequests);
router.post('/support-ticket', protect, submitSupportTicket);

// Admin Only (For seeding/management)
router.get('/admin/articles', protect, authorize('superAdmin'), getAdminArticles);
router.post('/faqs', protect, authorize('superAdmin'), createFAQ);
router.put('/faqs/:id', protect, authorize('superAdmin'), updateFAQ);
router.delete('/faqs/:id', protect, authorize('superAdmin'), deleteFAQ);

router.post('/articles', protect, authorize('superAdmin'), createHelpArticle);
router.put('/articles/:id', protect, authorize('superAdmin'), updateHelpArticle);
router.delete('/articles/:id', protect, authorize('superAdmin'), deleteHelpArticle);

export default router;
