// src/pages/About.jsx
import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
    ShieldCheck,
    Cpu,
    Globe2,
    Database,
    Server,
    Code2,
    Zap,
    Target,
    Lock,
    WifiOff,
    Smartphone,
    Layers
} from 'lucide-react';

const About = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    const pillars = [
        {
            title: isRtl ? 'غیر مرئی ایکسپائری' : 'Invisible Expiry',
            problem: isRtl ? 'اسٹاک کا ضیاع' : 'Solving Inventory Loss',
            desc: isRtl ? 'ہم ایکسپائری سے پہلے الرٹ دیتے ہیں تاکہ آپ کا نقصان نہ ہو۔' : 'We proactively monitor batches to prevent dead stock.',
            icon: Target,
            color: 'text-red-500',
            bg: 'bg-red-500/10'
        },
        {
            title: isRtl ? 'بے ترتیب کھاتہ' : 'Disorganized Khata',
            problem: isRtl ? 'مالیاتی لیکیج' : 'Solving Financial Leakage',
            desc: isRtl ? 'ہر ٹرانزیکشن کا خودکار ریکارڈ، بغیر کسی غلطی کے۔' : 'Automated ledgers ensure every rupee is accounted for.',
            icon: Database,
            color: 'text-amber-500',
            bg: 'bg-amber-500/10'
        },
        {
            title: isRtl ? 'دستی اندراج' : 'Manual Onboarding',
            problem: isRtl ? 'وقت کا ضیاع' : 'Solving Time Loss',
            desc: isRtl ? 'ایک کلک میں 15,000+ ادویات امپورٹ کریں۔' : 'One-Click Import from our Global Catalog of 15k+ items.',
            icon: Zap,
            color: 'text-shifa-blue',
            bg: 'bg-blue-500/10'
        }
    ];

    const stats = [
        { label: isRtl ? 'تصدیق شدہ ادویات' : 'Verified Medicines', value: '15,000+' },
        { label: isRtl ? 'آف لائن صلاحیت' : 'Offline Capable', value: '100%' },
        { label: isRtl ? 'ڈیٹا کی حفاظت' : 'Data Integrity', value: 'SHA-256' },
        { label: isRtl ? 'اپ ٹائم' : 'Uptime', value: '99.9%' }
    ];

    const values = [
        {
            title: isRtl ? 'انٹرپرائز سیکیورٹی' : 'Enterprise Security',
            desc: isRtl ? 'بینک گریڈ AES-256 انکرپشن اور ناقابل تبدیل لاگز۔' : 'Bank-grade AES-256 Encryption and Immutable Audit Logs.',
            icon: ShieldCheck
        },
        {
            title: isRtl ? 'زیرو-لیگ ذہانت' : 'Zero-Lag Intelligence',
            desc: isRtl ? 'سمارٹ سرچ اور بغیر ٹریننگ کے استعمال کے لیے ڈیزائن کیا گیا۔' : 'Instant Smart Search and intuitive UI requiring no training.',
            icon: Cpu
        },
        {
            title: isRtl ? 'مقامی انجینئرنگ' : 'Localized Engineering',
            desc: isRtl ? 'مکمل اردو اور RTL سپورٹ، خاص طور پر پاکستان کے لیے۔' : 'Native Urdu/RTL support, engineered specifically for Pakistan.',
            icon: Globe2
        }
    ];

    const techStack = [
        { name: 'React 19', icon: Code2 },
        { name: 'TanStack Query', icon: Database },
        { name: 'Node.js & Express', icon: Server },
        { name: 'MongoDB', icon: Layers },
        { name: 'PWA / Offline', icon: WifiOff },
        { name: 'Mobile First', icon: Smartphone }
    ];

    return (
        <div className={`bg-white overflow-hidden ${isRtl ? 'font-urdu' : ''}`}>
            {/* Hero Section - Digital Ecosystem */}
            <section className="relative py-32 flex items-center bg-slate-950 overflow-hidden">
                {/* Abstract Background */}
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10" />
                <div className="absolute top-0 right-0 w-1/2 h-full bg-linear-to-l from-shifa-blue/20 to-transparent blur-[120px]" />

                <div className="container mx-auto px-6 text-center relative z-10">
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-shifa-blue/10 rounded-full text-shifa-blue text-xs font-black uppercase tracking-widest mb-8 border border-shifa-blue/10 backdrop-blur-md"
                    >
                        <span className="w-2 h-2 rounded-full bg-shifa-blue animate-pulse" />
                        {isRtl ? 'ڈیجیٹل ایکو سسٹم' : 'Digital Ecosystem'}
                    </motion.div>

                    <motion.h1
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="text-5xl md:text-7xl font-black text-white tracking-tighter leading-[1.1] mb-8"
                    >
                        {isRtl ? 'پاکستان کا پہلا ڈیجیٹل' : "Building Pakistan's First"} <br />
                        <span className="text-transparent bg-clip-text bg-linear-to-r from-shifa-blue to-shifa-green">
                            {isRtl ? 'فارماسی ایکو سسٹم' : 'Digital Pharmacy Ecosystem'}
                        </span>
                    </motion.h1>
                    <p className="text-xl text-slate-400 font-medium max-w-2xl mx-auto leading-relaxed">
                        {isRtl
                            ? 'ہم صرف ریکارڈ نہیں رکھتے، ہم میڈیکل اسٹورز کو جدید ٹیکنالوجی سے لیس کرتے ہیں۔'
                            : 'Moving beyond simple record-keeping to a robust operating system designed to professionalize the retail pharmacy sector.'}
                    </p>
                </div>
            </section>

            {/* Three Pillars */}
            <section className="py-24 bg-white relative -mt-20">
                <div className="container mx-auto px-6 relative z-20">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {pillars.map((pillar, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.1 }}
                                className="p-8 rounded-[2.5rem] border border-slate-100 bg-white shadow-xl shadow-slate-200/50 hover:shadow-2xl hover:shadow-shifa-blue/10 transition-all group"
                            >
                                <div className={`w-14 h-14 ${pillar.bg} rounded-2xl flex items-center justify-center mb-6 text-white`}>
                                    <pillar.icon className={`w-7 h-7 ${pillar.color}`} />
                                </div>
                                <div className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                                    {pillar.problem}
                                </div>
                                <h3 className="text-2xl font-black text-slate-900 mb-4">{pillar.title}</h3>
                                <p className="text-slate-500 font-medium leading-relaxed">
                                    {pillar.desc}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Why ShifaHub (Stats) */}
            <section className="py-32 bg-slate-50 relative overflow-hidden">
                <div className="container mx-auto px-6 relative z-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
                        <div>
                            <span className="text-shifa-green font-black tracking-[0.2em] text-xs uppercase mb-4 block">
                                {isRtl ? 'کارکردگی' : 'PERFORMANCE'}
                            </span>
                            <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-8">
                                {isRtl ? 'انجینئرڈ برائے' : 'Engineered for'} <br />
                                <span className="text-shifa-blue">{isRtl ? 'ریزیلینس' : 'Resilience'}</span>
                            </h2>
                            <p className="text-slate-500 text-lg leading-relaxed mb-8 font-medium">
                                {isRtl
                                    ? 'مہنگے ہارڈویئر کی ضرورت نہیں۔ شفاہب کسی بھی براؤزر پر چلتا ہے اور انٹرنیٹ کے بغیر بھی کام کرتا ہے۔'
                                    : 'Most pharmacy software requires expensive hardware or high-speed internet. ShifaHub runs on any modern browser and utilizes Service Workers to ensure zero data loss during load-shedding.'}
                            </p>
                            <div className="flex items-center gap-4">
                                <span className="px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-bold flex items-center gap-2 shadow-sm">
                                    <Lock className="w-4 h-4 text-shifa-green" />
                                    AES-256 Encryption
                                </span>
                                <span className="px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-bold flex items-center gap-2 shadow-sm">
                                    <Database className="w-4 h-4 text-shifa-blue" />
                                    Daily Backups
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-8">
                            {stats.map((s, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    whileInView={{ opacity: 1, scale: 1 }}
                                    whileHover={{ scale: 1.05 }}
                                    transition={{ duration: 0.3, delay: i * 0.1 }}
                                    className="bg-white border border-slate-100 p-8 rounded-3xl shadow-xl shadow-slate-200/50 group"
                                >
                                    <p className="text-3xl md:text-4xl font-black text-slate-900 mb-2 group-hover:text-shifa-blue transition-colors">
                                        {s.value}
                                    </p>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s.label}</p>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Core Values */}
            <section className="py-32 bg-slate-900 relative">
                <div className="absolute top-0 right-0 w-1/3 h-full bg-linear-to-l from-shifa-blue/10 to-transparent blur-[100px]" />
                <div className="container mx-auto px-6 relative z-10">
                    <div className="text-center mb-20">
                        <span className="text-shifa-blue font-black tracking-[0.2em] text-xs uppercase mb-4 block">
                            {isRtl ? 'اقدار' : 'OUR DNA'}
                        </span>
                        <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight">
                            {isRtl ? 'بنیادی اقدار' : 'Core Values'}
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {values.map((v, i) => (
                            <motion.div
                                key={i}
                                whileHover={{ y: -10 }}
                                className="bg-white/5 backdrop-blur-xl p-10 rounded-[2.5rem] border border-white/5 hover:border-shifa-blue/30 transition-all cursor-pointer group"
                            >
                                <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-8 text-shifa-blue group-hover:bg-shifa-blue group-hover:text-white transition-all duration-300">
                                    <v.icon className="w-8 h-8" />
                                </div>
                                <h4 className="text-2xl font-black text-white mb-4 tracking-tight">{v.title}</h4>
                                <p className="text-slate-400 font-medium leading-relaxed">{v.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Technical Pedigree */}
            <section className="py-24 border-t border-slate-200 bg-white">
                <div className="container mx-auto px-6">
                    <p className="text-center text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-12">
                        {isRtl ? 'ٹیکنالوجی اسٹیک' : 'POWERED BY MODERN TECH STACK'}
                    </p>
                    <div className="flex flex-wrap justify-center gap-8 md:gap-16 opacity-70 grayscale hover:grayscale-0 transition-all duration-500">
                        {techStack.map((tech, i) => (
                            <div key={i} className="flex flex-col items-center gap-3 group">
                                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center group-hover:bg-shifa-blue/5 transition-colors border border-slate-100">
                                    <tech.icon className="w-8 h-8 text-slate-400 group-hover:text-shifa-blue transition-colors" />
                                </div>
                                <span className="text-xs font-bold text-slate-400 group-hover:text-slate-600">{tech.name}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default About;