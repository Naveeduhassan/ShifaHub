import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LayoutDashboard,
    AlertTriangle,
    TrendingUp,
    TrendingDown,
    FileText,
    PieChart as PieIcon,
    ArrowUpRight,
    ArrowDownRight,
    Search,
    Download,
    Phone,
    User,
    Calendar,
    DollarSign,
    ShieldAlert,
    ShieldCheck,
    ArrowLeft,
    Activity,
    CreditCard,
    Briefcase
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
    PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
    BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import ReportTabs from '../../components/reports/ReportTabs';

const FinancialHealth = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const isRtl = i18n.language === 'ur';
    const [activeTab, setActiveTab] = useState('summary'); // 'summary', 'receivables', 'payables'
    const [chartsReady, setChartsReady] = useState(false);

    useEffect(() => {
        setChartsReady(false);
        const timer = setTimeout(() => setChartsReady(true), 500);
        return () => clearTimeout(timer);
    }, [activeTab]);
    const [searchTerm, setSearchTerm] = useState('');
    const [auditLoading, setAuditLoading] = useState(false);

    const handleCapitalAudit = async () => {
        try {
            setAuditLoading(true);
            const response = await api.get('/financial-report/capital-audit-pdf', {
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Capital-Audit-${format(new Date(), 'yyyy-MM-dd')}.pdf`);

            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.success('Capital Audit PDF Generated');
        } catch (err) {
            console.error('Audit Generation Failed:', err);
            toast.error('Failed to generate audit report');
        } finally {
            setAuditLoading(false);
        }
    };

    // Queries
    const { data: health, isLoading: healthLoading } = useQuery({
        queryKey: ['financial-health'],
        queryFn: async () => {
            const res = await api.get('/financial-report/health-metrics');
            return res.data;
        }
    });

    const { data: riskReport, isLoading: riskLoading } = useQuery({
        queryKey: ['customer-risk'],
        queryFn: async () => {
            const res = await api.get('/financial-report/customer-risk');
            return res.data;
        }
    });

    const { data: agingReport, isLoading: agingLoading } = useQuery({
        queryKey: ['supplier-aging'],
        queryFn: async () => {
            const res = await api.get('/financial-report/supplier-aging');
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

    const isLoading = healthLoading || riskLoading || agingLoading;

    if (isLoading) return <LoadingSkeleton />;

    const tabs = [
        { id: 'summary', label: isRtl ? 'خلاصہ' : 'CFO Summary', icon: LayoutDashboard },
        { id: 'receivables', label: isRtl ? 'وصولی' : 'Khata (Receivables)', icon: TrendingUp },
        { id: 'payables', label: isRtl ? 'ادائیگی' : 'Ledger (Payables)', icon: TrendingDown }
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
            <div className="bg-slate-900 p-10 rounded-[3.5rem] text-white relative overflow-hidden shadow-2xl shadow-indigo-100">
                <div className="absolute top-0 right-0 p-20 opacity-10 blur-3xl bg-indigo-500 w-96 h-96 rounded-full -mr-48 -mt-48" />

                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                    <div className="flex items-center gap-6">
                        <button
                            onClick={() => navigate('/dashboard/reports')}
                            className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center hover:bg-white/20 transition-all border border-white/10"
                        >
                            <ArrowLeft className={`w-6 h-6 ${isRtl ? 'rotate-180' : ''}`} />
                        </button>
                        <div>
                            <h1 className="text-4xl font-black italic tracking-tight">Financial Health Pro</h1>
                            <p className="text-indigo-200/60 font-bold text-xs uppercase tracking-[0.3em] mt-1">Virtual CFO & Liquidity Intelligence</p>
                        </div>
                    </div>

                    <div className="flex bg-white/10 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg' : 'text-indigo-200 hover:text-white'}`}
                            >
                                <tab.icon className="w-4 h-4" />
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <AnimatePresence mode="wait">
                {activeTab === 'summary' && renderSummaryTab()}
                {activeTab === 'receivables' && renderReceivablesTab()}
                {activeTab === 'payables' && renderPayablesTab()}
            </AnimatePresence>
        </motion.div>
    );

    function renderSummaryTab() {
        return (
            <motion.div
                key="summary"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-8"
            >
                {/* Liquidity Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {[
                        { label: 'Total Receivables', val: health?.assets?.receivables, icon: ArrowUpRight, color: 'emerald', sub: 'Customer Khata' },
                        { label: 'Total Payables', val: health?.liabilities?.payables, icon: ArrowDownRight, color: 'rose', sub: 'Supplier Ledger' },
                        { label: 'Net Cash Flow', val: health?.monthlyCashFlow?.net, icon: Activity, color: 'indigo', sub: 'Last 30 Days' },
                        { label: 'Debt Ratio', val: (health?.ratios?.debtToAsset * 100).toFixed(1) + '%', icon: Briefcase, color: 'amber', sub: 'Leverage Index', isCurrency: false }
                    ].map((stat, i) => (
                        <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/20 group hover:-translate-y-2 transition-all">
                            <div className={`w-12 h-12 rounded-2xl bg-${stat.color}-50 flex items-center justify-center mb-6`}>
                                <stat.icon className={`text-${stat.color === 'emerald' ? 'emerald-600' : stat.color === 'rose' ? 'rose-600' : stat.color === 'indigo' ? 'indigo-600' : 'amber-600'} w-6 h-6`} />
                            </div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
                            <p className="text-2xl font-black text-slate-900 leading-none">
                                {stat.isCurrency === false ? stat.val : formatCurrency(stat.val)}
                            </p>
                            <p className="text-[10px] font-bold text-slate-400 mt-3">{stat.sub}</p>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                        <h3 className="text-2xl font-black text-slate-900 mb-10 tracking-tight italic">Liability vs Asset Balance</h3>
                        <div className="h-[400px] w-full relative">
                            {chartsReady && (
                                <ResponsiveContainer width="100%" aspect={1} minWidth={10} minHeight={10} debounce={200}>
                                    <PieChart>
                                        <Pie
                                            data={[
                                                { name: 'Receivables', value: health?.assets?.receivables || 0 },
                                                { name: 'Payables', value: health?.liabilities?.payables || 0 }
                                            ]}
                                            innerRadius={100}
                                            outerRadius={140}
                                            paddingAngle={15}
                                            dataKey="value"
                                        >
                                            <Cell fill="#10b981" />
                                            <Cell fill="#f43f5e" />
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>

                    <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 flex flex-col justify-between">
                        <div>
                            <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center mb-8 shadow-xl">
                                <ShieldCheck className="text-shifa-green w-8 h-8" />
                            </div>
                            <h3 className="text-3xl font-black tracking-tight italic mb-4">Cash Position</h3>
                            <p className="text-slate-500 font-bold text-sm leading-relaxed mb-8">Maintain a high receivable-to-payable ratio to ensure operational agility and supplier trust.</p>
                        </div>

                        <div className="space-y-6">
                            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Next 7 Day Forecast</p>
                                <div className="flex items-center gap-2">
                                    <TrendingUp className="text-emerald-500 w-5 h-5" />
                                    <p className="text-xl font-black text-slate-900">Stable</p>
                                </div>
                            </div>
                            <button
                                onClick={handleCapitalAudit}
                                disabled={auditLoading}
                                className={`w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-xl shadow-slate-300 transition-all ${auditLoading ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.02] active:scale-[0.98]'}`}
                            >
                                {auditLoading ? 'Generating Audit...' : 'Full Capital Audit'}
                            </button>
                        </div>
                    </div>
                </div>
            </motion.div>
        )
    }

    function renderReceivablesTab() {
        const filteredRisk = riskReport?.filter(c =>
            c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.phone.includes(searchTerm)
        );

        return (
            <motion.div
                key="receivables"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-8"
            >
                <div className="bg-emerald-600 p-12 rounded-[4rem] text-white shadow-2xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-8">
                    <TrendingUp className="absolute -right-8 -bottom-8 w-64 h-64 text-white/5" />
                    <div className="relative z-10">
                        <h3 className="text-4xl font-black italic tracking-tight mb-4">Customer Credit Risk</h3>
                        <p className="text-emerald-100 font-bold max-w-sm">Monitoring outstanding balances and payment delay patterns to prevent bad debt and maintain liquidity.</p>
                    </div>
                    <div className="relative z-10 text-right">
                        <p className="text-[10px] font-black text-emerald-200 uppercase tracking-[0.3em] mb-2">Total Outstanding</p>
                        <p className="text-5xl font-black tracking-tight italic">{formatCurrency(health?.assets?.receivables)}</p>
                    </div>
                </div>

                <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                    <div className="flex items-center gap-4 mb-8 bg-slate-50 p-4 rounded-3xl border border-slate-100 w-full lg:w-96">
                        <Search className="w-5 h-5 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search by name or phone..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-transparent border-none focus:ring-0 text-sm font-bold text-slate-900 w-full placeholder:text-slate-300"
                        />
                    </div>

                    <div className="overflow-x-auto rounded-[2rem]">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-100">
                                <tr>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Customer</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Risk Level</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Outstanding</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Last Payment</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {filteredRisk?.map((customer, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-8 py-6">
                                            <p className="font-black text-slate-800 tracking-tight">{customer.name}</p>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{customer.phone}</p>
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest ${customer.riskLevel === 'Critical' ? 'bg-rose-100 text-rose-600' :
                                                customer.riskLevel === 'High' ? 'bg-orange-100 text-orange-600' :
                                                    customer.riskLevel === 'Medium' ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
                                                }`}>
                                                {customer.riskLevel}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6 font-black text-slate-900">{formatCurrency(customer.balance)}</td>
                                        <td className="px-8 py-6 font-bold text-slate-500">
                                            {customer.lastPaymentDate ? formatDistanceToNow(new Date(customer.lastPaymentDate), { addSuffix: true }) : 'No History'}

                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <button
                                                onClick={() => navigate(`/dashboard/ledger/customer?id=${customer.id}`)}
                                                className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-900 hover:text-white transition-all flex items-center gap-2 text-[10px] font-black uppercase tracking-widest ml-auto"
                                            >
                                                View Ledger <ArrowLeft className={`w-4 h-4 ${isRtl ? '' : 'rotate-180'}`} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </motion.div>
        )
    }

    function renderPayablesTab() {
        const flattenedItems = Object.keys(agingReport || {}).flatMap(key => agingReport[key].items);
        const filteredPayables = flattenedItems.filter(item =>
            item.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.company.toLowerCase().includes(searchTerm.toLowerCase())
        );

        return (
            <motion.div
                key="payables"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-8"
            >
                <div className="bg-rose-600 p-12 rounded-[4rem] text-white shadow-2xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-8">
                    <TrendingDown className="absolute -right-8 -bottom-8 w-64 h-64 text-white/5" />
                    <div className="relative z-10">
                        <h3 className="text-4xl font-black italic tracking-tight mb-4">Supplier Aging Analysis</h3>
                        <p className="text-rose-100 font-bold max-w-sm">Managing current liabilities and credit terms with distributors. Proactive planning reduces stock-out risks.</p>
                    </div>
                    <div className="relative z-10 text-right">
                        <p className="text-[10px] font-black text-rose-200 uppercase tracking-[0.3em] mb-2">Total Payables</p>
                        <p className="text-5xl font-black tracking-tight italic">{formatCurrency(health?.liabilities?.payables)}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    {agingReport && Object.keys(agingReport).map((key, i) => (
                        <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/20 text-center">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{agingReport[key].label}</p>
                            <p className={`text-2xl font-black ${i === 3 ? 'text-rose-600' : 'text-slate-900'}`}>{formatCurrency(agingReport[key].value)}</p>
                            <p className="text-[10px] font-bold text-slate-400 mt-2">{agingReport[key].count} Entries</p>
                        </div>
                    ))}
                </div>

                <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                    <div className="flex items-center gap-4 mb-8 bg-slate-50 p-4 rounded-3xl border border-slate-100 w-full lg:w-96">
                        <Search className="w-5 h-5 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Filter by supplier or company..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-transparent border-none focus:ring-0 text-sm font-bold text-slate-900 w-full placeholder:text-slate-300"
                        />
                    </div>

                    <div className="overflow-x-auto rounded-[2rem]">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Supplier / Company</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Amount Due</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Aging</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Invoice Date</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {filteredPayables.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-8 py-6">
                                            <p className="font-black text-slate-800 tracking-tight">{item.supplierName}</p>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.company}</p>
                                        </td>
                                        <td className="px-8 py-6 font-black text-slate-900">{formatCurrency(item.amount)}</td>
                                        <td className="px-8 py-6">
                                            <span className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest ${item.daysOld > 90 ? 'bg-rose-100 text-rose-600' :
                                                item.daysOld > 60 ? 'bg-orange-100 text-orange-600' :
                                                    item.daysOld > 30 ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
                                                }`}>
                                                {item.daysOld} Days Overdue
                                            </span>
                                        </td>
                                        <td className="px-8 py-6 font-bold text-slate-500">{format(new Date(item.date), 'dd MMM yyyy')}</td>

                                        <td className="px-8 py-6 text-right">
                                            <button
                                                onClick={() => navigate(`/dashboard/ledger/supplier?id=${item.supplierId}`)}
                                                className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-900 hover:text-white transition-all flex items-center gap-2 text-[10px] font-black uppercase tracking-widest ml-auto"
                                            >
                                                Manage <ArrowLeft className={`w-4 h-4 ${isRtl ? '' : 'rotate-180'}`} />
                                            </button>
                                        </td>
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

const LoadingSkeleton = () => (
    <div className="space-y-8 p-10 animate-pulse">
        <div className="h-48 bg-slate-900 rounded-[3.5rem]" />
        <div className="grid grid-cols-4 gap-8">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-40 bg-slate-100 rounded-[2.5rem]" />)}
        </div>
        <div className="h-[500px] bg-white rounded-[3.5rem] border border-slate-100" />
    </div>
);

export default FinancialHealth;
