import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';

dotenv.config();

const seedPlans = async () => {
    try {
        await connectDB();

        console.log('Clearing existing plans...');
        await SubscriptionPlan.deleteMany({});

        const plans = [
            {
                name: 'Monthly Plan',
                duration: 30,
                durationType: 'monthly',
                price: 3500,
                features: [
                    'Full System Access',
                    'Unlimited Medicines',
                    'Staff Management (5 Users)',
                    'POS & Sales System',
                    'Business Reports'
                ],
                maxStaff: 5,
                maxMedicines: 1000000, // Unlimited
                isActive: true
            },
            {
                name: 'Quarterly Plan',
                duration: 90,
                durationType: '3-months',
                price: 10000, // Saves 500 PKR
                features: [
                    'Full System Access',
                    'Unlimited Medicines',
                    'Staff Management (5 Users)',
                    'Priority Support',
                    'Advanced Analytics'
                ],
                maxStaff: 5,
                maxMedicines: 1000000,
                isActive: true
            },
            {
                name: 'Semi-Annual Plan',
                duration: 180,
                durationType: '6-months',
                price: 18500, // Saves 2,500 PKR
                features: [
                    'Full System Access',
                    'Unlimited Medicines',
                    'Staff Management (10 Users)',
                    'Dedicated Support',
                    'Data Backup'
                ],
                maxStaff: 10,
                maxMedicines: 1000000,
                isActive: true
            },
            {
                name: 'Yearly Plan',
                duration: 365,
                durationType: 'yearly',
                price: 35000, // Saves 7,000 PKR (2 Months Free)
                features: [
                    'Unlimited Everything',
                    'Unlimited Staff Members',
                    'Unlimited Medicines',
                    'Full System Access',
                    'Data Backup & Restore'
                ],
                maxStaff: 1000000, // Unlimited
                maxMedicines: 1000000,
                isActive: true
            }
        ];

        console.log('Seeding new plans...');
        await SubscriptionPlan.insertMany(plans);

        console.log('✅ Plans Seeded Successfully');
        process.exit();
    } catch (error) {
        console.error('❌ Seeding Error:', error);
        process.exit(1);
    }
};

seedPlans();
