import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import Medicine from '../models/Medicine.js';
import Sale from '../models/Sale.js';
import Customer from '../models/Customer.js';
import CustomerLedger from '../models/CustomerLedger.js';
import AuditLog from '../models/AuditLog.js';
import Expense from '../models/Expense.js';
import Supplier from '../models/Supplier.js';
import SupplierLedger from '../models/SupplierLedger.js';
import Purchase from '../models/Purchase.js';
import Return from '../models/Return.js';
import Notification from '../models/Notification.js';
import { logAudit } from '../services/auditService.js';
import { backupStoreData } from '../services/backupService.js';

const BACKUP_DIR = path.join(path.resolve(), 'backups');

// ✅ List Backups for the Store
export const listBackups = async (req, res) => {
    const storeId = req.storeId;
    const storeDir = path.join(BACKUP_DIR, storeId.toString());

    try {
        if (!fs.existsSync(storeDir)) {
            return res.json({ backups: [] });
        }

        const files = fs.readdirSync(storeDir)
            .filter(f => f.endsWith('.json.gz'))
            .map(file => {
                const filePath = path.join(storeDir, file);
                const stats = fs.statSync(filePath);

                // Try to read metadata from .meta.json
                let metadata = null;
                const metaPath = `${filePath}.meta.json`;
                if (fs.existsSync(metaPath)) {
                    try {
                        metadata = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
                    } catch (e) {
                        console.error('Failed to parse metadata for:', file);
                    }
                }

                return {
                    fileName: file,
                    size: stats.size,
                    createdAt: stats.mtime,
                    metadata
                };
            })
            .sort((a, b) => b.createdAt - a.createdAt);

        res.json({ backups: files });
    } catch (err) {
        console.error('List Backups Error:', err.message);
        res.status(500).json({ msg: 'Failed to retrieve backups' });
    }
};

// ✅ Create Manual Backup
export const createManualBackup = async (req, res) => {
    try {
        const result = await backupStoreData(req.storeId, req.user.id, 'MANUAL');
        if (result.success) {
            res.json({ msg: 'Manual backup created successfully', fileName: result.fileName });
        } else {
            res.status(500).json({ msg: 'Backup creation failed', error: result.error });
        }
    } catch (err) {
        console.error('Manual Backup Error:', err.message);
        res.status(500).json({ msg: 'Server error during backup' });
    }
};

// ✅ Download Backup File
export const downloadBackup = async (req, res) => {
    const { fileName } = req.params;
    const storeId = req.storeId;
    const filePath = path.join(BACKUP_DIR, storeId.toString(), fileName);

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ msg: 'Backup file not found' });
    }

    try {
        res.download(filePath, fileName);
    } catch (err) {
        console.error('Download Backup Error:', err.message);
        res.status(500).json({ msg: 'Failed to download backup' });
    }
};

// ✅ Restore Data from Backup (DANGER ZONE)
export const restoreBackup = async (req, res) => {
    const { fileName } = req.body;
    const storeId = req.storeId;
    const filePath = path.join(BACKUP_DIR, storeId.toString(), fileName);

    if (!fileName || !fs.existsSync(filePath)) {
        return res.status(404).json({ msg: 'Backup file not found' });
    }

    try {
        // 0. CREATE PRE-RESTORE SAFETY SNAPSHOT (Batch 1 Feature)
        console.log(`🛡️ Creating safety snapshot for Store ${storeId} before restore...`);
        const snapshot = await backupStoreData(storeId, req.user.id, 'PRE_RESTORE');
        if (!snapshot.success) {
            return res.status(500).json({ msg: 'Failed to create safety snapshot. Restoration aborted to prevent data loss.' });
        }

        // 1. Read and Decompress
        const compressed = fs.readFileSync(filePath);
        const buffer = zlib.gunzipSync(compressed);
        const payload = JSON.parse(buffer.toString());

        // 2. Integrity Check
        const { metadata, data } = payload;

        if (metadata.storeId.toString() !== storeId.toString()) {
            return res.status(403).json({ msg: 'Unauthorized backup source. This backup belongs to another store.' });
        }

        console.log(`⚠️ RESTORE STARTED: Store ${storeId} using ${fileName}`);

        // 3. Clear Current Data (Atomic-like within collections)
        const filter = { storeId };

        await Promise.all([
            Medicine.deleteMany(filter),
            Sale.deleteMany(filter),
            Customer.deleteMany(filter),
            CustomerLedger.deleteMany(filter),
            AuditLog.deleteMany(filter),
            Expense.deleteMany(filter),
            Supplier.deleteMany(filter),
            SupplierLedger.deleteMany(filter),
            Purchase.deleteMany(filter),
            Return.deleteMany(filter),
            Notification.deleteMany(filter)
        ]);

        // 4. Re-insert Data
        if (data.medicines?.length) await Medicine.insertMany(data.medicines);
        if (data.sales?.length) await Sale.insertMany(data.sales);
        if (data.customers?.length) await Customer.insertMany(data.customers);
        if (data.ledger?.length) await CustomerLedger.insertMany(data.ledger);
        if (data.auditLogs?.length) await AuditLog.insertMany(data.auditLogs);
        if (data.expenses?.length) await Expense.insertMany(data.expenses);
        if (data.suppliers?.length) await Supplier.insertMany(data.suppliers);
        if (data.supplierLedger?.length) await SupplierLedger.insertMany(data.supplierLedger);
        if (data.purchases?.length) await Purchase.insertMany(data.purchases);
        if (data.returns?.length) await Return.insertMany(data.returns);
        if (data.notifications?.length) await Notification.insertMany(data.notifications);

        // 5. Final Audit Log (The only log that survives the wipe!)
        await logAudit({
            storeId,
            staffId: req.user.id,
            action: 'DATA_RESTORED',
            details: `FULL SYSTEM RESTORE performed using backup: ${fileName}`,
            metadata: { fileName, restoreDate: new Date() },
            req
        });

        res.json({ msg: 'Data restored successfully. Please refresh your browser.' });
    } catch (err) {
        console.error('Restore Error:', err.message);
        res.status(500).json({ msg: 'Critical Failure during restoration' });
    }
};

// ✅ Delete Backup File
export const deleteBackup = async (req, res) => {
    const { fileName } = req.params;
    const storeId = req.storeId;
    const filePath = path.join(BACKUP_DIR, storeId.toString(), fileName);
    const metaPath = `${filePath}.meta.json`;

    try {
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ msg: 'Backup file not found' });
        }

        // Delete the backup file
        fs.unlinkSync(filePath);

        // Delete metadata if it exists
        if (fs.existsSync(metaPath)) {
            fs.unlinkSync(metaPath);
        }

        await logAudit({
            storeId,
            staffId: req.user.id,
            action: 'BACKUP_DELETED',
            details: `Deleted backup file: ${fileName}`,
            metadata: { fileName },
            req
        });

        res.json({ msg: 'Backup deleted successfully' });
    } catch (err) {
        console.error('Delete Backup Error:', err.message);
        res.status(500).json({ msg: 'Failed to delete backup' });
    }
};

// ✅ Verify Backup Integrity
export const verifyBackupIntegrity = async (req, res) => {
    const { fileName } = req.params;
    const storeId = req.storeId;
    const filePath = path.join(BACKUP_DIR, storeId.toString(), fileName);

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ msg: 'Backup file not found' });
    }

    try {
        const compressed = fs.readFileSync(filePath);
        const buffer = zlib.gunzipSync(compressed);
        const payload = JSON.parse(buffer.toString());

        const { metadata } = payload;
        const storedHash = metadata.hash;

        if (!storedHash) {
            return res.json({ status: 'unknown', msg: 'No integrity hash found in metadata.' });
        }

        // Calculate current hash (excluding the hash field itself from payload if it was added there)
        // Note: In backupService, we added hash to payload.metadata.hash before stringifying the WHOLE payload.
        // Wait, if we added it to the payload itself, stringifying it again will change the hash.
        // Let's re-examine backupService logic.

        // Correct logic: The hash should be of the data part, or the hash should be removed before verification.
        const verificationPayload = JSON.parse(JSON.stringify(payload));
        delete verificationPayload.metadata.hash;

        const currentHash = crypto.createHash('sha256').update(JSON.stringify(verificationPayload)).digest('hex');

        if (currentHash === storedHash) {
            res.json({ status: 'valid', msg: 'Integrity verified. File is authentic.' });
        } else {
            res.status(400).json({ status: 'invalid', msg: 'Integrity check failed! This backup may be corrupted or tampered with.' });
        }
    } catch (err) {
        console.error('Verify Integrity Error:', err.message);
        res.status(500).json({ msg: 'Integrity verification failed' });
    }
};

// ✅ Upload External Backup
export const uploadBackup = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ msg: 'No backup file uploaded' });
        }

        const storeId = req.storeId;
        const tempPath = req.file.path;
        const originalName = req.file.originalname;

        // Ensure destination directory exists
        const storeDir = path.join(BACKUP_DIR, storeId.toString());
        if (!fs.existsSync(storeDir)) {
            fs.mkdirSync(storeDir, { recursive: true });
        }

        // New name to prevent collisions and maintain format
        const timestamp = new Date().getTime();
        const fileName = `backup-imported-${timestamp}.json.gz`;
        const finalPath = path.join(storeDir, fileName);

        // Move file
        fs.renameSync(tempPath, finalPath);

        // Extract metadata for the .meta.json file
        const compressed = fs.readFileSync(finalPath);
        const buffer = zlib.gunzipSync(compressed);
        const payload = JSON.parse(buffer.toString());

        const metaPath = `${finalPath}.meta.json`;
        fs.writeFileSync(metaPath, JSON.stringify(payload.metadata));

        await logAudit({
            storeId,
            staffId: req.user.id,
            action: 'BACKUP_IMPORTED',
            details: `Imported external backup file: ${originalName} as ${fileName}`,
            metadata: { originalName, fileName },
            req
        });

        res.json({ msg: 'External backup imported successfully', fileName });
    } catch (err) {
        console.error('Upload Backup Error:', err.message);
        res.status(500).json({ msg: 'Failed to import backup' });
    }
};

// ✅ Compare Two Backups
export const compareBackups = async (req, res) => {
    const { fileA, fileB } = req.body;
    const storeId = req.storeId;
    const pathA = path.join(BACKUP_DIR, storeId.toString(), fileA);
    const pathB = path.join(BACKUP_DIR, storeId.toString(), fileB);

    try {
        if (!fs.existsSync(pathA) || !fs.existsSync(pathB)) {
            return res.status(404).json({ msg: 'One or both backup files not found' });
        }

        const readMeta = (filePath) => {
            const metaPath = `${filePath}.meta.json`;
            if (fs.existsSync(metaPath)) {
                return JSON.parse(fs.readFileSync(metaPath, 'utf8'));
            }
            // Fallback to reading the full file if meta is missing
            const compressed = fs.readFileSync(filePath);
            const buffer = zlib.gunzipSync(compressed);
            return JSON.parse(buffer.toString()).metadata;
        };

        const metaA = readMeta(pathA);
        const metaB = readMeta(pathB);

        const diff = {
            medicines: (metaA.counts?.medicines || 0) - (metaB.counts?.medicines || 0),
            sales: (metaA.counts?.sales || 0) - (metaB.counts?.sales || 0),
            customers: (metaA.counts?.customers || 0) - (metaB.counts?.customers || 0),
            expenses: (metaA.counts?.expenses || 0) - (metaB.counts?.expenses || 0),
            dateDiff: new Date(metaA.backupDate) - new Date(metaB.backupDate)
        };

        res.json({ fileA: metaA, fileB: metaB, diff });
    } catch (err) {
        console.error('Compare Backups Error:', err.message);
        res.status(500).json({ msg: 'Failed to compare backups' });
    }
};
