// scripts/seedPolicies.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Policy from '../models/Policy.js';

dotenv.config();

const policies = [
    {
        type: 'terms',
        title: 'Terms of Service',
        content: `
            <h3>1. Acceptance of Terms / شرائط کی قبولیت</h3>
            <p>
                By accessing or using ShifaHub, you agree to be bound by these Terms of Service. 
                <br />
                شفا ہب استعمال کرنے کا مطلب ہے کہ آپ ہماری تمام شرائط و ضوابط کو تسلیم کرتے ہیں۔
            </p>

            <h3>2. SaaS License / سافٹ ویئر لائسنس</h3>
            <p>
                ShifaHub grants you a revocable license for pharmacy management. "Dukaan tumhari, rules mere."
                <br />
                شفا ہب آپ کو فارمیسی مینجمنٹ کے لیے سافٹ ویئر استعمال کرنے کا حق دیتا ہے، لیکن سسٹم کی ملکیت اور قوانین شفا ہب کے ہوں گے۔
            </p>

            <h3>3. Professional Responsibility / پیشہ ورانہ ذمہ داری</h3>
            <p>
                The ultimate responsibility for drug dispensing and patient safety lies with the licensed pharmacist.
                <br />
                ادویات کی فراہمی اور مریض کی حفاظت کی مکمل ذمہ داری فارماسسٹ اور اسٹور مالک پر ہوگی۔
            </p>

            <h3>4. Subscription & Suspension / سبسکرپشن اور معطلی</h3>
            <p>
                Failure to pay will result in account suspension. "Qanoon likha hua ho to jhagda nahi hota."
                <br />
                ادائیگی نہ ہونے کی صورت میں اکاؤنٹ معطل کر دیا جائے گا۔
            </p>

            <h3>5. Termination / اکاؤنٹ کا خاتمہ</h3>
            <p>
                ShifaHub reserves the right to terminate accounts that violate our security or misuse policies.
                <br />
                قوانین کی خلاف ورزی پر شفا ہب اکاؤنٹ ختم کرنے کا حق رکھتا ہے۔
            </p>
        `
    },
    {
        type: 'privacy',
        title: 'Privacy Policy',
        content: `
            <h3>1. Data Ownership / ڈیٹا کی ملکیت</h3>
            <p>
                Your data is your "Amanat". We do not sell your records to third parties.
                <br />
                آپ کا ڈیٹا آپ کی امانت ہے، ہم اسے کسی تیسری پارٹی یا کمپنی کو فروخت نہیں کرتے۔
            </p>

            <h3>2. Data Collection / ڈیٹا کا حصول</h3>
            <p>
                We collect store info and transactional data solely to provide the SaaS service.
                <br />
                ہم صرف وہ معلومات جمع کرتے ہیں جو سافٹ ویئر چلانے کے لیے ضروری ہیں۔
            </p>

            <h3>3. Security / سیکورٹی</h3>
            <p>
                We implement industry-standard encryption to protect your store records.
                <br />
                ہم آپ کے ریکارڈ کو محفوظ رکھنے کے لیے جدید انکرپشن کا استعمال کرتے ہیں۔
            </p>

            <h3>4. User Rights / آپ کے حقوق</h3>
            <p>
                You have the right to export your inventory and sales data at any time.
                <br />
                آپ جب چاہیں اپنی ادویات اور فروخت کا ریکارڈ ایکسل یا پی ڈی ایف میں نکال سکتے ہیں۔
            </p>
        `
    },
    {
        type: 'refund',
        title: 'Refund Policy',
        content: `
            <h3>1. Refund Policy / رقم کی واپسی</h3>
            <p>
                Once a subscription is activated, payments are non-refundable. "Use kar ke dekho, baad mein shikayat nahi."
                <br />
                سبسکرپشن فعال ہونے کے بعد، رقم واپس نہیں کی جائے گی۔ ٹرائل پیریڈ میں سافٹ ویئر اچھی طرح چیک کر لیں۔
            </p>

            <h3>2. Trial Period / ٹرائل کی مدت</h3>
            <p>
                We provide a 1-month free trial for all stores to evaluate the product.
                <br />
                ہم ہر اسٹور کو ایک ماہ کا مفت ٹرائل دیتے ہیں تاکہ آپ سافٹ ویئر کو تسلی سے دیکھ سکیں۔
            </p>

            <h3>3. Cancellations / منسوخی</h3>
            <p>
                You can cancel auto-renewal at any time from your settings.
                <br />
                آپ جب چاہیں سبسکرپشن کی خودکار تجدید کو روک سکتے ہیں۔
            </p>
        `
    },
    {
        type: 'sla',
        title: 'Service Level Agreement',
        content: `
            <h3>1. Service Availability / سروس کی دستیابی</h3>
            <p>
                We promise 99% uptime for paid users.
                <br />
                ہم پیڈ صارفین کے لیے 99 فیصد سروس کی دستیابی کا وعدہ کرتے ہیں۔
            </p>

            <h3>2. Support Response / سپورٹ کا وقت</h3>
            <p>
                We aim to respond to technical issues within 24-48 hours.
                <br />
                ہم تکنیکی مسائل کا جواب 24 سے 48 گھنٹوں میں دینے کی کوشش کرتے ہیں۔
            </p>

            <h3>3. Backups / ڈیٹا بیک اپ</h3>
            <p>
                Daily automated backups are performed for your security.
                <br />
                آپ کی سیکورٹی کے لیے روزانہ بیک اپ لیا جاتا ہے۔
            </p>

            <h3>4. Maintenance Notice / مینٹیننس کی اطلاع</h3>
            <p>
                We will notify users 24 hours before any major system maintenance.
                <br />
                کسی بھی بڑی مینٹیننس سے 24 گھنٹے پہلے مطلع کیا جائے گا۔
            </p>
        `
    }
];

const seedDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        for (const policy of policies) {
            await Policy.findOneAndUpdate(
                { type: policy.type },
                policy,
                { upsert: true, new: true }
            );
            console.log(`Seeded policy: ${policy.type}`);
        }

        console.log('All policies seeded successfully!');
        process.exit();
    } catch (err) {
        console.error('Seeding error:', err);
        process.exit(1);
    }
};

seedDB();
