// scripts/seedProData.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import GlobalCompany from '../models/GlobalCompany.js';
import GlobalMedicine from '../models/GlobalMedicine.js';
import Store from '../models/Store.js';
import Supplier from '../models/Supplier.js';
import Medicine from '../models/Medicine.js';

dotenv.config();

const companies = [
    { name: 'GSK (GlaxoSmithKline)', code: 'GSK', country: 'Pakistan' },
    { name: 'Abbott Laboratories', code: 'ABT', country: 'Pakistan' },
    { name: 'Pfizer', code: 'PFE', country: 'USA' },
    { name: 'Getz Pharma', code: 'GETZ', country: 'Pakistan' },
    { name: 'Sami Pharmaceuticals', code: 'SAMI', country: 'Pakistan' }
];

const medicines = [
    // GSK
    { companyCode: 'GSK', name: 'Panadol 500mg', genericName: 'Paracetamol', code: 'GSK-PAN-500', category: 'Tablet', gst: 17 },
    { companyCode: 'GSK', name: 'Augmentin 625mg', genericName: 'Co-amoxiclav', code: 'GSK-AUG-625', category: 'Tablet', gst: 17 },
    { companyCode: 'GSK', name: 'Calpol Syrup', genericName: 'Paracetamol', code: 'GSK-CAL-SYP', category: 'Syrup', gst: 17 },

    // Abbott
    { companyCode: 'ABT', name: 'Brufen 400mg', genericName: 'Ibuprofen', code: 'ABT-BRU-400', category: 'Tablet', gst: 17 },
    { companyCode: 'ABT', name: 'Arinac Forte', genericName: 'Ibuprofen + Pseudoephedrine', code: 'ABT-ARI-FOR', category: 'Tablet', gst: 17 },
    { companyCode: 'ABT', name: 'Klaricid 250mg', genericName: 'Clarithromycin', code: 'ABT-KLA-250', category: 'Tablet', gst: 17 },

    // Getz
    { companyCode: 'GETZ', name: 'Risek 20mg', genericName: 'Omeprazole', code: 'GETZ-RIS-20', category: 'Injection', gst: 17 },
    { companyCode: 'GETZ', name: 'Exforge 5/80', genericName: 'Amlodipine + Valsartan', code: 'GETZ-EXF-580', category: 'Tablet', gst: 17 }
];

const seed = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        // 1. Seed Global Companies
        const createdCompanies = [];
        for (const company of companies) {
            let existing = await GlobalCompany.findOne({ code: company.code });
            if (!existing) {
                existing = await GlobalCompany.create(company);
                console.log(`Created Company: ${company.name}`);
            }
            createdCompanies.push(existing);
        }

        // 2. Seed Global Medicines
        for (const med of medicines) {
            const company = createdCompanies.find(c => c.code === med.companyCode);
            let existing = await GlobalMedicine.findOne({ medicineCode: med.code });
            if (!existing) {
                await GlobalMedicine.create({
                    name: med.name,
                    medicineCode: med.code,
                    genericName: med.genericName,
                    manufacturer: company._id,
                    category: med.category,
                    defaultGST: med.gst
                });
                console.log(`Created Medicine: ${med.name}`);
            }
        }

        // 3. Optional: Seed a Supplier for the first available store
        const store = await Store.findOne();
        if (store) {
            const gsk = createdCompanies.find(c => c.code === 'GSK');
            let supplier = await Supplier.findOne({ storeId: store._id, companyCode: 'GSK' });
            if (!supplier) {
                await Supplier.create({
                    storeId: store._id,
                    name: 'GSK Representative',
                    company: 'GSK (GlaxoSmithKline)',
                    companyCode: 'GSK',
                    areaCode: 'KHI-01',
                    phone: '03001234567',
                    globalCompanyId: gsk._id
                });
                console.log(`Added GSK Supplier to store: ${store.name}`);
            }
        }

        console.log('Seeding completed successfully!');
        process.exit(0);
    } catch (err) {
        console.error('Seeding error:', err);
        process.exit(1);
    }
};

seed();
