// scripts/seedMedicineDatabase.js
// Comprehensive seeding script for 15,000+ verified medicines

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import GlobalCompany from '../models/GlobalCompany.js';
import GlobalMedicine from '../models/GlobalMedicine.js';
import { companies } from './data/companies.js';
import { medicineTemplates, generateBrandVariations } from './data/medicineGenerator.js';

dotenv.config();

const BATCH_SIZE = 1000; // Insert in batches for performance
const TARGET_COUNT = 15000;

async function seedDatabase(clearExisting = false) {
    try {
        console.log('🚀 Starting Medicine Database Seeding...\n');

        await mongoose.connect(process.env.MONGO_URI);
        console.log('✅ Connected to MongoDB\n');

        // Step 1: Clear existing data if requested
        if (clearExisting) {
            console.log('🗑️  Clearing existing data...');
            await GlobalCompany.deleteMany({});
            await GlobalMedicine.deleteMany({});
            console.log('✅ Existing data cleared\n');
        }

        // Step 2: Seed Companies
        console.log('📦 Seeding Pharmaceutical Companies...');
        const createdCompanies = [];

        for (const company of companies) {
            let existing = await GlobalCompany.findOne({ code: company.code });
            if (!existing) {
                existing = await GlobalCompany.create(company);
            }
            createdCompanies.push(existing);
        }

        console.log(`✅ Seeded ${createdCompanies.length} companies\n`);

        // Step 3: Generate and Seed Medicines
        console.log('💊 Generating 15,000+ Medicines...\n');

        const allMedicines = [];
        let medicineCount = 0;

        // Generate medicines from templates
        for (const [category, data] of Object.entries(medicineTemplates)) {
            console.log(`  📋 Processing ${category}...`);

            for (const base of data.bases) {
                for (const strength of base.strengths) {
                    for (const form of base.forms) {
                        // Generate 3-5 brand variations per combination
                        const variations = generateBrandVariations(
                            base.generic,
                            strength,
                            form,
                            createdCompanies
                        );

                        for (const med of variations) {
                            const company = createdCompanies.find(c => c.code === med.companyCode);

                            // Check if medicine already exists
                            const exists = await GlobalMedicine.findOne({ medicineCode: med.code });
                            if (!exists) {
                                allMedicines.push({
                                    name: med.name,
                                    medicineCode: med.code,
                                    genericName: med.genericName,
                                    manufacturer: company._id,
                                    category: med.category,
                                    defaultGST: med.gst
                                });

                                medicineCount++;

                                // Progress indicator
                                if (medicineCount % 500 === 0) {
                                    console.log(`    ⏳ Generated ${medicineCount} medicines...`);
                                }

                                // Stop if we've reached target
                                if (medicineCount >= TARGET_COUNT) {
                                    break;
                                }
                            }
                        }
                        if (medicineCount >= TARGET_COUNT) break;
                    }
                    if (medicineCount >= TARGET_COUNT) break;
                }
                if (medicineCount >= TARGET_COUNT) break;
            }

            console.log(`  ✅ ${category}: ${medicineCount} total medicines generated`);

            if (medicineCount >= TARGET_COUNT) break;
        }

        // Step 4: Batch Insert Medicines
        console.log(`\n💾 Inserting ${allMedicines.length} medicines into database...`);

        let insertedCount = 0;
        for (let i = 0; i < allMedicines.length; i += BATCH_SIZE) {
            const batch = allMedicines.slice(i, i + BATCH_SIZE);
            await GlobalMedicine.insertMany(batch, { ordered: false });
            insertedCount += batch.length;
            console.log(`  ✅ Inserted ${insertedCount}/${allMedicines.length} medicines`);
        }

        // Step 5: Verify and Report
        console.log('\n📊 Seeding Summary:');
        console.log('═══════════════════════════════════════');

        const totalCompanies = await GlobalCompany.countDocuments();
        const totalMedicines = await GlobalMedicine.countDocuments();

        console.log(`  Companies: ${totalCompanies}`);
        console.log(`  Medicines: ${totalMedicines}`);

        // Category breakdown
        console.log('\n  Category Breakdown:');
        const categories = ['Tablet', 'Syrup', 'Injection', 'Cream', 'Others'];
        for (const cat of categories) {
            const count = await GlobalMedicine.countDocuments({ category: cat });
            console.log(`    ${cat}: ${count}`);
        }

        // Top manufacturers
        console.log('\n  Top 10 Manufacturers by Medicine Count:');
        const topManufacturers = await GlobalMedicine.aggregate([
            { $group: { _id: '$manufacturer', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
            { $lookup: { from: 'globalcompanies', localField: '_id', foreignField: '_id', as: 'company' } },
            { $unwind: '$company' },
            { $project: { name: '$company.name', count: 1 } }
        ]);

        topManufacturers.forEach((mfr, idx) => {
            console.log(`    ${idx + 1}. ${mfr.name}: ${mfr.count} medicines`);
        });

        console.log('\n✨ Seeding completed successfully!');
        console.log('═══════════════════════════════════════\n');

        process.exit(0);
    } catch (err) {
        console.error('❌ Seeding error:', err);
        process.exit(1);
    }
}

// Run with command line argument to clear existing data
// Usage: node seedMedicineDatabase.js --clear
const clearExisting = process.argv.includes('--clear');
seedDatabase(clearExisting);
