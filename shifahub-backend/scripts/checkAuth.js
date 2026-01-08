// scripts/checkAuth.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';

dotenv.config();

const checkAuth = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        // List all users
        const users = await User.find().select('+password');
        console.log('\n=== ALL USERS ===');
        users.forEach(user => {
            console.log(`\nEmail: ${user.email}`);
            console.log(`Name: ${user.name}`);
            console.log(`Role: ${user.role}`);
            console.log(`Store ID: ${user.storeId || 'None'}`);
            console.log(`Email Verified: ${user.emailVerified}`);
            console.log(`Password Hash: ${user.password ? 'Yes' : 'No'}`);
        });

        // Test password for first user
        if (users.length > 0) {
            const testUser = users[0];
            console.log(`\n=== TESTING PASSWORD FOR ${testUser.email} ===`);

            // Try common test passwords
            const testPasswords = ['password', 'admin123', '123456', 'test123'];
            for (const pwd of testPasswords) {
                const isMatch = await bcrypt.compare(pwd, testUser.password);
                console.log(`Password "${pwd}": ${isMatch ? '✓ MATCH' : '✗ No match'}`);
            }
        }

        // Check if super admin exists
        const superAdmin = await User.findOne({ role: 'superAdmin' });
        if (!superAdmin) {
            console.log('\n⚠️  WARNING: No super admin found!');
            console.log('Creating default super admin...');

            const admin = new User({
                name: 'Super Admin',
                email: 'admin@shifahub.com',
                password: 'admin123',
                role: 'superAdmin',
                emailVerified: true
            });
            await admin.save();
            console.log('✓ Super admin created: admin@shifahub.com / admin123');
        } else {
            console.log('\n✓ Super admin exists:', superAdmin.email);
        }

        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
};

checkAuth();
