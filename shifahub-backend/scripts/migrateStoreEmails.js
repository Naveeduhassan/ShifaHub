// scripts/migrateStoreEmails.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Store from '../models/Store.js';
import User from '../models/User.js';

dotenv.config();

const migrate = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        const stores = await Store.find({ ownerEmail: { $exists: false } });
        console.log(`Found ${stores.length} stores to migrate...`);

        for (const store of stores) {
            const owner = await User.findById(store.ownerId);
            if (owner && owner.email) {
                store.ownerEmail = owner.email.toLowerCase();
                await store.save();
                console.log(`Migrated: ${store.name} (${owner.email})`);
            } else {
                console.warn(`Warning: Store ${store.name} has no valid owner email.`);
            }
        }

        console.log('Migration completed successfully!');
        process.exit(0);
    } catch (err) {
        console.error('Migration error:', err.message);
        process.exit(1);
    }
};

migrate();
