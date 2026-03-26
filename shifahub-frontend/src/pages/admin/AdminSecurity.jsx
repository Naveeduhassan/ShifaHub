import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ShieldAlert, Shield, Search, Filter,
    Clock, Activity, User, Store as StoreIcon,
    AlertCircle, FileText, Lock, Globe,
    Unlock, Trash2, ShieldCheck, AlertTriangle,
    Zap, Cpu, BarChart3, Fingerprint, Eye,
    Plus, X, Ban, CheckCircle2
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import api from '../../utils/axios';

const AdminSecurity = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState('overview');
    const [page, setPage] = useState(1);
    const [auditSearch, setAuditSearch] = useState('');
    const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
    const [manualBlockData, setManualBlockData] = useState({ ip: '', reason: '', duration: 24 });

    // ─── Data Fetching ───
    const { data: overview, isLoading: loadingOverview } = useQuery({
        queryKey: ['security-overview'],
        queryFn: async () => {
            const res = await api.get('/security-center/overview');
            return res.data;
        }
    });

    const { data: anomalies, isLoading: loadingAnomalies } = useQuery({
        queryKey: ['security-anomalies'],
        queryFn: async () => {
            const res = await api.get('/security-center/anomalies');
            return res.data;
        }
    });

    const { data: blacklist, isLoading: loadingBlacklist } = useQuery({
        queryKey: ['security-blacklist'],
        queryFn: async () => {
            const res = await api.get('/security-center/blacklist');
            return res.data;
        }
    });

    const { data: auditData, isLoading: loadingAudit } = useQuery({
        queryKey: ['admin-audit-logs', page, auditSearch],
        queryFn: async () => {
            const res = await api.get('/super-admin/audit', {
                params: { page, limit: 20, search: auditSearch }
            });
            return res.data;
        }
    });

    // ─── Mutations ───
    const unblockMutation = useMutation({
        mutationFn: (ip) => api.delete(`/security-center/blacklist/${ip}`),
        onSuccess: (res) => {
            queryClient.invalidateQueries(['security-blacklist']);
            queryClient.invalidateQueries(['security-overview']);
            toast.success(res.data.msg);
        }
    });

    const blockMutation = useMutation({
        mutationFn: (data) => api.post('/security-center/blacklist', data),
        onSuccess: (res) => {
            queryClient.invalidateQueries(['security-blacklist']);
            queryClient.invalidateQueries(['security-overview']);
            setIsBlockModalOpen(false);
            setManualBlockData({ ip: '', reason: '', duration: 24 });
            toast.success(res.data.msg);
        },
        onError: (err) => toast.error(err.response?.data?.msg || 'Failed to block IP')
    });

    const resolveAnomalyMutation = useMutation({
        mutationFn: (id) => api.patch(`/security-center/anomalies/${id}/resolve`),
        onSuccess: (res) => {
            queryClient.invalidateQueries(['security-anomalies']);
            toast.success(res.data.msg);
        }
    });

    // ─── Helper Functions ───
    const getRiskColor = (score) => {
        if (score >= 80) return 'text-rose-600 bg-rose-50 border-rose-100';
        if (score >= 50) return 'text-amber-600 bg-amber-50 border-amber-100';
        return 'text-emerald-600 bg-emerald-50 border-emerald-100';
    };

    const getSeverityIcon = (score) => {
        if (score >= 80) return <AlertTriangle className="w-5 h-5 text-rose-600" />;
        if (score >= 50) return <ShieldAlert className="w-5 h-5 text-amber-600" />;
        return <ShieldCheck className="w-5 h-5 text-emerald-600" />;
    };

    if (loadingOverview || loadingAnomalies || loadingBlacklist) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
                <div className="relative">
                    <div className="w-16 h-16 border-4 border-shifa-blue/20 rounded-full animate-ping absolute inset-0" />
                    <Cpu className="w-16 h-16 text-shifa-blue animate-pulse" />
                </div>
                <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-sm">
                    {isRtl ? 'سیکورٹی میٹرکس اسکیننگ...' : 'Scanning Security Matrix...'}
                </p>
            </div>
        );
    }

    return (
        <div className={`space-y-8 ${isRtl ? 'font-urdu' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Lock className="text-shifa-blue w-10 h-10" />
                        {t('security')}
                    </h1>
                    <p className="text-slate-500 font-medium">
                        {isRtl ? 'پلیٹ فارم کی حفاظت اور خطرات کی نگرانی۔' : 'Platform-wide threat monitoring and automated mitigation.'}
                    </p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setIsBlockModalOpen(true)}
                        className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] flex items-center gap-3 shadow-xl shadow-slate-900/10 hover:bg-rose-600 transition-colors"
                    >
                        <Ban className="w-4 h-4" /> {isRtl ? 'آئی پی بلاک کریں' : 'Manual Block IP'}
                    </button>
                    <div className="hidden lg:flex bg-emerald-50 text-emerald-700 px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] items-center gap-3 border border-emerald-100">
                        <Zap className="w-4 h-4 fill-emerald-500" /> SIEM ACTIVE
                    </div>
                </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <motion.div whileHover={{ y: -5 }} className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/40 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                        <ShieldAlert className="w-16 h-16 text-rose-500" />
                    </div>
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center">
                            <Lock className="text-rose-500 w-6 h-6" />
                        </div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('blockedIps')}</span>
                    </div>
                    <h3 className="text-4xl font-black text-slate-900 tracking-tighter">{overview?.stats?.totalBlocked || 0}</h3>
                </motion.div>

                <motion.div whileHover={{ y: -5 }} className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/40 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                        <Zap className="w-16 h-16 text-amber-500" />
                    </div>
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center">
                            <Activity className="text-amber-500 w-6 h-6" />
                        </div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('threatsDetected')}</span>
                    </div>
                    <h3 className="text-4xl font-black text-slate-900 tracking-tighter">{overview?.stats?.totalAnomalies || 0}</h3>
                </motion.div>

                <motion.div whileHover={{ y: -5 }} className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/40 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                        <User className="w-16 h-16 text-shifa-blue" />
                    </div>
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                            <ShieldAlert className="text-shifa-blue w-6 h-6" />
                        </div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('failedLogins')}</span>
                    </div>
                    <h3 className="text-4xl font-black text-slate-900 tracking-tighter">{overview?.stats?.failedLogins24h || 0}</h3>
                </motion.div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-2 bg-white/50 p-2 rounded-2xl border border-slate-100 inline-flex flex-wrap">
                {[
                    { id: 'overview', label: t('securityOverview'), icon: Eye },
                    { id: 'anomalies', label: t('anomalies'), icon: Zap },
                    { id: 'blacklist', label: t('ipBlacklist'), icon: Trash2 },
                    { id: 'audit', label: t('auditLogs'), icon: FileText }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-6 py-3 rounded-xl flex items-center gap-2 text-xs font-black uppercase tracking-widest transition-all ${activeTab === tab.id
                            ? 'bg-slate-900 text-white shadow-xl shadow-slate-900/40'
                            : 'text-slate-500 hover:bg-slate-100'
                            }`}
                    >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                    </button>
                ))}
            </div>

            <AnimatePresence mode="wait">
                {/* ─── Overview & Anomalies Tab ─── */}
                {(activeTab === 'overview' || activeTab === 'anomalies') && (
                    <motion.div
                        key="anomalies-content"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="space-y-6"
                    >
                        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                            <h2 className="text-2xl font-black text-slate-900 mb-8 flex items-center gap-3">
                                <Zap className="text-amber-500 w-7 h-7" /> {t('anomalies')}
                            </h2>

                            <div className="space-y-4">
                                {anomalies?.events?.filter(e => !e.resolved).length > 0 ? anomalies.events.filter(e => !e.resolved).map((event, idx) => (
                                    <div key={event._id} className="p-6 bg-slate-50/50 rounded-[2rem] border border-transparent hover:border-slate-100 hover:bg-white transition-all group flex flex-col xl:flex-row xl:items-center justify-between gap-6">
                                        <div className="flex items-start gap-6">
                                            <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 ${getRiskColor(event.riskScore)}`}>
                                                {getSeverityIcon(event.riskScore)}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-3 mb-1">
                                                    <span className="text-sm font-black text-slate-900 uppercase tracking-tight">{event.type.replace(/_/g, ' ')}</span>
                                                    <div className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${getRiskColor(event.riskScore)}`}>
                                                        RISK: {event.riskScore}
                                                    </div>
                                                </div>
                                                <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-2xl">{event.details}</p>
                                                <div className="flex items-center gap-4 mt-3">
                                                    <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                                                        <Globe className="w-3 h-3 text-shifa-blue" /> IP: {event.ipAddress}
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                                                        <Clock className="w-3 h-3 text-slate-400" /> {new Date(event.createdAt).toLocaleString()}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => resolveAnomalyMutation.mutate(event._id)}
                                                className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all flex items-center gap-2"
                                            >
                                                <CheckCircle2 className="w-3 h-3" /> {isRtl ? 'حل ہو گیا' : 'Resolved'}
                                            </button>
                                            <button
                                                onClick={() => blockMutation.mutate({ ip: event.ipAddress, reason: `Blocked after anomaly: ${event.type}` })}
                                                className="px-4 py-2 bg-rose-50 text-rose-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-600 hover:text-white transition-all flex items-center gap-2"
                                            >
                                                <Ban className="w-3 h-3" /> {isRtl ? 'بلاک کریں' : 'Block IP'}
                                            </button>
                                        </div>
                                    </div>
                                )) : (
                                    <div className="text-center py-20 bg-slate-50/50 rounded-[2rem]">
                                        <ShieldCheck className="w-12 h-12 text-emerald-200 mx-auto mb-4" />
                                        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No active threats detected</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* ─── Blacklist Tab ─── */}
                {activeTab === 'blacklist' && (
                    <motion.div
                        key="blacklist-content"
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40"
                    >
                        <div className="flex items-center justify-between mb-8">
                            <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                                <Lock className="text-rose-500 w-7 h-7" /> {t('ipBlacklist')}
                            </h2>
                            <button
                                onClick={() => setIsBlockModalOpen(true)}
                                className="p-3 bg-rose-50 text-rose-600 rounded-2xl hover:bg-rose-600 hover:text-white transition-all shadow-sm flex items-center gap-2 text-xs font-black uppercase tracking-widest"
                            >
                                <Plus className="w-4 h-4" /> {isRtl ? 'نیا آئی پی بلاک کریں' : 'Block New IP'}
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {blacklist?.blacklist?.length > 0 ? blacklist.blacklist.map(ip => (
                                <div key={ip._id} className="p-6 bg-slate-50 border border-slate-100 rounded-3xl group relative overflow-hidden">
                                    <div className="flex flex-col gap-4">
                                        <div className="flex items-center justify-between">
                                            <div className="w-10 h-10 bg-slate-200 rounded-xl flex items-center justify-center font-black text-xs">
                                                IP
                                            </div>
                                            <button
                                                onClick={() => unblockMutation.mutate(ip.ip)}
                                                className="p-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                                                title="Unblock IP"
                                            >
                                                <Unlock className="w-4 h-4" />
                                            </button>
                                        </div>
                                        <div>
                                            <p className="text-lg font-black text-slate-900">{ip.ip}</p>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">Reason: <span className="text-rose-500">{ip.reason}</span></p>
                                        </div>
                                        <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase">
                                            <Clock className="w-3 h-3 text-slate-400" />
                                            Expires: {new Date(ip.expiresAt).toLocaleString()}
                                        </div>
                                    </div>
                                </div>
                            )) : (
                                <div className="col-span-full text-center py-20">
                                    <ShieldCheck className="w-12 h-12 text-emerald-200 mx-auto mb-4" />
                                    <p className="text-slate-400 font-bold tracking-widest uppercase text-xs">No IP addresses are currently blacklisted</p>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}

                {activeTab === 'audit' && (
                    <motion.div
                        key="audit-content"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40"
                    >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                            <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                                <FileText className="text-shifa-blue w-7 h-7" /> {t('auditLogs')}
                            </h2>
                            <div className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl border border-slate-100">
                                <Search className="w-4 h-4 text-slate-400" />
                                <input
                                    className="bg-transparent border-none outline-none text-xs font-bold text-slate-700 w-full md:w-64 placeholder:text-slate-300"
                                    placeholder="Search logs..."
                                    value={auditSearch}
                                    onChange={e => {
                                        setAuditSearch(e.target.value);
                                        setPage(1);
                                    }}
                                />
                            </div>
                        </div>

                        <div className="space-y-4">
                            {auditData?.logs?.length > 0 ? auditData.logs.map((log, idx) => (
                                <div key={log._id} className="p-4 bg-slate-50/50 rounded-2xl border border-transparent hover:border-slate-100 hover:bg-white transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-white rounded-xl border border-slate-100 flex items-center justify-center shrink-0">
                                            <User className="w-5 h-5 text-slate-400" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-xs font-black text-slate-900 uppercase tracking-tight">{log.action}</span>
                                                <span className="text-[10px] text-slate-400 font-bold">{new Date(log.createdAt).toLocaleString()}</span>
                                            </div>
                                            <p className="text-[10px] text-slate-500 font-medium">{log.details}</p>
                                        </div>
                                    </div>
                                    <div className="text-[10px] font-black text-slate-400 px-3 py-1 bg-white rounded-lg border border-slate-100 whitespace-nowrap">
                                        IP: {log.ipAddress || 'Internal'}
                                    </div>
                                </div>
                            )) : (
                                <div className="text-center py-20 bg-slate-50/50 rounded-[2rem]">
                                    <FileText className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                                    <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No audit logs found</p>
                                </div>
                            )}
                        </div>

                        {/* Pagination Controls */}
                        {auditData?.totalPages > 1 && (
                            <div className="mt-10 flex items-center justify-center gap-4">
                                <button
                                    disabled={page === 1}
                                    onClick={() => setPage(p => p - 1)}
                                    className="p-3 rounded-2xl bg-white border border-slate-100 text-slate-400 hover:text-shifa-blue disabled:opacity-50 transition-all font-black"
                                >
                                    &larr;
                                </button>
                                <div className="px-6 py-3 rounded-2xl bg-slate-50 text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] border border-slate-100">
                                    Page {page} of {auditData.totalPages}
                                </div>
                                <button
                                    disabled={page === auditData.totalPages}
                                    onClick={() => setPage(p => p + 1)}
                                    className="p-3 rounded-2xl bg-white border border-slate-100 text-slate-400 hover:text-shifa-blue disabled:opacity-50 transition-all font-black"
                                >
                                    &rarr;
                                </button>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ─── Manual Block Modal ─── */}
            <AnimatePresence>
                {isBlockModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsBlockModalOpen(false)}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl relative z-10 overflow-hidden"
                            dir={isRtl ? 'rtl' : 'ltr'}
                        >
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0">
                                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-3">
                                    <Ban className="text-rose-500 w-6 h-6" /> {isRtl ? 'آئی پی بلاک کریں' : 'Manual IP Block'}
                                </h3>
                                <button onClick={() => setIsBlockModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                                    <X className="w-5 h-5 text-slate-400" />
                                </button>
                            </div>

                            <form className="p-8 space-y-6" onSubmit={(e) => { e.preventDefault(); blockMutation.mutate(manualBlockData); }}>
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Target IP Address</label>
                                    <div className="relative">
                                        <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                                        <input
                                            required
                                            className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 font-bold focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500/30 transition-all outline-none"
                                            placeholder="e.g. 192.168.1.1"
                                            value={manualBlockData.ip}
                                            onChange={(e) => setManualBlockData({ ...manualBlockData, ip: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Reason for Blocking</label>
                                    <textarea
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 font-bold focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500/30 transition-all outline-none h-32 resize-none"
                                        placeholder="Reason for blocking..."
                                        value={manualBlockData.reason}
                                        onChange={(e) => setManualBlockData({ ...manualBlockData, reason: e.target.value })}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Block Duration (Hours)</label>
                                    <select
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 font-bold focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500/30 transition-all outline-none"
                                        value={manualBlockData.duration}
                                        onChange={(e) => setManualBlockData({ ...manualBlockData, duration: Number(e.target.value) })}
                                    >
                                        <option value={1}>1 Hour</option>
                                        <option value={24}>24 Hours (1 Day)</option>
                                        <option value={168}>7 Days (1 Week)</option>
                                        <option value={720}>30 Days (1 Month)</option>
                                        <option value={8760}>1 Year</option>
                                    </select>
                                </div>

                                <div className="flex gap-4 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsBlockModalOpen(false)}
                                        className="flex-1 py-4 bg-slate-50 text-slate-400 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-100 transition-all"
                                    >
                                        {t('cancel')}
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={blockMutation.isPending}
                                        className="flex-1 py-4 bg-rose-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-rose-600/20 hover:bg-rose-700 transition-all disabled:opacity-50"
                                    >
                                        {blockMutation.isPending ? 'Blocking...' : 'Confirm Block'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default AdminSecurity;
