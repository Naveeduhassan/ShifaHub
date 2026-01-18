// routes/logoUpload.js
import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import auth from '../middleware/auth.js';
import tenant from '../middleware/tenant.js';
import checkPermission from '../middleware/checkPermission.js';
import Store from '../models/Store.js';

const router = Router();

// Ensure uploads/logos directory exists
const uploadDir = 'uploads/logos/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'logo-' + req.storeId + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|svg|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
        cb(null, true);
    } else {
        cb(new Error('Only images are allowed (jpeg, jpg, png, svg, webp)'));
    }
};

const upload = multer({
    storage: storage,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit for logos
    fileFilter: fileFilter
});

// ✅ POST /api/store/upload-logo
router.post('/upload-logo', auth, tenant, checkPermission('owner'), upload.single('logo'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ msg: 'No file uploaded' });
        }

        const logoUrl = `/uploads/logos/${req.file.filename}`;

        // Update store with new logo URL
        await Store.findByIdAndUpdate(req.storeId, { logoUrl });

        res.json({
            msg: 'Logo uploaded successfully',
            logoUrl
        });
    } catch (err) {
        console.error('Logo Upload Error:', err);
        res.status(500).json({ msg: 'Server error during upload' });
    }
});

export default router;
