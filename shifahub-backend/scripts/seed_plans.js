
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import SubscriptionPlan from '../models/SubscriptionPlan.js';

dotenv.config();

const plans = [
    {
        name: 'Standard',
        price: 12000,
        duration: 1,
        durationType: 'monthly',
        maxStaff: 5,
        maxMedicines: 5000,
        features: [
            'Intelligent POS & Retail Billing',
            'One-Click Global Catalog Import',
            'Batch-Wise Expiry & Low Stock Alerts',
            'Basic Inventory Management',
            'Essential Sales Reports',
            'Support for 5 Staff Members'
        ],
        featureKeys: [
            'pos_billing',
            'global_catalog_import',
            'expiry_alerts',
            'inventory_basic',
            'sales_reports'
        ],
        isActive: true
    },
    {
        name: 'Professional',
        price: 15000,
        duration: 1,
        durationType: 'monthly',
        maxStaff: 10,
        maxMedicines: 10000,
        features: [
            'Unified Financial Ledger (Khata 2.0)',
            'Advanced Profit/Loss Analytics',
            'Expense & Burn Rate Tracking',
            'Financial Health Metrics',
            'Smart Business Logic Insights',
            'Support for 10 Staff Members',
            'Returns & Reversals Protocol'
        ],
        featureKeys: [
            'pos_billing',
            'global_catalog_import',
            'expiry_alerts',
            'inventory_basic',
            'sales_reports',
            'unified_ledger',
            'advanced_analytics',
            'expense_tracking',
            'financial_health',
            'smart_insights'
        ],
        isActive: true
    },
    {
        name: 'Platinum Plus',
        price: 25000,
        duration: 1,
        durationType: 'monthly',
        maxStaff: 15,
        maxMedicines: 1000000,
        features: [
            'Immutable Security Audit Logs',
            'Multi-Terminal POS Synchronization',
            'Scheduled Data Backup System',
            'Marketplace Add-on Access',
            'Enterprise Custom Feature Support',
            'Support for 15 Staff Members',
            'Priority Platform Support'
        ],
        featureKeys: [
            'pos_billing',
            'global_catalog_import',
            'expiry_alerts',
            'inventory_basic',
            'sales_reports',
            'unified_ledger',
            'advanced_analytics',
            'expense_tracking',
            'financial_health',
            'smart_insights',
            'audit_logs',
            'multi_terminal',
            'scheduled_backups',
            'marketplace_access',
            'custom_requests'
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
