// superAdminSeed.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import User from './models/User.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Explicitly load .env from the current directory
const envPath = join(__dirname, '.env');
dotenv.config({ path: envPath });

console.log('🚀 Starting Super Admin seeding process...');
console.log(`📂 Working directory: ${__dirname}`);
console.log(`📝 Loading .env from: ${envPath}`);


const seedSuperAdmin = async () => {
    try {
        const mongoUri = process.env.MONGO_URI;
        if (!mongoUri) {
            console.error('❌ Error: MONGO_URI is missing in .env');
            process.exit(1);
        }

        console.log('📡 Connecting to MongoDB...');
        await mongoose.connect(mongoUri);
        console.log('✅ Connected to MongoDB');

        const email = process.env.SEED_SUPER_ADMIN_EMAIL;
        const password = process.env.SEED_SUPER_ADMIN_PASSWORD;

        if (!email || !password) {
            console.error('❌ Error: SEED_SUPER_ADMIN_EMAIL or SEED_SUPER_ADMIN_PASSWORD is missing in .env');
            console.log('Current SEED_* keys:', Object.keys(process.env).filter(k => k.startsWith('SEED_')));
            process.exit(1);
        }

        console.log(`🔍 Checking if Super Admin (${email}) exists...`);
        const existingAdmin = await User.findOne({ email, role: 'superAdmin' });

        if (existingAdmin) {
            console.log('⚠️ Super Admin already exists. No action needed.');
            process.exit(0);
        }

        console.log('🌱 Creating Super Admin account...');
        // We don't hash here because User model has a pre-save hook that hashes the password
        const superAdmin = new User({
            name: 'ShifaHub Super Admin',
            email,
            password, // Pre-save hook will hash this
            role: 'superAdmin',
            storeId: null
        });

        await superAdmin.save();

        console.log('🎉 Super Admin seeded successfully!');
        console.log(`📧 Login Email: ${email}`);
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding failed:', error.message);
        process.exit(1);
    } finally {
        await mongoose.connection.close();
    }
};

// Execute
seedSuperAdmin();