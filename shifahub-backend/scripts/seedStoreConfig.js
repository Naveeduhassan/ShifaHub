// scripts/seedStoreConfig.js
// Seeds default StoreConfig for all existing stores that don't have one

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '..', '.env') });

import Store from '../models/Store.js';
import StoreConfig from '../models/StoreConfig.js';

const seedStoreConfig = async () => {
    try {
        const mongoUri = process.env.MONGO_URI;
        
        if (!mongoUri) {
            console.error('❌ Error: MONGO_URI is missing in .env');
            process.exit(1);
        }

        await mongoose.connect(mongoUri);
        console.log('✅ Connected to MongoDB');

        // Get all stores
        const stores = await Store.find({});
        console.log(`📊 Found ${stores.length} stores`);

        let created = 0;
        let skipped = 0;

        for (const store of stores) {
            // Check if StoreConfig already exists
            const existingConfig = await StoreConfig.findOne({ storeId: store._id });
            
            if (existingConfig) {
                console.log(`⏭️  Skipping store: ${store.name} (config already exists)`);
                skipped++;
                continue;
            }

            // Create default StoreConfig
            const storeConfig = new StoreConfig({
                storeId: store._id,
                defaultMargin: 15, // 15% default margin
                categoryMargins: new Map(),
                features: {
                    globalCatalogEnabled: true,
                    smartReceiveEnabled: true,
                    autoMarginEnabled: true,
                    autoBatchEnabled: true,
                    barcodeScanningEnabled: false,
                },
            });

            await storeConfig.save();
            console.log(`✅ Created config for store: ${store.name}`);
            created++;
        }

        console.log('\n📊 Seeding Summary:');
        console.log('═══════════════════════════════════════');
        console.log(`✅ Configs created: ${created}`);
        console.log(`⏭️  Configs skipped: ${skipped}`);
        console.log(`📦 Total stores: ${stores.length}`);
        console.log('═══════════════════════════════════════\n');

        console.log('🎉 StoreConfig seeding completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding failed:', error.message);
        console.error(error);
        process.exit(1);
    }
};

// Execute
seedStoreConfig();
