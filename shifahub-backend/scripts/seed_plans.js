
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import SubscriptionPlan from '../models/SubscriptionPlan.js';

dotenv.config();

const plans = [
    {
        name: 'Standard',
        price: 5000,
        duration: 1,
        durationType: 'monthly',
        maxStaff: 5,
        maxMedicines: 1000000, // Effectively "Unlimited"
        features: [
            'Unlimited Medicines (Inventory)',
            'Up to 5 Staff Users',
            'POS & Retail Billing',
            'Low Stock & Expiry Alerts',
            'Basic Sales Reports',
            'Thermal Printer Support'
        ],
        featureKeys: [
            'pos_billing',
            'inventory_unlimited',
            'low_stock_alerts',
            'basic_reports',
            'thermal_printing'
        ],
        isActive: true
    },
    {
        name: 'Professional',
        price: 12000,
        duration: 1,
        durationType: 'monthly',
        maxStaff: 10,
        maxMedicines: 1000000,
        features: [
            'Everything in Standard',
            'Up to 10 Staff Users',
            'Customer & Supplier Ledgers',
            'Expense Management',
            'Advanced Financial Analytics',
            'Profit/Loss Statements'
        ],
        featureKeys: [
            'pos_billing',
            'inventory_unlimited',
            'low_stock_alerts',
            'basic_reports',
            'thermal_printing',
            'ledgers',
            'expense_mgmt',
            'financial_analytics',
            'profit_loss',
            'returns_management'
        ],
        isActive: true
    },
    {
        name: 'Platinum Plus',
        price: 25000,
        duration: 1,
        durationType: 'monthly',
        maxStaff: 20,
        maxMedicines: 1000000,
        features: [
            'Everything in Professional',
            'Up to 20 Staff Users',
            'Multi-Terminal Support',
            'Audit Logs & Security Info',
            'Global Catalog Priority',
            'Dedicated Accounts Manager'
        ],
        featureKeys: [
            'pos_billing',
            'inventory_unlimited',
            'low_stock_alerts',
            'basic_reports',
            'thermal_printing',
            'ledgers',
            'expense_mgmt',
            'financial_analytics',
            'profit_loss',
            'returns_management',
            'multi_terminal',
            'audit_logs',
            'global_catalog_priority',
            'dedicated_manager',
            'ai_insights'
        ],
        isActive: true
    }
];

const seedPlans = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/shifahub_local');
        console.log('MongoDB Connected');

        // Clear existing plans
        console.log('Clearing existing plans...');
        await SubscriptionPlan.deleteMany({});

        // Create new plans
        for (const planData of plans) {
            const plan = new SubscriptionPlan(planData);
            await plan.save();
            console.log(`✅ Plan '${plan.name}' created!`);
        }

        console.log('\n🚀 Tiers Refined & Seeded Successfully!');
        process.exit();
    } catch (err) {
        console.error('Error during seeding:', err);
        process.exit(1);
    }
};

seedPlans();
