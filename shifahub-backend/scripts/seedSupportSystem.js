// scripts/seedSupportSystem.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import GlobalAnnouncement from '../models/GlobalAnnouncement.js';
import MarketplaceAddon from '../models/MarketplaceAddon.js';
import User from '../models/User.js';

dotenv.config();

const addons = [
    {
        key: 'premiumBarcoding',
        title: 'Premium Barcoding',
        description: 'Industrial-grade barcode compatibility and custom multi-format labeling engine.',
        price: '15,000 PKR / One-time',
        icon: 'Zap',
        color: 'blue'
    },
    {
        key: 'smsApi',
        title: 'SMS API Integration',
        description: 'Automated patient alerts, invoice links, and payment reminders via SMS.',
        price: '5,000 PKR / Yearly',
        icon: 'Bell',
        color: 'amber'
    },
    {
        key: 'customReporting',
        title: 'Custom Reporting Engine',
        description: 'Tailor-made financial and stock reports designed for your specific enterprise needs.',
        price: '10,000 PKR / Module',
        icon: 'Layers',
        color: 'indigo'
    }
];

const seedSupport = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        // 1. Seed Marketplace Addons
        for (const addon of addons) {
            await MarketplaceAddon.findOneAndUpdate(
                { key: addon.key },
                addon,
                { upsert: true, new: true }
            );
            console.log(`Seeded addon: ${addon.key}`);
        }

        // 2. Seed Announcements (Requires a SuperAdmin)
        const superAdmin = await User.findOne({ role: 'superAdmin' });
        if (superAdmin) {
            const announcements = [
                {
                    title: 'Welcome to ShifaHub Intelligence',
                    message: 'Our new Legal & Support suite is live. All your sensitive data is now protected by AES-256 Encryption at Rest.',
                    type: 'info',
                    targetAudience: 'all',
                    createdBy: superAdmin._id
                },
                {
                    title: 'Automated Backup Schedule',
                    message: 'System-wide Gzip backups are scheduled for every Sunday at 3:00 AM. High-Availability ensures no downtime.',
                    type: 'success',
                    targetAudience: 'all',
                    createdBy: superAdmin._id
                }
            ];

            for (const ann of announcements) {
                await GlobalAnnouncement.findOneAndUpdate(
                    { title: ann.title },
                    ann,
                    { upsert: true, new: true }
                );
                console.log(`Seeded announcement: ${ann.title}`);
            }
        } else {
            console.log('No superAdmin found. Skipping announcements seed.');
        }

        console.log('Support system seeded successfully!');
        process.exit();
    } catch (err) {
        console.error('Seeding error:', err);
        process.exit(1);
    }
};

seedSupport();
