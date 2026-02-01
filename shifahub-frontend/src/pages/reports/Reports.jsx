import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    BarChart3, Database, ShieldAlert, Zap,
    ChevronRight, Activity, Landmark
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const ReportsHub = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const isRtl = i18n.language === 'ur';

    const modules = [
        {
            id: 'sales',
            title: isRtl ? 'سیلز اور منافع' : 'Sales & Profitability',
            desc: isRtl ? 'فروخت، نفع اور نقصان کا مکمل تجزیہ' : 'Multi-dimensional analysis of revenue, gross margins, and net profitability.',
            icon: BarChart3,
            path: '/dashboard/reports/sales-analytics',
            color: 'bg-indigo-600',
            bg: 'bg-indigo-50',
            shadow: 'shadow-indigo-200',
            pro: true
        },
        {
            id: 'inventory',
            title: isRtl ? 'اسٹاک کی ذہانت' : 'Inventory Intelligence',
            desc: isRtl ? 'اسٹاک کی قیمت اور میعاد ختم ہونے کا اندازہ' : 'WAC asset valuation, expiry heat maps, and automated PO building.',
            icon: Database,
            path: '/dashboard/reports/inventory-intelligence',
            color: 'bg-emerald-600',
            bg: 'bg-emerald-50',
            shadow: 'shadow-emerald-200',
            pro: true
        },
        {
            id: 'finance',
            title: isRtl ? 'مالیاتی صحت (CFO)' : 'Financial Health (CFO)',
            desc: isRtl ? 'ادھار اور واجب الادا رقوم کا انتظام' : 'Credit risk monitoring, aging reports, and liquidity ratio analysis.',
            icon: ShieldAlert,
            path: '/dashboard/reports/financial-health',
            color: 'bg-violet-600',
            bg: 'bg-violet-50',
            shadow: 'shadow-rose-200',
            pro: true
        },
        {
            id: 'team',
            title: isRtl ? 'ٹیم اور آڈٹ' : 'Team & Audit Intel',
            desc: isRtl ? 'اسٹاف کی کارکردگی اور سیکیورٹی لاگز' : 'Individual sales velocity, EOD shift auditing, and security watchlist.',
            icon: Zap,
            path: '/dashboard/reports/operational-intelligence',
            color: 'bg-slate-900',
            bg: 'bg-slate-100',
            shadow: 'shadow-slate-200',
            pro: true
        }
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-12 pb-20 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            {/* Command Center Header */}
            <div className="bg-slate-900 p-16 rounded-[4rem] text-white relative overflow-hidden shadow-2xl shadow-indigo-200/50">
                <div className="absolute top-0 right-0 p-20 opacity-10 pointer-events-none">
                    <Activity className="w-64 h-64 text-indigo-400 blur-2xl animate-pulse" />
                </div>

                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-12">
                    <div className="space-y-4">
                        <div className="flex items-center gap-3 bg-white/10 w-fit px-4 py-1.5 rounded-full border border-white/10 backdrop-blur-md">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                            <span className="text-[10px] font-black uppercase tracking-widest">{isRtl ? 'انٹیلی جنس ہب فعال ہے' : 'Intelligence Hub Active'}</span>
                        </div>
                        <h1 className="text-6xl font-black tracking-tight leading-none">
                            {isRtl ? 'رپورٹس کمانڈ سینٹر' : 'Intelligence Command Center'}
                        </h1>
                        <p className="text-indigo-200/60 font-medium text-lg max-w-2xl leading-relaxed">
                            {isRtl ? 'آپ کے میڈیکل اسٹور کے ڈیٹا کا مکمل اور جدید تجزیہ۔' : 'Access high-fidelity data analytics across clinical, financial, and operational verticals of your pharmacy.'}
                        </p>
                    </div>

                    <div className="hidden lg:flex items-center gap-6">
                        <div className="text-right">
                            <p className="text-4xl font-black text-emerald-400 italic font-urdu">{isRtl ? 'لاکھوں میں اثاثے' : 'PKR LAKHS'}</p>
                            <p className="text-indigo-200/40 font-black text-[10px] uppercase tracking-widest mt-1">{isRtl ? 'لائیواسیٹ ویلیویشن' : 'Live Asset Valuation'}</p>
                        </div>
                        <div className="w-px h-16 bg-white/10" />
                        <div className="text-left">
                            <p className="text-4xl font-black text-indigo-100 italic">99.9%</p>
                            <p className="text-indigo-200/40 font-black text-[10px] uppercase tracking-widest mt-1">{isRtl ? 'ڈیٹاکی درستگی' : 'Data Accuracy'}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Grid of Intelligence Modules */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-10">
                {modules.map((mod, idx) => (
                    <motion.div
                        key={mod.id}
                        whileHover={{ y: -12, scale: 1.02 }}
                        onClick={() => navigate(mod.path)}
                        className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/30 cursor-pointer group relative overflow-hidden flex flex-col justify-between min-h-[380px] transition-all"
                    >
                        <div className="absolute top-0 right-0 p-8">
                            <span className="bg-slate-100 text-slate-500 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-tight shadow-sm border border-slate-200">System Module</span>
                        </div>

                        <div>
                            <div className={`${mod.bg} w-20 h-20 rounded-[2rem] flex items-center justify-center mb-8 shadow-inner group-hover:scale-110 transition-transform duration-500`}>
                                <mod.icon className={`${mod.color.replace('bg-', 'text-')} w-10 h-10`} />
                            </div>
                            <h3 className="text-3xl font-black text-slate-900 tracking-tight mb-4 leading-tight">{mod.title}</h3>
                            <p className="text-slate-500 font-medium text-sm leading-relaxed max-w-[90%]">{mod.desc}</p>
                        </div>

                        <div className="pt-10 flex items-center gap-4 group-hover:translate-x-4 transition-transform duration-500">
                            <span className="text-xs font-black uppercase tracking-widest text-slate-400 group-hover:text-indigo-600">Analyze Matrix</span>
                            <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">
                                <ChevronRight className="w-6 h-6" />
                            </div>
                        </div>

                        <div className="absolute -bottom-8 -right-8 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity pointer-events-none">
                            <mod.icon className="w-48 h-48" />
                        </div>
                    </motion.div>
                ))}
            </div>

            <div className="bg-indigo-50/50 border border-indigo-100 p-10 rounded-[3.5rem] flex flex-col lg:flex-row lg:items-center justify-between gap-10">
                <div className="flex items-center gap-6">
                    <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-200/20">
                        <Landmark className="text-indigo-600 w-6 h-6" />
                    </div>
                    <div>
                        <h4 className="text-xl font-black text-slate-900 tracking-tight">Platform Governance</h4>
                        <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">System Health: Operational</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-8">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="text-xs font-black text-slate-600 tracking-tight">Cloud Backup Synced</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-shifa-blue" />
                        <span className="text-xs font-black text-slate-600 tracking-tight">Audit Ledger Encrypted</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-amber-500" />
                        <span className="text-xs font-black text-slate-600 tracking-tight">SSL Protection Active</span>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default ReportsHub;
