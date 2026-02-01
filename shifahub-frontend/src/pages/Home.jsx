// src/pages/Home.jsx
import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CloudOff, Globe, Zap, CheckCircle2, Sparkles, Star, ZapIcon, Shield, Database, TrendingUp, Lock, FileText, Search, Menu, ShoppingCart, Plus, Minus, X, AlertTriangle, LayoutGrid, WifiOff } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import api from '../utils/axios';
import { useEffect, useState } from 'react';

const Home = () => {
    const { t, i18n } = useTranslation();
    const { hash } = useLocation();
    const isRtl = i18n.language === 'ur';
    const [plans, setPlans] = useState([]);

    const DEFAULT_PLANS = [
        {
            _id: '1',
            name: 'Standard',
            price: 5000,
            durationType: 'monthly',
            features: ['Unlimited Medicines', 'Up to 5 Staff Users', 'POS & Retail Billing', 'Low Stock & Expiry Alerts', 'Basic Sales Reports']
        },
        {
            _id: '2',
            name: 'Professional',
            price: 12000,
            durationType: 'monthly',
            features: ['Everything in Standard', 'Up to 10 Staff Users', 'Customer & Supplier Ledgers', 'Expense Management', 'Advanced Financial Analytics', 'Profit/Loss Statements']
        },
        {
            _id: '3',
            name: 'Platinum Plus',
            price: 25000,
            durationType: 'monthly',
            features: ['Everything in Professional', 'Up to 20 Staff Users', 'Multi-Terminal Support', 'Audit Logs & Security Info', 'Global Catalog Priority', 'Dedicated Accounts Manager']
        }
    ];

    useEffect(() => {
        const fetchPlans = async () => {
            try {
                const res = await api.get('/subscription/public/plans');
                if (res.data.plans && res.data.plans.length > 0) {
                    setPlans(res.data.plans);
                } else {
                    setPlans(DEFAULT_PLANS);
                }
            } catch (err) {
                console.error('Fetch plans error:', err);
                setPlans(DEFAULT_PLANS);
            }
        };
        fetchPlans();
    }, []);

    return (
        <div className={`overflow-x-hidden ${isRtl ? 'font-urdu' : ''}`}>
            {/* Hero Section - Pro Upgrade */}
            <section className="relative pt-20 pb-32 flex items-center overflow-hidden bg-slate-50/50">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[150%] bg-white rounded-[100%] blur-[100px] -z-10" />

                <div className="container mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
                    <div className="lg:col-span-6 relative z-10 text-center lg:text-left">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-shifa-blue/10 rounded-full text-shifa-blue text-xs font-black uppercase tracking-widest mb-8 border border-shifa-blue/10"
                        >
                            <span className="w-2 h-2 rounded-full bg-shifa-blue animate-pulse" />
                            {isRtl ? 'فارماسی کا نیا نظام' : 'The Pharmacy Operating System'}
                        </motion.div>

                        <motion.h1
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter leading-[1.1] mb-8"
                        >
                            {isRtl ? 'نقصانات ختم کریں، کھاتہ سنبھالیں' : 'Eliminate Expiry Losses & Master Your'} <br />
                            <span className="text-transparent bg-clip-text bg-linear-to-r from-shifa-blue to-shifa-green">
                                {isRtl ? 'اپنا فارماسی کھاتہ' : "Pharmacy's Khata"}
                            </span>
                        </motion.h1>

                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="text-lg md:text-xl text-slate-500 font-medium max-w-xl mb-10 leading-relaxed"
                        >
                            {isRtl
                                ? 'ہمارے 15,000+ آئٹمز کے گلوبل کیٹلاگ کے ساتھ سیکنڈوں میں فروخت شروع کریں۔ دستی اندراج ختم کریں اور زیرو-لیگ سسٹم اپنائیں۔'
                                : 'Manage your Global Catalog of 15,000+ items with our Zero-Lag POS. Stop manual entry and start selling in seconds.'}
                        </motion.p>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="flex flex-col sm:flex-row items-center gap-6 justify-center lg:justify-start mb-12"
                        >
                            <Link
                                to="/auth/register"
                                className="bg-slate-900 text-white px-8 py-4 rounded-xl font-black text-base shadow-xl shadow-slate-900/20 hover:scale-105 transition-transform flex items-center gap-3"
                            >
                                {isRtl ? '30 دن کا مفت ٹرائل شروع کریں' : 'Start Your 30-Day Free Trial'}
                                <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                            </Link>
                            <a
                                href="#features"
                                className="text-slate-600 font-bold text-sm hover:text-shifa-blue transition-colors flex items-center gap-2"
                            >
                                <Zap className="w-4 h-4" />
                                {isRtl ? 'ڈیمو دیکھیں' : 'See How It Works'}
                            </a>
                        </motion.div>

                        {/* Trust Badges */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.5 }}
                            className="flex flex-wrap items-center justify-center lg:justify-start gap-4 md:gap-8 border-t border-slate-200 pt-8"
                        >
                            <div className="flex items-center gap-2 text-slate-400">
                                <Lock className="w-4 h-4 text-emerald-500" />
                                <span className="text-xs font-bold uppercase tracking-wider">AES-256 Encryption</span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-400">
                                <FileText className="w-4 h-4 text-shifa-blue" />
                                <span className="text-xs font-bold uppercase tracking-wider">Immutable Logs</span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-400">
                                <Globe className="w-4 h-4 text-purple-500" />
                                <span className="text-xs font-bold uppercase tracking-wider">99.9% Uptime</span>
                            </div>
                        </motion.div>
                    </div>

                    {/* Pro POS Mockup & Analytics */}
                    <div className="lg:col-span-6 mt-16 lg:mt-0 relative perspective-1000">
                        <motion.div
                            initial={{ rotateX: 10, rotateY: -10, scale: 0.9, opacity: 0 }}
                            animate={{ rotateX: 0, rotateY: 0, scale: 1, opacity: 1 }}
                            transition={{ duration: 0.8, type: 'spring' }}
                            className="relative z-10 bg-slate-900 rounded-3xl p-3 shadow-2xl shadow-slate-900/50 border border-slate-800"
                        >
                            {/* Fake Browser Bar - Store Focused */}
                            <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800 mb-2">
                                <div className="flex gap-1.5">
                                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                                </div>
                                <div className="flex-1 text-center">
                                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-800 rounded-md text-[10px] text-slate-400 font-mono">
                                        <Lock className="w-3 h-3 text-emerald-500" />
                                        shifahub.store/dashboard
                                    </div>
                                </div>
                            </div>

                            {/* UI Content */}
                            <div className="bg-slate-950 rounded-xl overflow-hidden flex h-[350px] md:h-[450px]">
                                {/* Sidebar */}
                                <div className="w-14 bg-slate-900 border-r border-slate-800 flex flex-col items-center py-4 gap-6">
                                    <div className="w-8 h-8 bg-shifa-blue rounded-lg flex items-center justify-center text-white font-bold">S</div>
                                    <LayoutGrid className="w-5 h-5 text-shifa-blue" />
                                    <ShoppingCart className="w-5 h-5 text-slate-600" />
                                    <Database className="w-5 h-5 text-slate-600" />
                                    <div className="flex-1" />
                                    {/* Live Status Dot */}
                                    <div className="relative group cursor-pointer">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 absolute top-0 right-0 animate-ping" />
                                        <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                                            <WifiOff className="w-4 h-4 text-emerald-500" />
                                        </div>
                                    </div>
                                </div>

                                {/* Main Area */}
                                <div className="flex-1 p-6 flex gap-6">
                                    <div className="flex-1 flex flex-col gap-4">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-white font-bold text-lg">Sales Point</h3>
                                            <div className="flex items-center gap-2">
                                                <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
                                                    <Search className="w-4 h-4 text-slate-500" />
                                                    <span className="text-xs text-slate-500">Panadol, Augmentin...</span>
                                                </div>
                                                <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400">
                                                    <Globe className="w-4 h-4" />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Medicine Grid - Pharmacy Specific */}
                                        <div className="grid grid-cols-2 gap-3">
                                            {[
                                                { name: 'Panadol CF', stock: 120, type: 'Tab', color: 'bg-blue-500' },
                                                { name: 'Augmentin 625', stock: 45, type: 'Syr', color: 'bg-purple-500' },
                                                { name: 'Brufen 400', stock: 8, type: 'Tab', color: 'bg-red-500', alert: true },
                                                { name: 'Ventolin', stock: 30, type: 'Inh', color: 'bg-teal-500' }
                                            ].map((med, i) => (
                                                <div key={i} className={`bg-slate-900 p-3 rounded-xl border ${med.alert ? 'border-red-500/50 bg-red-500/5' : 'border-slate-800'} group hover:border-shifa-blue/50 transition-all cursor-pointer`}>
                                                    <div className="flex justify-between items-start mb-2">
                                                        <div className={`h-2 w-8 ${med.color} rounded opacity-80`} />
                                                        {med.alert && <AlertTriangle className="w-3 h-3 text-red-500 animate-pulse" />}
                                                    </div>
                                                    <div className="font-bold text-slate-200 text-xs mb-0.5">{med.name}</div>
                                                    <div className={`text-[10px] ${med.alert ? 'text-red-400' : 'text-slate-500'}`}>{med.stock} in Stock</div>

                                                    <div className="mt-3 flex items-center justify-between">
                                                        <div className="px-1.5 py-0.5 rounded bg-slate-800 text-[9px] text-slate-400 uppercase">{med.type}</div>
                                                        <div className="w-5 h-5 rounded-md bg-shifa-blue text-white flex items-center justify-center text-[10px] shadow-lg shadow-shifa-blue/20">+</div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Cart & Analytics Panel */}
                                    <div className="w-56 flex flex-col gap-4">
                                        {/* Mini Cart */}
                                        <div className="bg-white rounded-xl p-4 flex flex-col shadow-lg flex-1">
                                            <div className="flex justify-between items-center mb-4">
                                                <div className="text-xs font-black text-slate-400 uppercase tracking-wider">Order #293</div>
                                                <div className="w-2 h-2 rounded-full bg-green-500" />
                                            </div>
                                            <div className="space-y-3 flex-1 overflow-hidden relative">
                                                <div className="flex items-center justify-between text-xs">
                                                    <div className="text-slate-800 font-bold">Panadol CF</div>
                                                    <div className="text-slate-500">x2</div>
                                                </div>
                                                <div className="flex items-center justify-between text-xs">
                                                    <div className="text-slate-800 font-bold">Brufen 400</div>
                                                    <div className="text-slate-500">x1</div>
                                                </div>
                                                <div className="absolute bottom-0 w-full h-8 bg-gradient-to-t from-white to-transparent" />
                                            </div>
                                            <div className="border-t border-slate-100 pt-3">
                                                <div className="flex justify-between items-center mb-2">
                                                    <span className="text-xs text-slate-500">Total</span>
                                                    <span className="text-lg font-black text-slate-900">Rs. 420</span>
                                                </div>
                                                <div className="w-full py-2 bg-slate-900 text-white text-center rounded-lg text-xs font-bold shadow-xl shadow-slate-900/20">
                                                    Checkout (F12)
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Floating Card 1: Expiry Alert (Enhanced) */}
                            <motion.div
                                animate={{ y: [0, -10, 0] }}
                                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                                className="absolute -left-12 top-20 bg-white/90 backdrop-blur-md p-4 rounded-2xl shadow-xl shadow-red-500/10 border border-white/20 w-52 z-20 hidden md:block"
                            >
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="p-2 bg-red-100 rounded-lg text-red-500">
                                        <AlertTriangle className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Expiry Warning</p>
                                        <p className="text-xs font-bold text-slate-900">Brufen 400 (Mg)</p>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                                    <span>Batch #B-921</span>
                                    <span className="text-red-500 font-bold">5 Days Left</span>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                    <div className="w-[85%] bg-red-500 h-full rounded-full animate-pulse" />
                                </div>
                                <div className="mt-2 text-[10px] text-shifa-blue font-bold text-right cursor-pointer hover:underline">
                                    Return to Supplier &rarr;
                                </div>
                            </motion.div>

                            {/* Floating Card 2: Sales Growth Analytics (New) */}
                            <motion.div
                                animate={{ y: [0, 10, 0] }}
                                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                                className="absolute -right-16 bottom-24 bg-slate-800/90 backdrop-blur-md p-5 rounded-2xl shadow-2xl shadow-black/30 border border-slate-700/50 w-64 z-20 hidden md:block"
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Weekly Revenue</p>
                                        <p className="text-2xl font-black text-white">Rs. 1.2M</p>
                                    </div>
                                    <div className="flex items-center gap-1 bg-emerald-500/20 px-2 py-1 rounded-lg border border-emerald-500/20">
                                        <TrendingUp className="w-3 h-3 text-emerald-400" />
                                        <span className="text-[10px] font-bold text-emerald-400">+18%</span>
                                    </div>
                                </div>

                                {/* SVG Line Chart */}
                                <div className="h-16 w-full relative">
                                    <svg viewBox="0 0 100 40" className="w-full h-full overflow-visible">
                                        {/* Gradient Defs */}
                                        <defs>
                                            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#22c55e" stopOpacity="0.5" />
                                                <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
                                            </linearGradient>
                                        </defs>
                                        {/* Area */}
                                        <path
                                            d="M0 35 L10 28 L20 32 L30 20 L40 25 L50 15 L60 18 L70 10 L80 12 L90 5 L100 8 V40 H0 Z"
                                            fill="url(#chartGradient)"
                                        />
                                        {/* Line */}
                                        <path
                                            d="M0 35 L10 28 L20 32 L30 20 L40 25 L50 15 L60 18 L70 10 L80 12 L90 5 L100 8"
                                            fill="none"
                                            stroke="#22c55e"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                        {/* Dots */}
                                        <circle cx="50" cy="15" r="2" fill="#fff" />
                                        <circle cx="90" cy="5" r="2" fill="#fff" />
                                    </svg>
                                </div>
                                <div className="flex justify-between mt-2 text-[9px] text-slate-500 font-bold uppercase">
                                    <span>Mon</span>
                                    <span>Wed</span>
                                    <span>Fri</span>
                                    <span>Sun</span>
                                </div>
                            </motion.div>

                        </motion.div>

                        {/* Background Splashes */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-shifa-gradient opacity-20 blur-[100px] -z-10 rounded-full" />
                    </div>
                </div>
            </section>

            {/* Features Section - Modernized with Micro-Visuals */}
            <section id="features" className="py-32 bg-slate-50 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-1/3 h-full bg-linear-to-l from-shifa-blue/5 to-transparent skew-x-12" />

                <div className="container mx-auto px-6 relative z-10">
                    <div className="text-center max-w-3xl mx-auto mb-20">
                        <span className="text-shifa-blue font-black tracking-[0.2em] text-xs uppercase mb-4 block">
                            {isRtl ? 'طاقتور فیچرز' : 'POWERFUL FEATURES'}
                        </span>
                        <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-6">
                            {isRtl ? 'آپ کا مکمل فارماسی سسٹم' : 'Everything You Need to Run a'} <br />
                            <span className="text-transparent bg-clip-text bg-linear-to-r from-shifa-blue to-shifa-green">
                                {isRtl ? 'ایک ہی جگہ پر' : 'Modern Pharmacy'}
                            </span>
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Feature 1: One-Click Onboarding */}
                        <motion.div
                            whileHover={{ y: -10 }}
                            className="p-1 rounded-[2.5rem] bg-linear-to-b from-blue-100 to-white shadow-xl shadow-slate-200/50 group"
                        >
                            <div className="bg-white rounded-[2.4rem] p-8 h-full relative overflow-hidden">
                                <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mb-6 text-blue-500">
                                    <Database className="w-7 h-7" />
                                </div>
                                <h3 className="text-2xl font-black text-slate-900 mb-3">One-Click Onboarding</h3>
                                <p className="text-slate-500 font-medium leading-relaxed mb-8 text-sm">
                                    Import 15,000+ medicines instantly from our Global Catalog.
                                </p>

                                {/* Micro-Visual: Scrolling List */}
                                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 relative h-32 overflow-hidden">
                                    <div className="absolute top-0 left-0 w-full h-8 bg-linear-to-b from-slate-50 to-transparent z-10" />
                                    <div className="absolute bottom-0 left-0 w-full h-8 bg-linear-to-t from-slate-50 to-transparent z-10" />
                                    <motion.div
                                        animate={{ y: [-20, -100] }}
                                        transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
                                        className="space-y-2"
                                    >
                                        {['Panadol 500mg', 'Augmentin 625mg', 'Brufen 400mg', 'Disprin Soluble', 'Flagyl 400mg', 'Zestril 10mg'].map((med, i) => (
                                            <div key={i} className="flex items-center gap-2 bg-white p-2 rounded-lg shadow-xs border border-slate-100">
                                                <div className="w-2 h-2 rounded-full bg-blue-400" />
                                                <div className="h-2 w-20 bg-slate-200 rounded" />
                                                <div className="ml-auto text-[8px] text-slate-400 font-bold"> IMPORTED</div>
                                            </div>
                                        ))}
                                    </motion.div>
                                </div>
                            </div>
                        </motion.div>

                        {/* Feature 2: Expiry Sentinel */}
                        <motion.div
                            whileHover={{ y: -10 }}
                            className="p-1 rounded-[2.5rem] bg-linear-to-b from-red-100 to-white shadow-xl shadow-slate-200/50 group"
                        >
                            <div className="bg-white rounded-[2.4rem] p-8 h-full relative overflow-hidden">
                                <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center mb-6 text-red-500">
                                    <Shield className="w-7 h-7" />
                                </div>
                                <h3 className="text-2xl font-black text-slate-900 mb-3">Expiry Sentinel</h3>
                                <p className="text-slate-500 font-medium leading-relaxed mb-8 text-sm">
                                    Automated AI alerts warn you before batches expire.
                                </p>

                                {/* Micro-Visual: Alert Popup */}
                                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 h-32 flex items-center justify-center relative">
                                    <motion.div
                                        animate={{ scale: [1, 1.05, 1] }}
                                        transition={{ duration: 2, repeat: Infinity }}
                                        className="bg-white p-3 rounded-xl shadow-lg border border-red-100 w-full max-w-[180px]"
                                    >
                                        <div className="flex items-center gap-2 mb-2">
                                            <div className="p-1.5 bg-red-100 rounded text-red-500">
                                                <AlertTriangle className="w-3 h-3" />
                                            </div>
                                            <span className="text-[10px] font-bold text-slate-700">Expiry Alert</span>
                                        </div>
                                        <div className="w-full bg-slate-100 h-1.5 rounded-full mb-1">
                                            <div className="w-[80%] bg-red-500 h-full rounded-full" />
                                        </div>
                                        <div className="text-[9px] text-red-500 font-bold text-right">Critically Low Life</div>
                                    </motion.div>
                                </div>
                            </div>
                        </motion.div>

                        {/* Feature 3: Khata 2.0 */}
                        <motion.div
                            whileHover={{ y: -10 }}
                            className="p-1 rounded-[2.5rem] bg-linear-to-b from-emerald-100 to-white shadow-xl shadow-slate-200/50 group"
                        >
                            <div className="bg-white rounded-[2.4rem] p-8 h-full relative overflow-hidden">
                                <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center mb-6 text-emerald-500">
                                    <TrendingUp className="w-7 h-7" />
                                </div>
                                <h3 className="text-2xl font-black text-slate-900 mb-3">Khata 2.0</h3>
                                <p className="text-slate-500 font-medium leading-relaxed mb-8 text-sm">
                                    Automated Supplier & Customer ledgers with 100% accuracy.
                                </p>

                                {/* Micro-Visual: Ledger Balancing */}
                                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 h-32 flex flex-col justify-center gap-2">
                                    <div className="flex justify-between items-center text-[10px] text-slate-500 px-2">
                                        <span>Total Payable</span>
                                        <span className="font-bold text-slate-900">Rs. 45,000</span>
                                    </div>
                                    <div className="bg-white p-2 rounded-lg border border-slate-200 flex items-center justify-between shadow-xs">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center text-[8px] text-emerald-600 font-bold">✓</div>
                                            <div className="h-2 w-12 bg-slate-200 rounded" />
                                        </div>
                                        <div className="text-[10px] font-bold text-emerald-500">+12,500</div>
                                    </div>
                                    <div className="bg-white p-2 rounded-lg border border-slate-200 flex items-center justify-between shadow-xs opacity-60">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-slate-100" />
                                            <div className="h-2 w-12 bg-slate-200 rounded" />
                                        </div>
                                        <div className="text-[10px] font-bold text-slate-400">Paid</div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Pricing Section */}
            <section id="pricing" className="py-32 bg-[#020617] relative overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-shifa-blue/10 blur-[120px] rounded-full -z-10" />

                <div className="container mx-auto px-6 relative z-10">
                    <div className="text-center max-w-3xl mx-auto mb-20">
                        <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight mb-6">
                            {isRtl ? 'اپنی کلینک کو بااختیار بنائیں' : 'Empower Your Clinic with'} <br />
                            <span className="text-transparent bg-clip-text bg-linear-to-r from-shifa-blue to-shifa-green">
                                {isRtl ? 'اگلی نسل کی انتظام کاری کے ساتھ' : 'Next-Gen Management'}
                            </span>
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-7xl mx-auto">
                        {plans.map((plan, i) => {
                            const isPro = plan.name === 'Professional';
                            return (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.1 }}
                                    className={`relative p-8 rounded-[2.5rem] border ${isPro ? 'border-shifa-blue/50 bg-slate-900/50' : 'border-slate-800 bg-slate-900/30'
                                        } backdrop-blur-sm flex flex-col group hover:border-shifa-blue/30 transition-all`}
                                >
                                    {isPro && (
                                        <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-gradient-to-r from-shifa-blue to-shifa-green rounded-full text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-shifa-blue/20">
                                            Best Value
                                        </div>
                                    )}

                                    <div className="mb-8">
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 ${isPro ? 'bg-shifa-blue/10 text-shifa-blue' : 'bg-slate-800 text-slate-400'
                                            }`}>
                                            {i === 0 ? <Shield className="w-6 h-6" /> : (i === 1 ? <Zap className="w-6 h-6" /> : <Star className="w-6 h-6" />)}
                                        </div>
                                        <h3 className="text-2xl font-black text-white mb-2">{plan.name}</h3>
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-4xl font-black text-white">
                                                Rs.{plan.price.toLocaleString()}
                                            </span>
                                            <span className="text-sm font-bold text-slate-500 uppercase">/ Month</span>
                                        </div>
                                    </div>

                                    {/* Features List */}
                                    <ul className="space-y-4 mb-10 flex-1">
                                        {plan.features?.map((feature, idx) => (
                                            <li key={idx} className="flex items-start gap-3 text-sm font-medium text-slate-400">
                                                <div className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${isPro ? 'bg-shifa-blue/20 text-shifa-blue' : 'bg-slate-800 text-slate-500'
                                                    }`}>
                                                    <CheckCircle2 className="w-2.5 h-2.5" />
                                                </div>
                                                {feature}
                                            </li>
                                        ))}
                                    </ul>

                                    {/* CTA Button */}
                                    <Link
                                        to="/auth/register"
                                        className={`w-full py-4 rounded-xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${isPro
                                            ? 'bg-gradient-to-r from-shifa-blue to-shifa-green text-white shadow-lg shadow-shifa-blue/20 hover:scale-[1.02]'
                                            : 'bg-white text-slate-900 hover:bg-slate-100'
                                            }`}
                                    >
                                        {isRtl ? 'مفت مہینہ حاصل کریں' : 'Claim Free Month'}
                                    </Link>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>

                <p className="text-center text-slate-600 text-[10px] uppercase tracking-widest mt-16 font-bold">
                    No credit card required to start. Cancel anytime during trial.
                </p>
            </section>

            {/* Stats Section - Enterprise Data */}
            <section className="py-32 bg-slate-900 relative overflow-hidden border-t border-slate-800">
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5" />
                <div className="container mx-auto px-6 relative z-10">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-12 text-center divide-y md:divide-y-0 md:divide-x divide-slate-800">
                        {[
                            { label: isRtl ? 'بھروسہ مند سٹورز' : 'Trusted Stores', value: '500+', sub: 'Across Pakistan' },
                            { label: isRtl ? 'روزانہ کی آمدنی' : 'Daily Volume', value: 'Rs. 9M+', sub: 'Processed Securely' },
                            { label: isRtl ? 'اپ ٹائم' : 'System Uptime', value: '99.99%', sub: 'Enterprise Grade' },
                            { label: isRtl ? 'سپورٹ' : 'Support', value: '24/7', sub: 'Dedicated Team' }
                        ].map((stat, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.1 }}
                                className="pt-8 md:pt-0 px-4"
                            >
                                <motion.div
                                    initial={{ scale: 0.5 }}
                                    whileInView={{ scale: 1 }}
                                    className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-linear-to-b from-white to-slate-500 tracking-tighter mb-2"
                                >
                                    {stat.value}
                                </motion.div>
                                <p className="text-white font-bold uppercase tracking-[0.2em] text-xs mb-1">{stat.label}</p>
                                <p className="text-slate-500 text-[10px] font-medium">{stat.sub}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Home;