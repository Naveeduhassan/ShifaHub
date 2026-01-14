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
                name: 'Standard Plan',
                duration: 30,
                durationType: 'monthly',
                price: 10000,
                features: [
                    'Unlimited Medicines (Inventory)',
                    'Up to 5 Staff Users',
                    'POS & Retail Billing',
                    'Low Stock & Expiry Alerts',
                    'Basic Sales Reports',
                    'Thermal Printer Support'
                ],
                maxStaff: 5,
                maxMedicines: 9999999, // Practically Unlimited
                isActive: true
            },
            {
                name: 'Professional Plan',
                duration: 30,
                durationType: 'monthly',
                price: 13000,
                features: [
                    'Everything in Standard',
                    'Up to 10 Staff Users',
                    'Customer & Supplier Ledgers',
                    'Expense Management',
                    'Advanced Financial Analytics',
                    'Profit/Loss Statements'
                ],
                maxStaff: 10,
                maxMedicines: 9999999,
                isActive: true
            },
            {
                name: 'Enterprise Plan',
                duration: 30,
                durationType: 'monthly',
                price: 15000,
                features: [
                    'Everything in Professional',
                    'Up to 20 Staff Users',
                    'Multi-Terminal Support',
                    'Audit Logs & Security Info',
                    'Global Catalog Priority',
                    'Dedicated Accounts Manager'
                ],
                maxStaff: 20,
                maxMedicines: 9999999,
                isActive: true
            }
        ];

        console.log('Seeding new premium plans...');
        await SubscriptionPlan.insertMany(plans);

        console.log('✅ Premium Plans Seeded Successfully');
        process.exit();
    } catch (error) {
        console.error('❌ Seeding Error:', error);
        process.exit(1);
    }
};

seedPlans();
