import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Package,
    AlertCircle,
    TrendingUp,
    TrendingDown,
    RefreshCw,
    Search,
    Filter,
    ArrowUpRight,
    Calendar,
    ShoppingCart,
    ShieldCheck,
    Download,
    XCircle,
    Zap,
    ArrowLeft,
    Clock
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    PieChart, Pie, Cell, ResponsiveContainer, Tooltip
} from 'recharts';
import api from '../../utils/axios';
import Skeleton from '../../components/ui/Skeleton';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';
import ReportTabs from '../../components/reports/ReportTabs';

const InventoryIntelligence = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const isRtl = i18n.language === 'ur';
    const [activeTab, setActiveTab] = useState('velocity'); // 'velocity', 'expiry', 'reorder'
    const [period, setPeriod] = useState('30');
    const [searchTerm, setSearchTerm] = useState('');
    const [highlightId] = useState(new URLSearchParams(window.location.search).get('highlight'));
    const [chartsReady, setChartsReady] = useState(false);

    useEffect(() => {
        setChartsReady(false);
        const timer = setTimeout(() => setChartsReady(true), 500);
        return () => clearTimeout(timer);
    }, [activeTab]);

    // 1. Valuation Summary
    const { data: valuation, isLoading: valLoading } = useQuery({
        queryKey: ['inventory-valuation'],
        queryFn: async () => {
            const res = await api.get('/inventory-report/valuation');
            return res.data;
        }
    });

    // 2. Velocity Data
    const { data: velocity, isLoading: velLoading } = useQuery({
        queryKey: ['inventory-velocity', period],
        queryFn: async () => {
            const res = await api.get(`/analytics/inventory-velocity?days=${period}`);
            return res.data;
        }
    });

    // 3. Expiry Data
    const { data: expiryData, isLoading: expLoading } = useQuery({
        queryKey: ['expiry-heatmap'],
        queryFn: async () => {
            const res = await api.get('/inventory-report/expiry-heatmap');
            return res.data;
        }
    });

    // 4. Reorder Data
    const { data: reorderList, isLoading: reorderLoading } = useQuery({
        queryKey: ['reorder-list', period],
        queryFn: async () => {
            const res = await api.get(`/inventory-report/reorder-list?daysLookback=${period}`);
            return res.data;
        }
    });

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-PK', {
            style: 'currency',
            currency: 'PKR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount || 0);
    };

    const isLoading = valLoading || velLoading || expLoading || reorderLoading;

    if (isLoading) return <InventorySkeleton />;

    const tabs = [
        { id: 'velocity', label: isRtl ? 'رفتار' : 'Sales Velocity', icon: TrendingUp },
        { id: 'expiry', label: isRtl ? 'میعاد ختم' : 'Expiry Ledger', icon: Calendar },
        { id: 'reorder', label: isRtl ? 'آرڈر مینیجر' : 'PO Builder', icon: ShoppingCart }
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-8 pb-12 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            <ReportTabs />

            {/* Pro Header */}
            <div className="bg-slate-900 p-10 rounded-[3.5rem] text-white relative overflow-hidden shadow-2xl shadow-emerald-100">
                <div className="absolute top-0 right-0 p-20 opacity-10 blur-3xl bg-emerald-500 w-96 h-96 rounded-full -mr-48 -mt-48" />

                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                    <div className="flex items-center gap-6">
                        <button
                            onClick={() => navigate('/dashboard/reports')}
                            className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center hover:bg-white/20 transition-all border border-white/10"
                        >
                            <ArrowLeft className={`w-6 h-6 ${isRtl ? 'rotate-180' : ''}`} />
                        </button>
                        <div>
                            <h1 className="text-4xl font-black italic tracking-tight">Inventory Intelligence</h1>
                            <p className="text-emerald-200/60 font-bold text-xs uppercase tracking-[0.3em] mt-1">Data-Driven Asset Valuation & Flow Engine</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                        <div className="flex bg-white/10 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
                            {tabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab.id ? 'bg-emerald-600 text-white shadow-lg' : 'text-emerald-200 hover:text-white'}`}
                                >
                                    <tab.icon className="w-4 h-4" />
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                        <select
                            value={period}
                            onChange={(e) => setPeriod(e.target.value)}
                            className="bg-white/10 p-3 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest outline-none cursor-pointer hover:bg-white/20"
                        >
                            <option value="30" className="text-slate-900">30D Analysis</option>
                            <option value="90" className="text-slate-900">90D Analysis</option>
                            <option value="180" className="text-slate-900">180D Analysis</option>
                        </select>
                    </div>
                </div>

                <div className="relative z-10 mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-sm">
                        <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-2">WAC Asset Valuation</p>
                        <p className="text-3xl font-black">{formatCurrency(valuation?.summary?.totalAssetValue)}</p>
                        <p className="text-[10px] text-white/40 font-bold mt-2">Weighted Average Cost weighted assessment</p>
                    </div>
                    <div className="bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-sm">
                        <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-2">Expiry Risk Capital</p>
                        <p className="text-3xl font-black">
                            {formatCurrency((expiryData?.expired?.value || 0) + (expiryData?.critical?.value || 0))}
                        </p>
                        <p className="text-[10px] text-white/40 font-bold mt-2">Capital locked in expired or near-expiry items</p>
                    </div>
                    <div className="bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-sm">
                        <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">Inventory Coverage</p>
                        <p className="text-3xl font-black">{valuation?.summary?.totalItems || 0}</p>
                        <p className="text-[10px] text-white/40 font-bold mt-2">Unique SKUs monitored across platform</p>
                    </div>
                </div>
            </div>

            <AnimatePresence mode="wait">
                {activeTab === 'velocity' && renderVelocityTab()}
                {activeTab === 'expiry' && renderExpiryTab()}
                {activeTab === 'reorder' && renderReorderTab()}
            </AnimatePresence>
        </motion.div>
    );

    function renderVelocityTab() {
        return (
            <motion.div
                key="velocity"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-8"
            >
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                        <div className="flex items-center justify-between mb-12">
                            <h3 className="text-2xl font-black text-slate-900 tracking-tight italic">Movement Distribution</h3>
                            <div className="flex gap-4">
                                <div className="flex items-center gap-2 text-[10px] font-black uppercase text-emerald-500"><div className="w-2 h-2 rounded-full bg-emerald-500" /> Fast</div>
                                <div className="flex items-center gap-2 text-[10px] font-black uppercase text-amber-500"><div className="w-2 h-2 rounded-full bg-amber-500" /> Slow</div>
                                <div className="flex items-center gap-2 text-[10px] font-black uppercase text-rose-500"><div className="w-2 h-2 rounded-full bg-rose-500" /> Dead</div>
                            </div>
                        </div>
                        <div className="h-[400px] w-full relative">
                            {chartsReady && (
                                <ResponsiveContainer width="100%" aspect={1} minWidth={10} minHeight={10} debounce={200}>
                                    <PieChart>
                                        <Pie
                                            data={[
                                                { name: 'Fast', value: velocity?.counts?.fastMovers || 0 },
                                                { name: 'Slow', value: velocity?.counts?.slowMovers || 0 },
                                                { name: 'Dead', value: velocity?.counts?.deadStock || 0 }
                                            ]}
                                            innerRadius={100}
                                            outerRadius={140}
                                            paddingAngle={10}
                                            dataKey="value"
                                        >
                                            <Cell fill="#10b981" />
                                            <Cell fill="#f59e0b" />
                                            <Cell fill="#ef4444" />
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>

                    <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 divide-y divide-slate-50">
                        <h3 className="text-2xl font-black text-slate-900 mb-8 tracking-tight italic">Top Velocity SKUs</h3>
                        {velocity?.fastMovers?.slice(0, 5).map((item, idx) => (
                            <div
                                key={idx}
                                onClick={() => navigate(`/dashboard/medicines?q=${encodeURIComponent(item.name)}&highlight=${item.id}`)}
                                className="py-6 flex items-center justify-between group cursor-pointer hover:bg-slate-50/50 -mx-4 px-4 rounded-2xl transition-all"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 font-black text-xs">#{idx + 1}</div>
                                    <div>
                                        <p className="font-black text-slate-800 tracking-tight group-hover:text-emerald-600 transition-colors">{item.name}</p>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.sold || 0} Units sold</p>
                                    </div>
                                </div>
                                <ArrowUpRight className="w-4 h-4 text-emerald-400 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                            </div>
                        ))}
                    </div>
                </div>
            </motion.div>
        )
    }

    function renderExpiryTab() {
        const categories = [
            { id: 'expired', color: 'rose', icon: XCircle },
            { id: 'critical', color: 'orange', icon: AlertCircle },
            { id: 'warning', color: 'amber', icon: Clock },
            { id: 'near', color: 'indigo', icon: Calendar },
            { id: 'safe', color: 'emerald', icon: ShieldCheck }
        ];

        return (
            <motion.div
                key="expiry"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-8"
            >
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                    {categories.map((cat) => (
                        <div key={cat.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/20 text-center relative overflow-hidden group">
                            <cat.icon className={`w-8 h-8 mx-auto mb-4 text-${cat.color === 'emerald' ? 'emerald-500' : cat.color === 'rose' ? 'rose-500' : cat.color === 'orange' ? 'orange-500' : cat.color === 'amber' ? 'amber-500' : 'indigo-500'}`} />
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{expiryData?.[cat.id]?.label}</p>
                            <p className={`text-2xl font-black text-${cat.color === 'emerald' ? 'emerald-600' : cat.color === 'rose' ? 'rose-600' : cat.color === 'orange' ? 'orange-600' : cat.color === 'amber' ? 'amber-600' : 'indigo-600'}`}>{expiryData?.[cat.id]?.count || 0}</p>
                            <p className="text-[10px] font-bold text-slate-400 mt-2">{formatCurrency(expiryData?.[cat.id]?.value)}</p>
                        </div>
                    ))}
                </div>

                <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                    <div className="flex items-center justify-between mb-10">
                        <h3 className="text-2xl font-black text-slate-900 tracking-tight italic leading-none">High-Risk Stock Ledger</h3>
                        <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
                            <button
                                onClick={() => toast.success('Filter: Action Required stock items')}
                                className="px-6 py-2 bg-white text-rose-600 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-rose-100 border border-rose-100"
                            >
                                Action Required
                            </button>
                            <button
                                onClick={() => toast('Historical archive coming soon', { icon: '⏳' })}
                                className="px-6 py-2 text-slate-400 font-black text-[10px] uppercase tracking-widest"
                            >
                                Historical
                            </button>
                        </div>
                    </div>

                    <div className="overflow-x-auto rounded-[2rem] border border-slate-50">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50/50">
                                <tr>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Product & Batch</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Quantity</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Expiry Date</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Estimated Loss</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {expiryData?.expired?.items?.slice(0, 10).map((item, idx) => (
                                    <tr
                                        key={idx}
                                        onClick={() => navigate(`/dashboard/medicines?q=${encodeURIComponent(item.name)}&highlight=${item.id}`)}
                                        className="hover:bg-rose-50/30 transition-colors cursor-pointer"
                                    >
                                        <td className="px-8 py-6">
                                            <p className="font-black text-slate-800 tracking-tight">{item.name}</p>
                                            <p className="text-[10px] font-bold text-rose-400 uppercase tracking-widest">Batch: {item.batchNumber}</p>
                                        </td>
                                        <td className="px-8 py-6 font-black text-slate-900">{item.quantity} Units</td>
                                        <td className="px-8 py-6">
                                            <span className="bg-rose-100 text-rose-600 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest">
                                                {format(new Date(item.expiry), 'dd MMM yyyy')}

                                            </span>
                                        </td>
                                        <td className="px-8 py-6 font-black text-rose-600">{formatCurrency(item.value)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </motion.div>
        )
    }

    function renderReorderTab() {
        return (
            <motion.div
                key="reorder"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8"
            >
                <div className="bg-indigo-600 p-12 rounded-[4rem] text-white shadow-2xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-8">
                    <Zap className="absolute -right-12 -bottom-12 w-64 h-64 text-white/5" />
                    <div className="relative z-10">
                        <h3 className="text-4xl font-black italic tracking-tight mb-4">Purchasing Optimizer</h3>
                        <p className="text-indigo-100/70 font-bold max-w-sm">Smart reordering based on historical sales velocity and minimum stock thresholds. Optimized for capital efficiency.</p>
                    </div>
                    <div className="relative z-10 text-right">
                        <p className="text-[10px] font-black text-indigo-200 uppercase tracking-[0.3em] mb-2">Estimated PO Capital</p>
                        <p className="text-5xl font-black tracking-tight italic">
                            {formatCurrency(reorderList?.reduce((acc, curr) => acc + curr.estimatedCost, 0))}
                        </p>
                    </div>
                </div>

                <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                    <div className="overflow-x-auto rounded-[2rem]">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-100">
                                <tr>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Medicine</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Coverage</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Current Stock</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Suggested Order</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Estimated Cost</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {reorderList?.map((item, idx) => (
                                    <tr
                                        key={idx}
                                        onClick={() => navigate(`/dashboard/medicines?q=${encodeURIComponent(item.name)}&highlight=${item.id}`)}
                                        className="hover:bg-slate-50/50 transition-colors cursor-pointer"
                                    >
                                        <td className="px-8 py-6 font-black text-slate-800 tracking-tight">{item.name}</td>
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-2">
                                                <span className={`w-2 h-2 rounded-full ${item.daysCoverage === '∞' ? 'bg-slate-300' : item.daysCoverage < 7 ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                                                <span className="font-bold text-slate-500">
                                                    {item.daysCoverage === '∞' ? 'Infinite Coverage' : `${item.daysCoverage} Days`}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 font-black text-slate-400">{item.currentStock} Units</td>
                                        <td className="px-8 py-6">
                                            <span className="bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl text-sm font-black italic">+{item.suggestedOrder}</span>
                                        </td>
                                        <td className="px-8 py-6 font-black text-slate-900">{formatCurrency(item.estimatedCost)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </motion.div>
        )
    }
};

const InventorySkeleton = () => (
    <div className="space-y-8 p-10 animate-pulse">
        <div className="h-48 bg-slate-900 rounded-[3.5rem]" />
        <div className="grid grid-cols-3 gap-8">
            {[1, 2, 3].map(i => <div key={i} className="h-40 bg-slate-100 rounded-[2.5rem]" />)}
        </div>
        <div className="h-[500px] bg-white rounded-[3.5rem] border border-slate-100" />
    </div>
);

export default InventoryIntelligence;
