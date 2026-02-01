import cron from 'node-cron';
import mongoose from 'mongoose';
import Store from '../models/Store.js';
import { backupStoreData } from '../services/backupService.js';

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
            const result = await backupStoreData(store._id, store.ownerId, 'SCHEDULED');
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

    console.log('✅ Cron job started: Weekly Compressed Backups (Sundays at 3 AM)');
};
