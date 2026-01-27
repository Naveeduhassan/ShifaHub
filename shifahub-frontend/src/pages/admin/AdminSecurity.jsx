import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    ShieldAlert, Shield, Search, Filter,
    Clock, Activity, User, Store as StoreIcon,
    AlertCircle, FileText, Lock
} from 'lucide-react';
import api from '../../utils/axios';

const AdminSecurity = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('all');

    const { data: logs, isLoading } = useQuery({
        queryKey: ['admin-audit-logs'],
        queryFn: async () => {
            const res = await api.get('/super-admin/audit');
            return res.data;
        }
    });

    const getActionColor = (action) => {
        const a = action.toLowerCase();
        if (a.includes('delete') || a.includes('block')) return 'text-rose-500 bg-rose-50 border-rose-100';
        if (a.includes('create') || a.includes('approve')) return 'text-emerald-500 bg-emerald-50 border-emerald-100';
        if (a.includes('update') || a.includes('edit')) return 'text-amber-500 bg-amber-50 border-amber-100';
        return 'text-shifa-blue bg-blue-50 border-blue-100';
    };

    const filteredLogs = logs?.filter(log => {
        const matchesSearch =
            log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
            log.staffId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            log.storeId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            log.details?.toLowerCase().includes(searchTerm.toLowerCase());

        if (filterType === 'all') return matchesSearch;
        return matchesSearch && log.action.toLowerCase().includes(filterType);
    });

    if (isLoading) return <div className="p-10 text-center font-bold animate-pulse text-slate-400 uppercase tracking-widest">Scanning Security Matrix...</div>;

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Lock className="text-shifa-blue w-10 h-10" />
                        Global Security
                    </h1>
                    <p className="text-slate-500 font-medium">Platform-wide audit traceability and security events.</p>
                </div>
                <div className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-3 shadow-xl shadow-slate-900/10">
                    <Shield className="w-4 h-4 text-shifa-green" /> Managed Environment
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                    <div className="flex items-center gap-4 mb-2">
                        <Activity className="text-shifa-blue w-5 h-5" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Daily Events</span>
                    </div>
                    <h3 className="text-2xl font-black text-slate-900">{filteredLogs?.length || 0}</h3>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                    <div className="flex items-center gap-4 mb-2">
                        <ShieldAlert className="text-rose-500 w-5 h-5" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Critical Actions</span>
                    </div>
                    <h3 className="text-2xl font-black text-slate-900">
                        {filteredLogs?.filter(l => l.action.includes('Delete') || l.action.includes('Block')).length || 0}
                    </h3>
                </div>
            </div>

            <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                    <div className="flex items-center gap-2 bg-slate-50 px-6 py-4 rounded-2xl border border-slate-100 flex-1 max-w-xl">
                        <Search className="w-5 h-5 text-slate-400" />
                        <input
                            className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 w-full placeholder:text-slate-300"
                            placeholder="Search by action, user, or store details..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-2">
                        {['all', 'create', 'update', 'delete', 'block'].map(type => (
                            <button
                                key={type}
                                onClick={() => setFilterType(type)}
                                className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filterType === type
                                        ? 'bg-slate-900 text-white shadow-lg'
                                        : 'bg-slate-50 text-slate-400 hover:bg-slate-100 border border-transparent'
                                    }`}
                            >
                                {type}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-4">
                    {filteredLogs?.length > 0 ? filteredLogs.map((log, idx) => (
                        <motion.div
                            key={log._id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.03 }}
                            className="p-6 bg-slate-50/50 rounded-2xl border border-transparent hover:border-slate-100 hover:bg-white transition-all group"
                        >
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                                <div className="flex items-start gap-5">
                                    <div className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-transform group-hover:scale-110 ${getActionColor(log.action)}`}>
                                        <FileText className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-3 mb-1">
                                            <span className="text-sm font-black text-slate-900 uppercase tracking-tight">{log.action}</span>
                                            <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                {new Date(log.createdAt).toLocaleString()}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-2xl">{log.details}</p>
                                        <div className="flex items-center gap-4 mt-3">
                                            <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                                                <User className="w-3 h-3 text-shifa-blue" /> {log.staffId?.name || 'System Agent'}
                                            </div>
                                            {log.storeId && (
                                                <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                                                    <StoreIcon className="w-3 h-3 text-shifa-green" /> {log.storeId.name}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white rounded-lg border border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                        IP: {log.ipAddress || 'Internal'}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )) : (
                        <div className="text-center py-20">
                            <AlertCircle className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                            <p className="text-slate-400 font-bold">No security events match your criteria.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminSecurity;
