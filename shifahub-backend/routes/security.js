// routes/security.js
import express from 'express';
import {
    getSecurityOverview,
    getRecentAnomalies,
    getBlacklist,
    unblockIP,
    blockIP,
    resolveAnomaly
} from '../controllers/securityController.js';


import auth from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';

const router = express.Router();

// All security routes are RESTRICTED to Super Admins
router.use(auth);
router.use((req, res, next) => {
    if (req.user.role !== 'superAdmin') {
        return res.status(403).json({ msg: 'Access denied. Super Admin only.' });
    }
    next();
});

router.get('/overview', getSecurityOverview);
router.get('/anomalies', getRecentAnomalies);
router.get('/blacklist', getBlacklist);
router.post('/blacklist', blockIP);
router.delete('/blacklist/:ip', unblockIP);
router.patch('/anomalies/:id/resolve', resolveAnomaly);


export default router;
