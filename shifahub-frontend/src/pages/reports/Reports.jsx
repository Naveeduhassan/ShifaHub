import React from 'react';
import { motion } from 'framer-motion';
import {
    BarChart3, Database, ShieldAlert, Zap,
    ChevronRight, Activity, Landmark, TrendingUp, AlertTriangle, CheckCircle2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import api from '../../utils/axios';
import Skeleton from '../../components/ui/Skeleton';

const ReportsHub = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const isRtl = i18n.language === 'ur';

    const { data: stats, isLoading } = useQuery({
        queryKey: ['executive-store-stats'],
        queryFn: async () => {
            const res = await api.get('/store/stats');
            return res.data;
        }
    });

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat(isRtl ? 'ur-PK' : 'en-PK', {
            style: 'currency',
            currency: 'PKR',
            maximumFractionDigits: 0
        }).format(amount || 0);
    };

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
            pro: true,
            metric: {
                label: isRtl ? 'آج کی سیلز' : "Today's Revenue",
                value: isLoading ? '...' : formatCurrency(stats?.todaySales),
                sub: isLoading ? '...' : `${stats?.todayCount || 0} Transactions today`
            }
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
            pro: true,
            metric: {
                label: isRtl ? 'توجہ طلب اسٹاک' : 'Action Required',
                value: isLoading ? '...' : (stats?.lowStockCount + stats?.expiringCount) || 0,
                sub: isLoading ? '...' : `${stats?.lowStockCount || 0} Low | ${stats?.expiringCount || 0} Expiring`
            },
            metricWarning: (stats?.lowStockCount + stats?.expiringCount) > 0
        },
        {
            id: 'finance',
            title: isRtl ? 'مالیاتی صحت (CFO)' : 'Financial Health (CFO)',
            desc: isRtl ? 'ادھار اور واجب الادا رقوم کا انتظام' : 'Credit risk monitoring, aging reports, and liquidity ratio analysis.',
            icon: ShieldAlert,
            path: '/dashboard/reports/financial-health',
            color: 'bg-violet-600',
            bg: 'bg-violet-50',
            shadow: 'shadow-violet-200',
            pro: true,
            metric: {
                label: isRtl ? 'ماہانہ خالص منافع' : 'Monthly Net Profit',
                value: isLoading ? '...' : formatCurrency(stats?.netProfit),
                sub: isLoading ? '...' : `Gross: ${formatCurrency(stats?.grossProfit)}`
            }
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
            pro: true,
            metric: {
                label: isRtl ? 'ماہانہ کارکردگی' : 'System Utilization',
                value: isLoading ? '...' : `${stats?.monthlySales ? Math.min(100, (stats?.todaySales / (stats?.monthlySales / 30)) * 100).toFixed(0) : 0}%`,
                sub: isLoading ? '...' : 'vs Daily Average Velocity'
            }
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
            <div className="bg-slate-900 p-10 md:p-16 rounded-[4rem] text-white relative overflow-hidden shadow-2xl shadow-indigo-200/50">
                <div className="absolute top-0 right-0 p-20 opacity-10 pointer-events-none">
                    <Activity className="w-64 h-64 text-indigo-400 blur-2xl animate-pulse" />
                </div>

                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-12">
                    <div className="space-y-4">
                        <div className="flex items-center gap-3 bg-white/10 w-fit px-4 py-1.5 rounded-full border border-white/10 backdrop-blur-md">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                            <span className="text-[10px] font-black uppercase tracking-widest">{isRtl ? 'انٹیلی جنس ہب فعال ہے' : 'Executive Dashboard Active'}</span>
                        </div>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-none text-transparent bg-clip-text bg-gradient-to-r from-white to-indigo-200">
                            {isRtl ? 'رپورٹس کمانڈ سینٹر' : 'Executive Summary'}
                        </h1>
                        <p className="text-indigo-200/80 font-medium text-lg max-w-2xl leading-relaxed">
                            {isRtl ? 'آپ کے میڈیکل اسٹور کے ڈیٹا کا مکمل اور جدید تجزیہ۔' : 'Real-time health check of your pharmacy. Click any module to dive deeper.'}
                        </p>
                    </div>

                    <div className="hidden lg:flex items-center gap-10 bg-white/5 p-8 rounded-3xl border border-white/10 backdrop-blur-sm">
                        <div className="text-right">
                            {isLoading ? <Skeleton className="w-32 h-10 bg-white/10 mb-2" /> : (
                                <p className="text-4xl font-black text-emerald-400 font-mono tracking-tighter">
                                    {formatCurrency(stats?.monthlySales)}
                                </p>
                            )}
                            <p className="text-indigo-200/60 font-black text-[10px] uppercase tracking-widest mt-1">
                                {isRtl ? 'ماہانہ آمدنی' : 'MTD Revenue'}
                            </p>
                        </div>
                        <div className="w-px h-16 bg-white/10" />
                        <div className="text-left">
                            <p className="text-3xl font-black text-indigo-100 italic">99.9%</p>
                            <p className="text-indigo-200/60 font-black text-[10px] uppercase tracking-widest mt-1">{isRtl ? 'ڈیٹاکی درستگی' : 'Data Accuracy'}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Grid of Intelligence Modules */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8">
                {modules.map((mod, idx) => (
                    <motion.div
                        key={mod.id}
                        whileHover={{ y: -8, scale: 1.01 }}
                        onClick={() => navigate(mod.path)}
                        className="bg-white p-8 md:p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 cursor-pointer group relative overflow-hidden flex flex-col justify-between transition-all"
                    >
                        <div className="absolute top-0 right-0 p-8">
                            <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 px-4 py-2 rounded-full">
                                <TrendingUp className="w-4 h-4 text-slate-400" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Module</span>
                            </div>
                        </div>

                        <div>
                            <div className={`${mod.bg} w-20 h-20 rounded-[2rem] flex items-center justify-center mb-8 shadow-inner group-hover:scale-110 group-hover:rotate-3 transition-all duration-500`}>
                                <mod.icon className={`${mod.color.replace('bg-', 'text-')} w-10 h-10`} />
                            </div>
                            <h3 className="text-3xl font-black text-slate-900 tracking-tight mb-3 leading-tight">{mod.title}</h3>
                            <p className="text-slate-500 font-medium text-sm leading-relaxed max-w-[85%] mb-8">{mod.desc}</p>
                        </div>

                        {/* Executive Micro-Stat */}
                        <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100/50 mb-8 flex items-center justify-between">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">{mod.metric.label}</p>
                                <p className={`text-2xl font-black tracking-tight ${mod.metricWarning ? 'text-rose-500' : 'text-slate-900'}`}>{mod.metric.value}</p>
                                <p className="text-xs font-bold text-slate-400 mt-1">{mod.metric.sub}</p>
                            </div>
                            {mod.metricWarning ? (
                                <div className="w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center">
                                    <AlertTriangle className="w-6 h-6 text-rose-500" />
                                </div>
                            ) : (
                                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center">
                                    <Activity className="w-6 h-6 text-slate-300" />
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-between mt-auto">
                            <span className="text-sm font-black text-indigo-600 opacity-0 group-hover:opacity-100 -translate-x-4 group-hover:translate-x-0 transition-all duration-300">
                                Open Report Report
                            </span>
                            <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white group-hover:shadow-lg group-hover:shadow-indigo-600/20 transition-all">
                                <ChevronRight className={`w-6 h-6 transition-transform ${isRtl ? 'rotate-180' : ''}`} />
                            </div>
                        </div>

                        <div className="absolute -bottom-10 -right-10 opacity-[0.02] group-hover:opacity-[0.06] group-hover:scale-110 transition-all pointer-events-none">
                            <mod.icon className="w-64 h-64" />
                        </div>
                    </motion.div>
                ))}
            </div>

            <div className="bg-gradient-to-br from-indigo-50 to-white border border-indigo-100/50 p-8 rounded-[3rem] flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-lg shadow-indigo-100/20">
                <div className="flex items-center gap-6">
                    <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-md shadow-indigo-200/20 border border-indigo-50">
                        <CheckCircle2 className="text-emerald-500 w-6 h-6" />
                    </div>
                    <div>
                        <h4 className="text-xl font-black text-slate-900 tracking-tight">Platform Governance Active</h4>
                        <p className="text-slate-500 font-bold text-xs tracking-tight mt-1">All monitoring systems are operational.</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 bg-white px-6 py-4 rounded-2xl border border-slate-100">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-xs font-black text-slate-500 tracking-tight">Cloud Sync</span>
                    </div>
                    <div className="w-px h-4 bg-slate-100" />
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-shifa-blue" />
                        <span className="text-xs font-black text-slate-500 tracking-tight">Audit Ledger</span>
                    </div>
                    <div className="w-px h-4 bg-slate-100" />
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-indigo-500" />
                        <span className="text-xs font-black text-slate-500 tracking-tight">SSL Security</span>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default ReportsHub;

