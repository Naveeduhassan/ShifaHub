import mongoose from 'mongoose';
import dotenv from 'dotenv';
import FAQ from './models/FAQ.js';
import HelpArticle from './models/HelpArticle.js';
import Policy from './models/Policy.js';

dotenv.config();



const articles = [
    {
        title: { en: 'POS & Sales Guide', ur: 'POS اور سیلز گائیڈ' },
        slug: 'pos-sales-guide',
        content: {
            en: 'ShifaHub POS is designed for high-speed pharmacy environments. Use "F1" for quick search, "Enter" to add to cart, and "F7" for checkout. You can toggle between Guest Mode and Customer tracking. For credit sales, select the customer first.',
            ur: 'ShifaHub POS تیز رفتار فارمیسی ماحول کے لیے ڈیزائن کیا گیا ہے۔ فوری تلاش کے لیے "F1"، کارٹ میں شامل کرنے کے لیے "Enter"، اور چیک آؤٹ کے لیے "F7" استعمال کریں۔ آپ گیسٹ موڈ اور کسٹمر ٹریکنگ کے درمیان سوئچ کر سکتے ہیں۔ ادھار سیل کے لیے پہلے گاہک کا انتخاب کریں۔'
        },
        category: 'sales',
        audience: 'all',
        isPublished: true,
        order: 1,
        isHighlight: true,
        difficultWord: 'POS (Point of Sale)',
        urduExample: 'پی او ایس وہ جگہ ہے جہاں گاہک خریداری کرتا ہے۔'
    },
    {
        title: { en: 'Smart Inventory Management', ur: 'سمارٹ انونٹری مینجمنٹ' },
        slug: 'smart-inventory-management',
        content: {
            en: 'Manage your stock efficiently with batch tracking and expiry alerts. Our system automatically warns you when items fall below reorder levels. Use the "Global Catalog" to save hours of manual data entry.',
            ur: 'بیچ ٹریکنگ اور میعاد ختم ہونے کے الرٹس کے ساتھ اپنے اسٹاک کا مؤثر طریقے سے انتظام کریں۔ جب اشیاء دوبارہ آرڈر کی سطح سے نیچے گرتی ہیں تو ہمارا سسٹم خود بخود آپ کو خبردار کرتا ہے۔ دستی ڈیٹا انٹری کے گھنٹوں بچانے کے لیے "گلوبل کیٹلاگ" استعمال کریں۔'
        },
        category: 'inventory',
        audience: 'owner',
        isPublished: true,
        order: 2
    },
    {
        title: { en: 'Understanding Inventory Reports', ur: 'انوینٹری رپورٹس کو سمجھنا' },
        slug: 'inventory-reports-guide',
        content: {
            en: 'ShifaHub provides deep insights into your stock valuation, fast-moving items, and shortage risks. Use the "Valuation Report" for accounting and "Shortage List" for procurement planning. Export any report to PDF for professional auditing.',
            ur: 'ShifaHub آپ کے اسٹاک کی مالیت، تیزی سے فروخت ہونے والی اشیاء اور اسٹاک کی کمی کے بارے میں گہری معلومات فراہم کرتا ہے۔ اکاؤنٹنگ کے لیے "رپورٹ" اور خریداری کی منصوبہ بندی کے لیے "شارٹیج لسٹ" استعمال کریں۔ پیشہ ورانہ آڈٹ کے لیے کسی بھی رپورٹ کو PDF میں ایکسپورٹ کریں۔'
        },
        category: 'technical',
        audience: 'owner',
        isPublished: true,
        order: 3
    },
    {
        title: { en: 'User Roles & Security', ur: 'صارف کے کردار اور سیکیورٹی' },
        slug: 'user-roles-security',
        content: {
            en: 'Protect your pharmacy data by assigning specific roles. Owners have full access, while Staff can be restricted to POS and basic inventory. Always log out after your shift and never share your password.',
            ur: 'مخصوص کردار تفویض کر کے اپنے فارمیسی ڈیٹا کی حفاظت کریں۔ مالکان کو مکمل رسائی حاصل ہے، جبکہ عملے کو POS اور بنیادی انوینٹری تک محدود کیا جا سکتا ہے۔ ہمیشہ شفٹ کے بعد لاگ آؤٹ کریں اور کبھی بھی اپنا پاس ورڈ شیئر نہ کریں۔'
        },
        category: 'technical',
        audience: 'all',
        isPublished: true,
        order: 4
    },
    {
        title: { en: 'Financial Audit & Tax Integration', ur: 'مالیاتی آڈٹ اور ٹیکس انٹیگریشن' },
        slug: 'financial-audit-tax',
        content: {
            en: 'ShifaHub automatically calculates FBR-compliant taxes and generate financial summaries. Use the "End of Day" report to reconcile your cash drawer. For tax audits, all records are digitally signed and timestamped.',
            ur: 'ShifaHub خود بخود FBR کے مطابق ٹیکسوں کا حساب لگاتا ہے اور مالیاتی خلاصے تیار کرتا ہے۔ اپنے کیش دراز کو ملانے کے لیے "اینڈ آف ڈے" رپورٹ استعمال کریں۔ ٹیکس آڈٹ کے لیے، تمام ریکارڈز ڈیجیٹل طور پر دستخط شدہ اور ٹائم اسٹیمپ شدہ ہیں۔'
        },
        category: 'finance',
        audience: 'owner',
        isPublished: true,
        order: 5,
        difficultWord: 'FBR Compliance',
        urduExample: 'شفا ہب آپ کے تمام مالیاتی ریکارڈز کو ایف بی آر کے اصولوں کے مطابق رکھتا ہے۔'
    },
    {
        title: { en: 'Offline Data Sync Protocol', ur: 'آف لائن ڈیٹا سنک پروٹوکول' },
        slug: 'offline-sync-protocol',
        content: {
            en: 'If internet drops, ShifaHub keeps working. Sales are stored safely in local database. Once connection is restored, click the "Sync" icon to upload records. Never clear browser cache during an offline session.',
            ur: 'اگر انٹرنیٹ منقطع ہو جائے تو بھی ShifaHub کام کرتا رہتا ہے۔ سیلز مقامی ڈیٹا بیس میں محفوظ کی جاتی ہیں۔ کنکشن بحال ہونے کے بعد، ریکارڈز اپ لوڈ کرنے کے لیے "Sync" آئیکن پر کلک کریں۔ آف لائن سیشن کے دوران کبھی بھی براؤزر کیشے صاف نہ کریں۔'
        },
        category: 'technical',
        audience: 'all',
        isPublished: true,
        order: 6
    },
    {
        title: { en: 'Managing Narcotic Substances', ur: 'نشہ آور ادویات کا انتظام' },
        slug: 'narcotic-substances-guide',
        content: {
            en: 'For legal compliance, all narcotic and controlled substances must be tracked separately. ShifaHub provides a dedicated "Controlled Inventory" section. You must record the prescribing doctor details and patient CNIC for every sale. Periodic audits from health authorities will use these digital registers.',
            ur: 'قانونی تقاضوں کے مطابق، تمام نشہ آور اور کنٹرولڈ ادویات کو الگ سے ٹریک کرنا ضروری ہے۔ ShifaHub ایک مخصوص "کنٹرولڈ انونٹری" سیکشن فراہم کرتا ہے۔ آپ کو ہر فروخت کے لیے ڈاکٹر کی تفصیلات اور مریض کا شناختی کارڈ نمبر درج کرنا ہوگا۔ محکمہ صحت کے آڈٹ میں یہ ڈیجیٹل رجسٹر استعمال ہوں گے۔'
        },
        category: 'technical',
        audience: 'all',
        isPublished: true,
        order: 7,
        difficultWord: 'Controlled substances',
        urduExample: 'کنٹرولڈ ادویات وہ ہوتی ہیں جن کی فروخت کے لیے خصوصی ڈاکٹر کی پرچی اور ریکارڈ ضروری ہے۔'
    },
    {
        title: { en: 'Drug Interaction & Patient Safety', ur: 'ادویات کا باہمی عمل اور مریض کی حفاظت' },
        slug: 'drug-interaction-safety',
        content: {
            en: 'Patient safety is our priority. When adding multiple items to a cart, ShifaHub checks our global database for potential drug-drug interactions. If a high-risk interaction is found, a red warning will appear. Always consult the pharmacist before overriding these warnings.',
            ur: 'مریض کی حفاظت ہماری ترجیح ہے۔ جب ایک ہی کارٹ میں کئی ادویات شامل کی جاتی ہیں، تو ShifaHub ممکنہ باہمی عمل (Interactions) کے لیے چیک کرتا ہے۔ اگر کوئی بہت زیادہ خطرہ پایا گیا، تو سرخ وارننگ ظاہر ہوگی۔ ان وارننگز کو نظر انداز کرنے سے پہلے ہمیشہ فارماسسٹ سے مشورہ کریں۔'
        },
        category: 'general',
        audience: 'all',
        isPublished: true,
        order: 8,
        isHighlight: true,
        difficultWord: 'Drug Interaction',
        urduExample: 'جب دو ادویات مل کر نقصان دہ اثر پیدا کریں، تو اسے ڈرگ انٹریکشن کہتے ہیں۔'
    },
    {
        title: { en: 'Cold Chain Management (Insulin/Vaccines)', ur: 'کولڈ چین مینجمنٹ (انسولین/ویکسین)' },
        slug: 'cold-chain-management',
        content: {
            en: 'Vaccines and insulins require strict temperature control (2°C to 8°C). Use ShifaHub’s "Temperature Log" to record daily readings. High-value biologicals must be returned immediately to cold storage if a sale is cancelled.',
            ur: 'ویکسین اور انسولین کو سخت درجہ حرارت (2°C سے 8°C) کی ضرورت ہوتی ہے۔ روزانہ کی ریڈنگ ریکارڈ کرنے کے لیے ShifaHub کا "ٹیمپریچر لاگ" استعمال کریں۔ اگر سیل منسوخ ہو جائے تو قیمتی بائیولوجیکلز کو فوری طور پر کولڈ سٹوریج میں واپس رکھیں۔'
        },
        category: 'technical',
        audience: 'all',
        isPublished: true,
        order: 9,
        difficultWord: 'Cold Chain',
        urduExample: 'ادویات کو فیکٹری سے دکان تک ٹھنڈا رکھنے کے عمل کو کولڈ چین کہتے ہیں۔'
    },
    {
        title: { en: 'Audit Readiness & Regulatory Compliance', ur: 'آڈٹ کی تیاری اور ریگولیٹری تعمیل' },
        slug: 'audit-readiness-guide',
        content: {
            en: 'Keep your digital registers updated. In case of an inspection, go to Reports > Regulatory to export the "Narcotic Sales Register". Ensure all staff use their own credentials for clear accountability in the audit trail.',
            ur: 'اپنے ڈیجیٹل رجسٹروں کو اپ ڈیٹ رکھیں۔ معائنے کی صورت میں، "نشہ آور ادویات کا سیلز رجسٹر" ایکسپورٹ کرنے کے لیے رپورٹس > ریگولیٹری پر جائیں۔ یقینی بنائیں کہ تمام عملہ اپنی اسناد استعمال کرے تاکہ آڈٹ ٹریل میں واضح جوابدہی ہو۔'
        },
        category: 'technical',
        audience: 'owner',
        isPublished: true,
        order: 10
    }
];

const faqs = [
    {
        question: { en: 'How do I add a new medicine?', ur: 'میں نئی دوا کیسے شامل کروں؟' },
        answer: {
            en: 'Go to Inventory > Medicines, click "Add Medicine". You can also search by name in our Global Catalog to auto-fill details.',
            ur: 'انونٹری > ادویات پر جائیں، "دوا شامل کریں" پر کلک کریں۔ آپ تفصیلات کو خود بخود بھرنے کے لیے ہمارے گلوبل کیٹلاگ میں نام کے ذریعے تلاش بھی کر سکتے ہیں۔'
        },
        category: 'inventory',
        order: 0
    },
    {
        question: { en: 'Can I use ShifaHub without internet?', ur: 'کیا میں انٹرنیٹ کے بغیر ShifaHub استعمال کر سکتا ہوں؟' },
        answer: {
            en: 'Yes! The POS works in offline mode. Your data will sync automatically once the internet is back.',
            ur: 'جی ہاں! POS آف لائن موڈ میں کام کرتا ہے۔ انٹرنیٹ بحال ہونے پر آپ کا ڈیٹا خود بخود سنک ہو جائے گا۔'
        },
        category: 'general',
        order: 1
    },
    {
        question: { en: 'How do I recover a deleted medicine?', ur: 'میں ڈیلیٹ کی ہوئی دوا کیسے واپس لا سکتا ہوں؟' },
        answer: {
            en: 'Deleted items are moved to "Archive" for 30 days. You can restore them from the Settings > Archive section.',
            ur: 'حذف شدہ اشیاء 30 دنوں کے لیے "آرکائیو" میں منتقل کر دی جاتی ہیں۔ آپ انہیں ترتیبات > آرکائیو سیکشن سے بحال کر سکتے ہیں۔'
        },
        category: 'inventory',
        order: 2
    },
    {
        question: { en: 'How safe is my pharmacy data?', ur: 'میرا فارمیسی ڈیٹا کتنا محفوظ ہے؟' },
        answer: {
            en: 'We use industry-standard AES-256 encryption. Your daily backups are encrypted and stored in multiple secure cloud locations.',
            ur: 'ہم انڈسٹری کے معیار کی AES-256 انکرپشن استعمال کرتے ہیں۔ آپ کے روزانہ کے بیک اپس انکرپٹڈ ہوتے ہیں اور متعدد محفوظ کلاؤڈ مقامات پر اسٹور کیے جاتے ہیں۔'
        },
        category: 'security',
        order: 3
    },
    {
        question: { en: 'What should I do if my POS is slow?', ur: 'اگر میرا POS سست ہو جائے تو مجھے کیا کرنا چاہیے؟' },
        answer: {
            en: 'ShifaHub POS is optimized for zero-lag. Ensure your browser is up to date and you have a stable local connection. Clear cache if issues persist.',
            ur: 'ShifaHub POS کو زیرو لیگ کے لیے بہتر بنایا گیا ہے۔ یقینی بنائیں کہ آپ کا براؤزر اپ ٹو ڈیٹ ہے اور آپ کے پاس مستحکم مقامی کنکشن ہے۔ اگر مسائل برقرار رہیں تو کیش صاف کریں۔'
        },
        category: 'technical',
        order: 4
    },
    {
        question: { en: 'How safe is my backup?', ur: 'میرا بیک اپ کتنا محفوظ ہے؟' },
        answer: {
            en: 'All snapshots are encrypted and stored in secure cloud buckets. We recommend performing a "Manual Snapshot" before major inventory changes.',
            ur: 'تمام اسنیپ شاٹس کو انکرپٹ کر کے محفوظ کلاؤڈ بکٹ میں اسٹور کیا جاتا ہے۔ ہم بڑی انونٹری تبدیلیوں سے پہلے "مینول اسنیپ شاٹ" لینے کی سفارش کرتے ہیں۔'
        },
        category: 'technical',
        order: 5
    },
    {
        question: { en: 'Is ShifaHub FBR compliant?', ur: 'کیا ShifaHub ایف بی آر سے رجسٹرڈ ہے؟' },
        answer: {
            en: 'Yes! ShifaHub is fully integrated with FBR for real-time sales reporting in Pakistan. Every invoice contains a unique FBR QR code.',
            ur: 'جی ہاں! ShifaHub پاکستان میں ریئل ٹائم سیلز رپورٹنگ کے لیے ایف بی آر کے ساتھ مکمل طور پر منسلک ہے۔ ہر انوائس پر ایک منفرد ایف بی آر کیو آر کوڈ ہوتا ہے۔'
        },
        category: 'finance',
        order: 6
    },
    {
        question: { en: 'Can I process returns without a receipt?', ur: 'کیا میں رسید کے بغیر واپسی پروسیس کر سکتا ہوں؟' },
        answer: {
            en: 'Yes, you can search for the sale by customer phone number or date in the Sales History to initiate a return.',
            ur: 'جی ہاں، آپ واپسی شروع کرنے کے لیے سیلز ہسٹری میں گاہک کے فون نمبر یا تاریخ کے ذریعے سیل تلاش کر سکتے ہیں۔'
        },
        category: 'sales',
        order: 7
    },
    {
        question: { en: 'What is the policy on generic substitution?', ur: 'تبدیلی دوا (Generic) کی کیا پالیسی ہے؟' },
        answer: {
            en: 'Pharmacists may suggest generic alternatives if the brand is unavailable, provided it has the same active salt and strength. Always document the substitution in the "Notes" section of the sale.',
            ur: 'اگر برانڈ دستیاب نہ ہو تو فارماسسٹ متبادل دوا (Generic) تجویز کر سکتے ہیں، بشرطیکہ سالٹ اور طاقت ایک ہو ہمیشہ سیل کے "نوٹس" سیکشن میں تبدیلی درج کریں۔'
        },
        category: 'general',
        order: 8
    }
];

const policies = [
    {
        type: 'privacy',
        title: 'Privacy Policy',
        content: '### ShifaHub Privacy Policy\n\nYour data is yours. We encrypt all sensitive pharmacy records and never share your financial data with third parties. For full details on data retention, please contact support.'
    },
    {
        type: 'terms',
        title: 'Terms of Service',
        content: '### Terms of Service\n\nBy using ShifaHub, you agree to comply with local pharmaceutical regulations and maintain accurate records for audit purposes.'
    },
    {
        type: 'refund',
        title: 'Refund Policy',
        content: '### Refund & Returns\n\nPerishable medicines cannot be returned once they leave the pharmacy premises. Only unopened, shelf-stable items can be returned within 48 hours with a valid receipt.'
    },
    {
        type: 'sla',
        title: 'Service Level Agreement',
        content: '### ShifaHub SLA\n\nWe guarantee 99.9% uptime for cloud services. Local offline processing ensures zero-lag Sales even during internet outages.'
    }
];

const seedData = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error('MONGO_URI is not defined in .env');
        }
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB for seeding...');

        // Clear existing
        await FAQ.deleteMany();
        await HelpArticle.deleteMany();
        await Policy.deleteMany();

        // Insert new
        await FAQ.insertMany(faqs);
        await HelpArticle.insertMany(articles);
        await Policy.insertMany(policies);

        console.log('✅ Knowledge Base & Policies seeded successfully!');
        process.exit();
    } catch (err) {
        console.error('❌ Seeding failed:', err);
        process.exit(1);
    }
};

seedData();
