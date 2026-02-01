// scripts/verifySeeding.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import GlobalCompany from '../models/GlobalCompany.js';
import GlobalMedicine from '../models/GlobalMedicine.js';

dotenv.config();

async function verify() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✅ Connected to MongoDB\n');

        const companyCount = await GlobalCompany.countDocuments();
        const medicineCount = await GlobalMedicine.countDocuments();

        console.log('📊 Database Verification:');
        console.log('═══════════════════════════════════════');
        console.log(`  Companies: ${companyCount}`);
        console.log(`  Medicines: ${medicineCount}`);

        // Category breakdown
        console.log('\n  Category Breakdown:');
        const categories = ['Tablet', 'Syrup', 'Injection', 'Cream', 'Others'];
        for (const cat of categories) {
            const count = await GlobalMedicine.countDocuments({ category: cat });
            console.log(`    ${cat}: ${count}`);
        }

        console.log('═══════════════════════════════════════\n');

        process.exit(0);
    } catch (err) {
        console.error('❌ Verification error:', err);
        process.exit(1);
    }
}

verify();
