import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';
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
import Store from '../models/Store.js';
import { logAudit } from './auditService.js';
import { createNotification } from './notificationService.js';

const BACKUP_DIR = path.join(path.resolve(), 'backups');

/**
 * Perform a compressed and hashed backup for a specific store.
 * @param {string} storeId - The ID of the store.
 * @param {string} staffId - The ID of the staff/owner triggering the backup.
 * @param {string} triggerType - 'MANUAL' or 'SCHEDULED'.
 * @param {string} label - Optional nickname for the backup.
 * @returns {Promise<Object>} - Backup metadata.
 */
export const backupStoreData = async (storeId, staffId, triggerType = 'SCHEDULED', label = '') => {
    try {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const storeDir = path.join(BACKUP_DIR, storeId.toString());

        if (!fs.existsSync(storeDir)) {
            fs.mkdirSync(storeDir, { recursive: true });
        }

        const store = await Store.findById(storeId);
        if (!store) throw new Error('Store not found');

        // 1. Fetch Data
        const [
            medicines, sales, customers, ledger, auditLogs,
            expenses, suppliers, supplierLedger, purchases, returns, notifications
        ] = await Promise.all([
            Medicine.find({ storeId }),
            Sale.find({ storeId }),
            Customer.find({ storeId }),
            CustomerLedger.find({ storeId }),
            AuditLog.find({ storeId }),
            Expense.find({ storeId }),
            Supplier.find({ storeId }),
            SupplierLedger.find({ storeId }),
            Purchase.find({ storeId }),
            Return.find({ storeId }),
            Notification.find({ storeId })
        ]);

        const payload = {
            metadata: {
                storeId,
                storeName: store.name,
                backupDate: new Date(),
                trigger: triggerType,
                label,
                version: '3.2',
                counts: {
                    medicines: medicines.length,
                    sales: sales.length,
                    customers: customers.length,
                    ledger: ledger.length,
                    auditLogs: auditLogs.length,
                    expenses: expenses.length,
                    suppliers: suppliers.length,
                    supplierLedger: supplierLedger.length,
                    purchases: purchases.length,
                    returns: returns.length,
                    notifications: notifications.length
                }
            },
            data: {
                medicines,
                sales,
                customers,
                ledger,
                auditLogs,
                expenses,
                suppliers,
                supplierLedger,
                purchases,
                returns,
                notifications
            }
        };

        // 2. Integrity Hash (SHA-256)
        // We hash everything EXCEPT the hash field itself
        const hash = crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
        payload.metadata.hash = hash;

        // 3. Compress Data (Gzip)
        const finalJsonString = JSON.stringify(payload);
        const buffer = Buffer.from(finalJsonString);
        const compressed = zlib.gzipSync(buffer);

        const fileName = `backup-${triggerType.toLowerCase()}-${timestamp}.json.gz`;
        const filePath = path.join(storeDir, fileName);

        fs.writeFileSync(filePath, compressed);

        // 3.1 Save Metadata separately for fast preview (Performance optimization)
        const metaFileName = `${fileName}.meta.json`;
        fs.writeFileSync(path.join(storeDir, metaFileName), JSON.stringify(payload.metadata));

        // 4. Cleanup old backups (Keep last 10)
        const files = fs.readdirSync(storeDir)
            .filter(f => f.endsWith('.json.gz'))
            .sort((a, b) => fs.statSync(path.join(storeDir, b)).mtime - fs.statSync(path.join(storeDir, a)).mtime);

        if (files.length > 10) {
            files.slice(10).forEach(f => {
                try {
                    fs.unlinkSync(path.join(storeDir, f));
                    // Also delete metadata file
                    const mf = `${f}.meta.json`;
                    if (fs.existsSync(path.join(storeDir, mf))) {
                        fs.unlinkSync(path.join(storeDir, mf));
                    }
                } catch (e) {
                    console.error(`Failed to delete old backup: ${f}`, e.message);
                }
            });
        }

        // 4.1 Update Store Status (Batch 2 Feature)
        await Store.findByIdAndUpdate(storeId, {
            'backupSettings.lastBackupDate': new Date(),
            'backupSettings.lastBackupStatus': 'success'
        });

        // 4.2 Send Notification on Success if enabled
        if (store.backupSettings?.notifyOnSuccess) {
            await createNotification({
                storeId,
                recipientId: store.ownerId,
                role: 'owner',
                type: 'backup_status',
                title: 'Backup Successful',
                message: `Automated backup was successfully created: ${fileName}`,
                severity: 'info',
                sendEmail: true
            });
        }

        // 4.1 Trigger Proactive Notifications (at 8, 9, 10 backups)
        const currentCount = files.length;
        if (currentCount >= 8 && currentCount <= 11) {
            let severity = 'info';
            let title = 'Backup Reminder';
            let message = '';

            if (currentCount === 8) {
                message = 'Your oldest backup will be automatically deleted in 2 weeks. Please download important backups for long-term storage.';
            } else if (currentCount === 9) {
                severity = 'warning';
                title = 'Urgent: Backup Window Closing';
                message = 'Your oldest backup will be deleted next week. Download it now to avoid data loss.';
            } else if (currentCount >= 10) {
                severity = 'critical';
                title = 'Final Notice: Backup Deletion';
                message = 'You have reached the maximum of 10 backups. The oldest backup will be deleted when the next one is created.';
            }

            if (message) {
                try {
                    await createNotification({
                        storeId,
                        recipientId: store.ownerId,
                        role: 'owner',
                        type: 'backup_reminder',
                        title,
                        message,
                        severity,
                        sendEmail: true,
                        actionUrl: '/dashboard/settings?tab=backup'
                    });
                } catch (notifErr) {
                    console.error('Failed to send backup notification:', notifErr.message);
                }
            }
        }

        // 5. Log to Audit Trail
        await logAudit({
            storeId,
            staffId: staffId || store.ownerId,
            action: triggerType === 'MANUAL' ? 'MANUAL_BACKUP_CREATED' : 'SCHEDULED_BACKUP_CREATED',
            details: `${triggerType} backup successfully created: ${fileName}`,
            metadata: { fileName, size: compressed.length, hash }
        });

        return { success: true, fileName, size: compressed.length };
    } catch (err) {
        console.error(`[BACKUP SERVICE] Failed for Store ${storeId}:`, err.message);

        // Update Store Status on Failure (Batch 2 Feature)
        try {
            const store = await Store.findById(storeId);
            if (store) {
                await Store.findByIdAndUpdate(storeId, {
                    'backupSettings.lastBackupStatus': 'failed'
                });

                if (store.backupSettings?.notifyOnFailure !== false) { // Default is true
                    await createNotification({
                        storeId,
                        recipientId: store.ownerId,
                        role: 'owner',
                        type: 'backup_status',
                        title: 'Backup Failed ❌',
                        message: `The automated backup for your store failed: ${err.message}`,
                        severity: 'critical',
                        sendEmail: true
                    });
                }
            }
        } catch (notifErr) {
            console.error('Failed to send failure notification:', notifErr.message);
        }

        return { success: false, error: err.message };
    }
};
