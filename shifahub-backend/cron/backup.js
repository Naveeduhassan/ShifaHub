import cron from 'node-cron';
import mongoose from 'mongoose';
import Store from '../models/Store.js';
import { backupStoreData } from '../services/backupService.js';

/**
 * Global Scheduled Backup Job.
 */
export const runScheduledBackups = async () => {
    console.log('📦 Starting Scheduled Backup Job (Daily Check)...');

    if (mongoose.connection.readyState !== 1) {
        console.error('❌ Backup job skipped: Database not connected.');
        return;
    }

    try {
        const stores = await Store.find({ isActive: true });
        let successCount = 0;
        const now = new Date();
        const isSunday = now.getDay() === 0;

        for (const store of stores) {
            const freq = store.backupSettings?.frequency || 'weekly';
            let shouldBackup = false;

            if (freq === 'daily') {
                shouldBackup = true;
            } else if (freq === 'weekly' && isSunday) {
                shouldBackup = true;
            } else if (freq === '3-day') {
                const lastDate = store.backupSettings?.lastBackupDate;
                if (!lastDate) {
                    shouldBackup = true;
                } else {
                    const diffDays = Math.ceil(Math.abs(now - new Date(lastDate)) / (1000 * 60 * 60 * 24));
                    if (diffDays >= 3) shouldBackup = true;
                }
            }

            if (shouldBackup) {
                const result = await backupStoreData(store._id, store.ownerId, 'SCHEDULED');
                if (result.success) successCount++;
            }
        }

        console.log(`✅ Scheduled Backup completed: ${successCount} stores backed up.`);
    } catch (err) {
        console.error('❌ Global Backup Job failed:', err.message);
    }
};

export const startBackupCron = () => {
    // 🚀 Professional Schedule: Every Day at 3:00 AM
    // It checks each store's frequency setting (Daily/3-Day/Weekly)
    cron.schedule('0 3 * * *', async () => {
        await runScheduledBackups();
    });

    console.log('✅ Cron job started: Scheduled Compressed Backups (Daily at 3 AM)');
};
