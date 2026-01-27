import cron from 'node-cron';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';
import mongoose from 'mongoose';
import Store from '../models/Store.js';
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

const BACKUP_DIR = path.join(path.resolve(), 'backups');

/**
 * Perform a compressed and hashed backup for a specific store.
 * @param {string} storeId - The ID of the store.
 * @param {string} storeName - Human readable name.
 * @returns {Promise<Object>} - Backup metadata.
 */
const backupStoreData = async (storeId, storeName) => {
    try {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const storeDir = path.join(BACKUP_DIR, storeId.toString());

        if (!fs.existsSync(storeDir)) {
            fs.mkdirSync(storeDir, { recursive: true });
        }

        // 1. Fetch Data
        const payload = {
            metadata: {
                storeId,
                storeName,
                backupDate: new Date(),
                version: '3.0 (Total Field - Weekly)'
            },
            data: {
                medicines: await Medicine.find({ storeId }),
                sales: await Sale.find({ storeId }),
                customers: await Customer.find({ storeId }),
                ledger: await CustomerLedger.find({ storeId }),
                auditLogs: await AuditLog.find({ storeId }),
                expenses: await Expense.find({ storeId }),
                suppliers: await Supplier.find({ storeId }),
                supplierLedger: await SupplierLedger.find({ storeId }),
                purchases: await Purchase.find({ storeId }),
                returns: await Return.find({ storeId }),
                notifications: await Notification.find({ storeId })
            }
        };

        const jsonString = JSON.stringify(payload);

        // 2. Integrity Hash (SHA-256)
        const hash = crypto.createHash('sha256').update(jsonString).digest('hex');
        payload.metadata.hash = hash;

        // 3. Compress Data (Gzip)
        const buffer = Buffer.from(JSON.stringify(payload));
        const compressed = zlib.gzipSync(buffer);

        const fileName = `backup-${timestamp}.json.gz`;
        const filePath = path.join(storeDir, fileName);

        fs.writeFileSync(filePath, compressed);

        // 4. Cleanup old backups (Keep last 5)
        const files = fs.readdirSync(storeDir)
            .filter(f => f.endsWith('.json.gz'))
            .sort((a, b) => fs.statSync(path.join(storeDir, b)).mtime - fs.statSync(path.join(storeDir, a)).mtime);

        if (files.length > 5) {
            files.slice(5).forEach(f => fs.unlinkSync(path.join(storeDir, f)));
        }

        // 5. Log to Audit Trail
        // We find the owner to assign the log (or use SYSTEM)
        const store = await Store.findById(storeId);
        await logAudit({
            storeId,
            staffId: store?.ownerId,
            action: 'BACKUP_CREATED',
            details: `Weekly backup successfully created: ${fileName}`,
            metadata: { fileName, size: compressed.length, hash }
        });

        return { success: true, fileName };
    } catch (err) {
        console.error(`[PRO BACKUP] Failed for ${storeName}:`, err.message);
        return { success: false, error: err.message };
    }
};

/**
 * Global Weekly Backup Job.
 */
export const runWeeklyBackup = async () => {
    console.log('📦 Starting Weekly Backup Job...');

    if (mongoose.connection.readyState !== 1) {
        console.error('❌ Backup job skipped: Database not connected.');
        return;
    }

    try {
        const stores = await Store.find({ isActive: true });
        let successCount = 0;

        for (const store of stores) {
            const result = await backupStoreData(store._id, store.name);
            if (result.success) successCount++;
        }

        console.log(`✅ Weekly Backup completed: ${successCount}/${stores.length} stores backed up.`);
    } catch (err) {
        console.error('❌ Global Backup Job failed:', err.message);
    }
};

export const startBackupCron = () => {
    // 🚀 Professional Schedule: Every Sunday at 3:00 AM
    cron.schedule('0 3 * * 0', async () => {
        await runWeeklyBackup();
    });

    // Option to run a manual trigger (internal helper)
    // runWeeklyBackup(); 

    console.log('✅ Cron job started: Weekly Compressed Backups (Sundays at 3 AM)');
};
