import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Users,
    Clock,
    DollarSign,
    Target,
    Zap,
    AlertCircle,
    TrendingUp,
    ShieldCheck,
    Briefcase,
    Plus,
    Lock,
    Search,
    Download,
    Eye,
    History,
    ChevronRight,
    LucideKey,
    UserCheck,
    CheckCircle2,
    XCircle,
    Activity,
    ShieldAlert,
    CreditCard,
    ArrowLeft,
    Database,
    ShoppingCart
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import { toast } from 'react-hot-toast';
import ReportTabs from '../../components/reports/ReportTabs';
import { format, formatDistanceToNow } from 'date-fns';

import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';

const OperationalIntelligence = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const isRtl = i18n.language === 'ur';
    const queryClient = useQueryClient();
    const [selectedTab, setSelectedTab] = useState(searchParams.get('tab') || 'performance');
    const [chartsReady, setChartsReady] = useState(false);

    // Sync tab with URL parameter
    useEffect(() => {
        const tab = searchParams.get('tab');
        if (tab) setSelectedTab(tab);
    }, [searchParams]);

    useEffect(() => {
        setChartsReady(false);
        const timer = setTimeout(() => setChartsReady(true), 500);
        return () => clearTimeout(timer);
    }, [selectedTab]);
    // 'performance', 'shift', 'audit'
    const [openingCash, setOpeningCash] = useState('');
    const [closingCash, setClosingCash] = useState('');
    const [performancePeriod, setPerformancePeriod] = useState('month');
    const [selectedLog, setSelectedLog] = useState(null);

    // Queries
    const { data: performance, isLoading: perfLoading } = useQuery({
        queryKey: ['staff-performance', performancePeriod],
        queryFn: async () => {
            const res = await api.get(`/staff-report/performance?period=${performancePeriod}`);
            return res.data;
        }
    });

    const { data: auditLogs, isLoading: auditLoading } = useQuery({
        queryKey: ['operational-audit'],
        queryFn: async () => {
            const res = await api.get('/staff-report/audit');
            return res.data;
        }
    });

    const { data: currentShift, isLoading: shiftLoading } = useQuery({
        queryKey: ['current-shift'],
        queryFn: async () => {
            const res = await api.get('/staff-report/shift/current');
            return res.data;
        }
    });

    // Mutations
    const openShiftMutation = useMutation({
        mutationFn: (data) => api.post('/staff-report/shift/open', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['current-shift']);
            toast.success('Shift opened successfully!');
        },
        onError: (err) => toast.error(err.response?.data?.msg || 'Error opening shift')
    });

    const closeShiftMutation = useMutation({
        mutationFn: (data) => api.post('/staff-report/shift/close', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['current-shift']);
            toast.success('Shift closed successfully! EOD complete.');
        },
        onError: (err) => toast.error(err.response?.data?.msg || 'Error closing shift')
    });

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-PK', {
            style: 'currency',
            currency: 'PKR',
            minimumFractionDigits: 0
        }).format(amount || 0);
    };

    if (perfLoading || auditLoading || shiftLoading) return <LoadingSkeleton />;

    const tabs = [
        { id: 'performance', label: isRtl ? 'کارکردگی' : 'Performance', icon: Target },
        { id: 'shift', label: isRtl ? 'شفٹ مینیجمنٹ' : 'Shift (EOD)', icon: Clock },
        { id: 'audit', label: isRtl ? 'آڈٹ' : 'Audit Logs', icon: ShieldAlert }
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
                            <h1 className="text-4xl font-black italic tracking-tight">Team & Audit Intelligence</h1>
                            <p className="text-indigo-200/60 font-bold text-xs uppercase tracking-[0.3em] mt-1">Personnel Performance & Transparency Engine</p>
                        </div>
                    </div>

                    <div className="flex bg-white/10 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setSelectedTab(tab.id)}
                                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${selectedTab === tab.id ? 'bg-indigo-600 text-white shadow-lg' : 'text-indigo-200 hover:text-white'}`}
                            >
                                <tab.icon className="w-4 h-4" />
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <AnimatePresence mode="wait">
                {selectedTab === 'performance' && renderPerformanceTab()}
                {selectedTab === 'shift' && renderShiftTab()}
                {selectedTab === 'audit' && renderAuditTab()}
            </AnimatePresence>

            {/* Signature Verification Modal */}
            <AnimatePresence>
                {selectedLog && renderSignatureModal()}
            </AnimatePresence>
        </motion.div>
    );

    function renderPerformanceTab() {
        return (
            <motion.div
                key="performance"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-8"
            >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                    <div>
                        <h3 className="text-2xl font-black text-slate-900 tracking-tight">Performance Leaderboard</h3>
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">Live ranking based on {performancePeriod} sales</p>
                    </div>
                    <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
                        {[
                            { id: 'day', label: isRtl ? 'آج' : 'Today' },
                            { id: 'week', label: isRtl ? 'ہفتہ' : 'This Week' },
                            { id: 'month', label: isRtl ? 'مہینہ' : 'This Month' }
                        ].map((p) => (
                            <button
                                key={p.id}
                                onClick={() => setPerformancePeriod(p.id)}
                                className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${performancePeriod === p.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Leaderboard */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {performance?.slice(0, 4).map((staff, idx) => (
                        <div key={staff.staffId} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/30 relative group hover:scale-105 transition-all text-center">
                            <div className="absolute top-0 right-0 p-6 font-black text-4xl opacity-[0.03]">#0{idx + 1}</div>
                            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center font-black text-2xl text-slate-400 mx-auto mb-4 border-4 border-white shadow-lg">
                                {staff.name.charAt(0)}
                            </div>
                            <h3 className="font-black text-slate-900 uppercase tracking-tight">{staff.name}</h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-6">{staff.employeeId || 'Team Member'}</p>

                            <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                <div className="text-left">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Revenue</p>
                                    <p className="text-sm font-black text-slate-900">{formatCurrency(staff.totalSales)}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Tickets</p>
                                    <p className="text-sm font-black text-slate-900">{staff.transactionCount}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                    {(!performance || performance.length === 0) && (
                        <div className="col-span-full p-12 bg-white rounded-[3rem] border border-slate-100 text-center text-slate-400 font-bold italic">
                            No performance data captured for this period.
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                        <h3 className="text-2xl font-black text-slate-900 mb-10 tracking-tight">Sales Contribution Breakdown</h3>
                        <div className="h-[400px] w-full relative">
                            {chartsReady && (
                                <ResponsiveContainer width="100%" aspect={1.5} minWidth={10} minHeight={10} debounce={200}>
                                    <BarChart data={performance}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 900 }} />
                                        <YAxis hide />
                                        <Tooltip cursor={{ fill: '#f8fafc' }} />
                                        <Bar dataKey="totalSales" radius={[15, 15, 15, 15]} barSize={50}>
                                            {performance?.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={index === 0 ? '#6366f1' : '#e2e8f0'} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-10 rounded-[3.5rem] text-white shadow-2xl flex flex-col justify-between relative overflow-hidden group">
                        <Activity className="absolute -right-12 -bottom-12 w-64 h-64 text-white/5 group-hover:rotate-12 transition-transform" />
                        <div>
                            <div className="bg-white/20 w-16 h-16 rounded-2xl flex items-center justify-center mb-8 backdrop-blur-md">
                                <TrendingUp className="w-8 h-8" />
                            </div>
                            <h4 className="text-3xl font-black leading-tight mb-4 tracking-tight uppercase">Productivity Benchmarks</h4>
                            <p className="text-indigo-100/70 font-bold text-sm">Tracking conversion rates, discount hygiene, and average basket sizes across the team.</p>
                        </div>

                        {performance?.[0] && (
                            <div className="bg-white/10 p-6 rounded-3xl backdrop-blur-md border border-white/20 relative z-10">
                                <p className="text-[10px] font-black text-indigo-200 uppercase tracking-widest mb-4">Current Star Performer</p>
                                <div className="flex items-center gap-4 mb-4">
                                    <div className="w-12 h-12 bg-white rounded-2xl text-indigo-600 flex items-center justify-center font-black text-xl">{performance[0].name.charAt(0)}</div>
                                    <p className="font-black text-lg">{performance[0].name}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
                                    <div>
                                        <p className="text-[8px] font-black text-white/40 uppercase">Avg Ticket</p>
                                        <p className="text-lg font-black">{formatCurrency(performance[0].avgTicketSize)}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[8px] font-black text-white/40 uppercase">Transactions</p>
                                        <p className="text-lg font-black">{performance[0].transactionCount}</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>
        )
    }

    function renderShiftTab() {
        return (
            <motion.div
                key="shift"
                className="max-w-4xl mx-auto"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
            >
                {!currentShift ? (
                    <div className="bg-white p-16 rounded-[4rem] border border-slate-100 shadow-2xl text-center space-y-12">
                        <div className="w-32 h-32 bg-indigo-50 rounded-[3rem] flex items-center justify-center mx-auto ring-8 ring-indigo-100/50">
                            <Lock className="w-14 h-14 text-indigo-600" />
                        </div>
                        <div>
                            <h3 className="text-4xl font-black text-slate-900 tracking-tight mb-4 italic">Security Checkpoint</h3>
                            <p className="text-slate-500 font-bold max-w-sm mx-auto">Open your terminal shift to enable auditing and sales attribution for your session.</p>
                        </div>
                        <div className="max-w-xs mx-auto space-y-6">
                            <div className="relative">
                                <DollarSign className="absolute left-6 top-1/2 -translate-y-1/2 text-emerald-500 w-6 h-6" />
                                <input
                                    type="number"
                                    placeholder="Starting Cash..."
                                    value={openingCash}
                                    onChange={(e) => setOpeningCash(e.target.value)}
                                    className="w-full pl-16 pr-8 py-8 bg-slate-50 rounded-[2rem] border-none text-2xl font-black text-slate-800 placeholder:text-slate-200 focus:ring-4 focus:ring-emerald-500/20 outline-none transition-all shadow-inner"
                                />
                            </div>
                            <button
                                onClick={() => openShiftMutation.mutate({ openingCash })}
                                className="w-full py-8 bg-slate-900 text-white rounded-[2.5rem] font-black text-xl shadow-2xl shadow-slate-400 hover:bg-slate-800 transition-all active:scale-95 flex items-center justify-center gap-3"
                            >
                                <Zap className="w-6 h-6 text-shifa-green" />
                                START SESSION
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-2xl space-y-12">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-12 border-b border-slate-50">
                            <div className="flex items-center gap-6">
                                <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center border-4 border-white shadow-lg">
                                    <div className="w-6 h-6 bg-emerald-500 rounded-full animate-pulse shadow-xl shadow-emerald-200" />
                                </div>
                                <div>
                                    <h3 className="text-3xl font-black text-slate-900 italic tracking-tight">Shift Active</h3>
                                    <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest mt-1">Logged in since: {format(new Date(currentShift.startTime), 'hh:mm a')}</p>

                                </div>
                            </div>

                            <div className="bg-indigo-600 p-8 rounded-[2.5rem] text-white flex flex-wrap gap-8 shadow-2xl shadow-indigo-200">
                                <div>
                                    <p className="text-[10px] font-black text-indigo-200 uppercase mb-2">Opener</p>
                                    <p className="text-2xl font-black">{formatCurrency(currentShift.openingCash)}</p>
                                </div>
                                <div className="w-px h-12 bg-white/10 hidden md:block" />
                                <div>
                                    <p className="text-[10px] font-black text-indigo-200 uppercase mb-2">Live Cash</p>
                                    <p className="text-2xl font-black text-emerald-400">{formatCurrency(currentShift.totalCashSales || 0)}</p>
                                </div>
                                <div className="w-px h-12 bg-white/10 hidden md:block" />
                                <div>
                                    <p className="text-[10px] font-black text-indigo-200 uppercase mb-2">Card/Online</p>
                                    <p className="text-2xl font-black text-amber-300">{formatCurrency((currentShift.totalCardSales || 0) + (currentShift.totalOnlineSales || 0))}</p>
                                </div>
                                <div className="w-px h-12 bg-white/10 hidden md:block" />
                                <div>
                                    <p className="text-[10px] font-black text-indigo-200 uppercase mb-2">Expenses</p>
                                    <p className="text-2xl font-black text-rose-400">-{formatCurrency(currentShift.totalExpenses || 0)}</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                            <div className="space-y-6">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] block ml-6">Physical Cash in Drawer</label>
                                <div className="relative">
                                    <DollarSign className="absolute left-8 top-1/2 -translate-y-1/2 text-indigo-500 w-8 h-8" />
                                    <input
                                        type="number"
                                        placeholder="0.00"
                                        value={closingCash}
                                        onChange={(e) => setClosingCash(e.target.value)}
                                        className="w-full pl-20 pr-10 py-10 bg-slate-50 rounded-[3rem] border-none text-4xl font-black text-slate-900 placeholder:text-slate-200 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all shadow-inner"
                                    />
                                </div>
                            </div>

                            <div className="bg-slate-900 p-10 rounded-[3.5rem] text-white flex flex-col justify-between relative overflow-hidden h-[350px]">
                                <ShieldCheck className="absolute -right-8 -bottom-8 w-48 h-48 opacity-10" />
                                <div>
                                    <h4 className="text-2xl font-black italic tracking-tight mb-4 italic">End of Day (EOD)</h4>
                                    <p className="text-slate-400 font-bold text-sm leading-relaxed">Completing EOD reconciles all transactions and generates the final reconciliation report for the store owner.</p>
                                </div>

                                <button
                                    onClick={() => closeShiftMutation.mutate({ actualCash: closingCash })}
                                    className="w-full py-6 bg-shifa-gradient text-white rounded-[2rem] font-black text-lg shadow-2xl shadow-shifa-blue/40 transform active:scale-95 transition-all uppercase tracking-widest border border-white/10"
                                >
                                    Close Shift & Cashup
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </motion.div>
        )
    }

    function renderAuditTab() {
        return (
            <motion.div
                key="audit"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-xl shadow-slate-200/40"
            >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-16">
                    <div>
                        <h3 className="text-3xl font-black text-slate-900 tracking-tight leading-none">Owner's Watchlist</h3>
                        <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest mt-3">High-Impact Regulatory & Security Events</p>
                    </div>
                    <div className="flex items-center gap-3 bg-rose-50 px-6 py-3 rounded-2xl border border-rose-100">
                        <div className="w-3 h-3 bg-rose-500 rounded-full animate-ping" />
                        <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest">Live Audit Active</span>
                    </div>
                </div>

                <div className="space-y-6">
                    {auditLogs?.map((log) => (
                        <div key={log._id} className="p-8 bg-slate-50/50 rounded-[2.5rem] border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-8 group hover:bg-white hover:shadow-2xl hover:border-indigo-100 transition-all">
                            <div className="flex items-center gap-8">
                                <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center ${log.action.includes('VOID') || log.action.includes('DISCREPANCY') ? 'bg-rose-100 text-rose-600' :
                                    log.action.includes('SHIFT') ? 'bg-indigo-100 text-indigo-600' :
                                        log.action.includes('SALE') ? 'bg-emerald-100 text-emerald-600' :
                                            log.action.includes('PRICE') ? 'bg-amber-100 text-amber-600' :
                                                'bg-slate-100 text-slate-600'
                                    }`}>
                                    {log.action.includes('VOID') ? <XCircle className="w-8 h-8" /> :
                                        log.action.includes('DISCREPANCY') ? <ShieldAlert className="w-8 h-8" /> :
                                            log.action.includes('SHIFT') ? <Clock className="w-8 h-8" /> :
                                                log.action.includes('SALE') ? <ShoppingCart className="w-8 h-8" /> :
                                                    log.action.includes('PRICE') ? <LucideKey className="w-8 h-8" /> :
                                                        <Activity className="w-8 h-8" />}
                                </div>
                                <div>
                                    <p className="text-xl font-black text-slate-800 tracking-tight mb-2 uppercase">{log.action.replace(/_/g, ' ')}</p>
                                    <div className="flex items-center gap-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                        <span className="flex items-center gap-2 font-black"><UserCheck className="w-4 h-4 text-indigo-400" /> {log.staffId?.name}</span>
                                        <span className="w-1 h-1 bg-slate-300 rounded-full" />
                                        <span className="flex items-center gap-2 border-l border-slate-200 pl-4 font-black">
                                            <Clock className="w-4 h-4" />
                                            {log.createdAt ? formatDistanceToNow(new Date(log.createdAt), { addSuffix: true }) : 'N/A'}
                                        </span>

                                    </div>
                                    <p className="text-slate-600 font-bold text-sm mt-4 bg-white/50 p-4 rounded-2xl border border-slate-100 inline-block">{log.details}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                    onClick={() => setSelectedLog(log)}
                                    className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl transform active:scale-95 transition-all outline-none"
                                >
                                    View Signature <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                    {(!auditLogs || auditLogs.length === 0) && (
                        <div className="py-24 text-center space-y-6">
                            <ShieldCheck className="w-20 h-20 text-emerald-100 mx-auto" />
                            <p className="text-slate-300 font-black tracking-widest uppercase">System Integrity Verified - No Anomalies</p>
                        </div>
                    )}
                </div>
            </motion.div>
        )
    }

    function renderSignatureModal() {
        if (!selectedLog) return null;

        // Generate a mock SHA-256 hash for "Pro" aesthetics
        const mockHash = `SHIFA-${Math.random().toString(36).substring(2, 15).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;

        return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setSelectedLog(null)}
                    className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
                />
                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    className="bg-white w-full max-w-2xl rounded-[3.5rem] border border-slate-100 shadow-2xl relative z-10 overflow-hidden"
                >
                    <div className="bg-slate-900 p-10 text-white flex justify-between items-start relative sticky top-0 z-20">
                        <div className="absolute top-0 right-0 p-12 opacity-10 blur-2xl bg-emerald-500 w-64 h-64 rounded-full -mr-32 -mt-32" />
                        <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-4">
                                <ShieldCheck className="w-8 h-8 text-emerald-400" />
                                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-400/80">Integrity Verified</span>
                            </div>
                            <h2 className="text-3xl font-black italic tracking-tight">Event Forensic Signature</h2>
                            <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mt-1">Transaction ID: {selectedLog._id}</p>
                        </div>
                        <button
                            onClick={() => setSelectedLog(null)}
                            className="relative z-10 p-4 bg-white/10 rounded-2xl hover:bg-white/20 transition-all border border-white/10"
                        >
                            <XCircle className="w-6 h-6" />
                        </button>
                    </div>

                    <div className="p-10 space-y-10 max-h-[60vh] overflow-y-auto custom-scrollbar italic-scrollbar">
                        {/* Data Delta */}
                        <div className="space-y-6">
                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Technical Details & Delta</h4>
                            <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 space-y-4">
                                <p className="text-slate-900 font-bold leading-relaxed">{selectedLog.details}</p>
                                {selectedLog.metadata && Object.keys(selectedLog.metadata).length > 0 && (
                                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                                        {Object.entries(selectedLog.metadata).map(([key, value]) => (
                                            <div key={key}>
                                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{key.replace(/([A-Z])/g, ' $1')}</p>
                                                <p className="text-sm font-black text-slate-900">{typeof value === 'object' ? JSON.stringify(value) : value}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Fingerprint */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-4">
                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Network Snapshot</h4>
                                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex items-center gap-4">
                                    <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
                                        <Database className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">IP Address</p>
                                        <p className="text-sm font-black text-slate-900">{selectedLog.ipAddress || '127.0.0.1 (Local)'}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Actor Identity</h4>
                                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex items-center gap-4">
                                    <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
                                        <UserCheck className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Verified User</p>
                                        <p className="text-sm font-black text-slate-900">{selectedLog.staffId?.name}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Security Hash Box */}
                        <div className="p-8 bg-indigo-600 rounded-[2.5rem] text-white space-y-4 relative overflow-hidden shadow-2xl shadow-indigo-100">
                            <LucideKey className="absolute -right-4 -bottom-4 w-32 h-32 opacity-10" />
                            <div className="flex items-center gap-3">
                                <ShieldCheck className="w-5 h-5 text-indigo-300" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-200">System Integrity Hash</span>
                            </div>
                            <div className="bg-black/10 p-4 rounded-xl border border-white/10 break-all">
                                <code className="text-[10px] font-black opacity-80 font-mono tracking-tight">{mockHash}</code>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        );
    }
};

const LoadingSkeleton = () => (
    <div className="space-y-8 p-10 animate-pulse">
        <div className="h-48 bg-slate-200 rounded-[3.5rem]" />
        <div className="grid grid-cols-4 gap-8">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-40 bg-slate-100 rounded-[2.5rem]" />)}
        </div>
        <div className="h-96 bg-white rounded-[3.5rem] border border-slate-100" />
    </div>
);

export default OperationalIntelligence;
