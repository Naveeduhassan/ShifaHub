// scripts/seedPolicies.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Policy from '../models/Policy.js';

dotenv.config();

const policies = [
    {
        type: 'terms',
        title: 'Enterprise Terms of Service',
        content: `
            <div class="space-y-6">
                <section>
                    <h3 class="text-indigo-600">1. Subscription Lifecycle & Operational Continuity</h3>
                    <p>
                        ShifaHub operates on a tiered subscription model designed for high-performance pharmacy environments. 
                        <strong>Free Trial:</strong> New tenants receive a 30-day "Full-Access" trial. 
                        <strong>Transition:</strong> Upon trial conclusion, accounts must migrate to a commercial tier (Monthly/Quarterly/Annual) to maintain write-access.
                        <strong>Grace Period:</strong> Expired subscriptions enter a 10-day "Read-Only" state before full service suspension to prevent business disruption.
                    </p>
                    <p class="text-slate-400 italic">شفا ہب ایک منظم سبسکرپشن ماڈل پر کام کرتا ہے۔ 30 دن کا مفت ٹرائل ختم ہونے پر آپ کو اپنی ضرورت کے مطابق پلان منتخب کرنا ہوگا۔ سبسکرپشن ختم ہونے کی صورت میں 10 دن کی رعایتی مدت دی جاتی ہے جس میں آپ ڈیٹا دیکھ سکتے ہیں لیکن نیا کام نہیں کر سکیں گے۔</p>
                </section>

                <section>
                    <h3 class="text-indigo-600">2. Logical Multi-Tenancy & Data Sovereignty</h3>
                    <p>
                        ShifaHub utilizes an advanced Logical Multi-Tenancy architecture. Each Store is assigned a unique, immutable <code>storeId</code>. 
                        Cross-tenant data leakage is strictly prevented through secondary indexing and application-level middleware. Users are granted access solely to their provisioned tenant environment.
                    </p>
                    <p class="text-slate-400 italic">آپ کا ڈیٹا مکمل طور پر الگ اور محفوظ ہے۔ ہر اسٹور کا اپنا شناختی کوڈ ہے جس کے ذریعے سسٹم پیخیدہ سیکورٹی فلٹرز کا استعمال کرتے ہوئے ڈیٹا کی علیحدگی کو یقینی بناتا ہے۔</p>
                </section>

                <section>
                    <h3 class="text-indigo-600">3. Immutable Audit Logs & Personnel Accountability</h3>
                    <p>
                        To ensure regulatory transparency, ShifaHub maintains <strong>Immutable Audit Logs</strong>. Every action performed by Staff or Cashiers—including price overrides, inventory adjustments, and invoice cancellations—is cryptographically hashed and recorded. The Store Owner remains legally responsible for all actions attributed to their personnel.
                    </p>
                    <p class="text-slate-400 italic">شفافیت کے لیے سسٹم میں ہر کام کا مستقل ریکارڈ رکھا جاتا ہے۔ قیمتوں میں تبدیلی یا بلوں کی منسوخی جیسے حساس کام "آڈٹ لاگز" میں درج ہوتے ہیں جنہیں مٹایا نہیں جا سکتا۔ اسٹور کا مالک اپنے عملے کی تمام سرگرمیوں کا ذمہ دار ہے۔</p>
                </section>

                <section>
                    <h3 class="text-indigo-600">4. Manual Payment Verification Workflow</h3>
                    <p>
                        Professional service activation follows a manual verification protocol. Users must provide proof-of-payment (JazzCash, EasyPaisa, or Direct Bank Transfer) via the administrative portal. ShifaHub Super-Admins will verify and unlock the provisioned features within a standard window of 4-12 hours.
                    </p>
                    <p class="text-slate-400 italic">سبسکرپشن کے لیے مینوئل ادائیگی کا طریقہ کار اپنایا جاتا ہے۔ ادائیگی کے بعد رسید پورٹل پر اپ لوڈ کرنا لازمی ہے، جس کی تصدیق کے بعد 4 سے 12 گھنٹوں میں آپ کے فیچرز کھولے جاتے ہیں۔</p>
                </section>
            </div>
        `
    },
    {
        type: 'privacy',
        title: 'Global Privacy & Security Policy',
        content: `
            <div class="space-y-6">
                <section>
                    <h3 class="text-emerald-600">1. Data Residency & Isolation</h3>
                    <p>
                        Customer and operational data reside on high-availability MongoDB Atlas clusters. We implement hardware-level data isolation to ensure that your pharmacy's competitive intelligence remains confidential and inaccessible to other system participants.
                    </p>
                    <p class="text-slate-400 italic">آپ کا ڈیٹا انتہائی محفوظ "کلاؤڈ کلسٹرز" پر رکھا جاتا ہے۔ ہم ڈیٹا کی علیحدگی کے لیے جدید ترین ٹیکنالوجی استعمال کرتے ہیں تاکہ آپ کے اسٹور کی کاروباری معلومات مکمل طور پر خفیہ رہیں۔</p>
                </section>

                <section>
                    <h3 class="text-emerald-600">2. Encryption Standards (AES-256 & TLS 1.3)</h3>
                    <p>
                        ShifaHub employs <strong>Encryption at Rest (AES-256)</strong> for all financial and patient records. <strong>Encryption in Transit (TLS 1.3)</strong> is mandated for all communication between the client browser and our backend API, preventing "Man-in-the-Middle" attacks.
                    </p>
                    <p class="text-slate-400 italic">سیکورٹی کے لیے ہم AES-256 انکرپشن استعمال کرتے ہیں۔ براؤزر اور سرور کے درمیان ڈیٹا کی منتقلی کے دوران بھی اسے TLS 1.3 کے ذریعے محفوظ بنایا جاتا ہے۔</p>
                </section>

                <section>
                    <h3 class="text-emerald-600">3. Offline Sales Continuity (IndexedDB & Heartbeat)</h3>
                    <p>
                        The ShifaHub "Heartbeat" monitor detects connectivity fluctuations. During offline periods, the <strong>Frontend State Machine</strong> persists transaction data to local IndexedDB storage. Upon restoration of connectivity, data is synchronized using an conflict-resolution algorithm to ensure master-data integrity.
                    </p>
                    <p class="text-slate-400 italic">انٹرنیٹ کی غیر موجودگی میں ہمارا "ہارٹ بیٹ" میتھڈ سسٹم کو آف لائن موڈ میں منتقل کر دیتا ہے۔ ڈیٹا آپ کے براؤزر میں محفوظ رہتا ہے اور انٹرنیٹ آتے ہی خود بخود سنک ہو جاتا ہے۔</p>
                </section>

                <section>
                    <h3 class="text-emerald-600">4. Third-Party Non-Disclosure</h3>
                    <p>
                        ShifaHub operates on a "Zero-Sale" policy regarding user data. We do not monetize your inventory movements, patient trends, or financial performance with pharmaceutical companies or marketing agencies.
                    </p>
                    <p class="text-slate-400 italic">ہم آپ کا ڈیٹا کسی بھی کمپنی یا ایجنسی کو فروخت نہیں کرتے۔ آپ کا ڈیٹا آپ کی ملکیت ہے اور مکمل طور پر محفوظ ہے۔</p>
                </section>
            </div>
        `
    },
    {
        type: 'refund',
        title: 'Subscription & Retail Refund Policy',
        content: `
            <div class="space-y-6">
                <section>
                    <h3 class="text-amber-600">1. SaaS Subscription Refund Protocol</h3>
                    <p>
                        Given our extensive 30-day "No-Risk" trial, subscription payments are generally non-refundable. Refund requests for annual plans are subject to <strong>Super-Admin Audit</strong> and are handled case-by-case based on verified service failures.
                    </p>
                    <p class="text-slate-400 italic">مفت ٹرائل کی سہولت کی وجہ سے سبسکرپشن فیس عام طور پر ناقابل واپسی ہے۔ تاہم، سالانہ پلانز کے کیسز میں ایڈمن ریویو کی بنیاد پر فیصلہ کیا جاتا ہے۔</p>
                </section>

                <section>
                    <h3 class="text-amber-600">2. Retail Return Protocol (RRP)</h3>
                    <p>
                        The system enforces a strict <strong>Retail Return Protocol</strong> to maintain inventory accuracy:
                        <br />• Valid Invoice ID or QR-signature is mandatory.
                        <br />• Item restoration targets the exact Batch ID to preserve expiry tracking.
                        <br />• Financial reversals (Ledger credits) are handled in real-time.
                    </p>
                    <p class="text-slate-400 italic">واپسی کے لیے اصل بل یا کیو آر کوڈ لازمی ہے۔ اسٹاک کی درستگی کے لیے دوا اسی بیچ نمبر میں واپس جاتی ہے جہاں سے وہ نکلی تھی۔ مالیاتی ایڈجسٹمنٹ کھاتے میں خود بخود ہو جاتی ہے۔</p>
                </section>
            </div>
        `
    },
    {
        type: 'sla',
        title: 'Service Level Agreement (SLA)',
        content: `
            <div class="space-y-6">
                <section>
                    <h3 class="text-rose-600">1. Uptime Commitment (99.9% Availability)</h3>
                    <p>
                        ShifaHub targets a 99.9% uptime for productive environments. Our <strong>High-Availability Cluster</strong> spans multiple data centers to ensure service continuity even during regional infrastructure failures.
                    </p>
                    <p class="text-slate-400 italic">ہم 99.9 فیصد سروس کی دستیابی کا عہد کرتے ہیں۔ ہمارا سسٹم جدید ترین ہائی اویلیبلٹی کلسٹرز پر چلتا ہے تاکہ آپ کا کام کبھی نہ رک سکے۔</p>
                </section>

                <section>
                    <h3 class="text-rose-600">2. Disaster Recovery: RPO & RTO Targets</h3>
                    <p>
                        <strong>Recovery Point Objective (RPO):</strong> No more than 6 hours of data variance. 
                        <strong>Recovery Time Objective (RTO):</strong> System restoration within 4 hours of catastrophic event. 
                        We perform weekly Gzip snapshots (Sundays @ 3 AM) and incremental AWS S3 backups every 6 hours.
                    </p>
                    <p class="text-slate-400 italic">ڈیٹا کی حفاظت کے لیے ہم ہر اتوار مکمل بیک اپ اور ہر 6 گھنٹے بعد اضافی بیک اپ لیتے ہیں۔ کسی بھی بڑے حادثے کی صورت میں سسٹم 4 گھنٹے کے اندر بحال کرنے کی صلاحیت رکھتا ہے۔</p>
                </section>

                <section>
                    <h3 class="text-rose-600">3. Maintenance Mode & Administrative Bypass</h3>
                    <p>
                        Major updates are deployed during non-peak hours (PST). During maintenance, a <strong>Restricted Administrative Bypass</strong> is maintained for Super-Admins and critical store oversight tasks.
                    </p>
                    <p class="text-slate-400 italic">سسٹم کی اپڈیٹس عام طور پر غیر مصروف اوقات میں کی جاتی ہیں۔ اس دوران عام صارفین کے لیے مینٹیننس پیج ہوتا ہے لیکن ایڈمن مانیٹرنگ جاری رہتی ہے۔</p>
                </section>

                <section>
                    <h3 class="text-rose-600">4. SHA-256 Integrity Validation</h3>
                    <p>
                        All backup restorations are validated using <strong>SHA-256 Integrity Checks</strong> to guarantee that the restored environment is a zero-tamper replica of the pre-incident state.
                    </p>
                    <p class="text-slate-400 italic">بیک اپ کی بحالی کے دوران ہم ڈیٹا کی درستگی کے لیے "ہیشنگ چیکس" استعمال کرتے ہیں تاکہ یہ یقینی بنایا جا سکے کہ ڈیٹا میں کوئی چھیڑ چھاڑ نہیں ہوئی ہے۔</p>
                </section>
            </div>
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
