// routes/logoUpload.js
import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import auth from '../middleware/auth.js';
import tenant from '../middleware/tenant.js';
import checkPermission from '../middleware/checkPermission.js';
import Store from '../models/Store.js';

import fileType from 'file-type';
const { fromBuffer } = fileType;
import { csrfProtectionCustom } from '../middleware/security.js';

const router = Router();

// Ensure uploads/logos directory exists
const uploadDir = 'uploads/logos/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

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
    storage: multer.memoryStorage(), // Use memory storage temporarily to check magic number
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: fileFilter
});

// ✅ POST /api/store/upload-logo
router.post('/upload-logo', auth, tenant, checkPermission('owner'), csrfProtectionCustom, upload.single('logo'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ msg: 'No file uploaded' });
        }

        // ─── Magic Number Check ───
        const type = await fromBuffer(req.file.buffer);
        const allowedMimes = ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp'];

        if (!type || !allowedMimes.includes(type.mime)) {
            return res.status(400).json({
                msg: 'Security Alert: File type mismatch. Actual content does not match image extension.'
            });
        }

        // Now save to disk manually since we used memoryStorage for checking
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const filename = 'logo-' + req.storeId + '-' + uniqueSuffix + '.' + type.ext;
        const fullPath = path.join('uploads/logos/', filename);

        fs.writeFileSync(fullPath, req.file.buffer);

        const logoUrl = `/uploads/logos/${filename}`;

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
