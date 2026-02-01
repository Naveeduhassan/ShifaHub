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
                const stats = fs.statSync(path.join(storeDir, file));
                return {
                    fileName: file,
                    size: stats.size,
                    createdAt: stats.mtime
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
