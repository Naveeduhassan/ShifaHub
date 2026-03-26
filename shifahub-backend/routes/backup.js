import express from 'express';
import { listBackups, restoreBackup, createManualBackup, downloadBackup, deleteBackup, verifyBackupIntegrity, uploadBackup, compareBackups } from '../controllers/backupController.js';
import auth from '../middleware/auth.js';
import tenant from '../middleware/tenant.js';
import checkPermission from '../middleware/checkPermission.js';
import { maintenanceCheck } from '../middleware/maintenance.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Multer Configuration for Backups
const uploadDir = 'uploads/temp/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'upload-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB Max
    fileFilter: (req, file, cb) => {
        if (file.originalname.endsWith('.json.gz')) {
            cb(null, true);
        } else {
            cb(new Error('Only ShifaHub Backup files (.json.gz) are allowed'));
        }
    }
});

router.use(auth, tenant, maintenanceCheck);

// Only owners or staff with 'delete_records' can manage backups
router.get('/', checkPermission(['manage_staff', 'delete_records']), listBackups);
router.post('/create', checkPermission(['manage_staff']), createManualBackup); // ✅ Manual Backup Route
router.get('/download/:fileName', checkPermission(['manage_staff']), downloadBackup); // ✅ Download Route
router.get('/verify/:fileName', checkPermission(['manage_staff']), verifyBackupIntegrity); // ✅ Integrity Route
router.post('/upload', checkPermission(['manage_staff']), upload.single('backup'), uploadBackup); // ✅ Import Route
router.post('/compare', checkPermission(['manage_staff']), compareBackups); // ✅ Comparison Route
router.post('/restore', checkPermission(['delete_records']), restoreBackup);
router.delete('/:fileName', checkPermission(['delete_records']), deleteBackup);

export default router;
