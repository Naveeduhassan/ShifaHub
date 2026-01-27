import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    Activity, Shield, Zap, Database,
    RefreshCw, AlertTriangle, CheckCircle,
    Power, Settings, Save, Server, Globe
} from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const SystemMaintenance = () => {
    const queryClient = useQueryClient();
    const [isSaving, setIsSaving] = useState(false);

    const { data: settings, isLoading } = useQuery({
        queryKey: ['admin-global-settings'],
        queryFn: async () => {
            const res = await api.get('/super-admin/settings');
            return res.data;
        }
    });

    const updateMutation = useMutation({
        mutationFn: (data) => api.put('/super-admin/settings', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-global-settings']);
            toast.success('System settings updated');
        }
    });

    if (isLoading) return <div className="p-10 text-center font-bold animate-pulse text-slate-400 uppercase tracking-widest">Checking System Vitals...</div>;

    const healthStats = [
        { label: 'Core API', status: 'Healthy', color: 'text-emerald-500' },
        { label: 'Database', status: 'Connected', color: 'text-emerald-500' },
        { label: 'Storage', status: '92% Free', color: 'text-emerald-500' },
        { label: 'Real-time Sync', status: 'Operational', color: 'text-emerald-500' },
    ];

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Server className="text-shifa-blue w-10 h-10" />
                        Platform Console
                    </h1>
                    <p className="text-slate-500 font-medium">Control global system state and orchestrate platform vitals.</p>
                </div>
                <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Platform Live v{settings?.version}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Health Overview */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-slate-900 p-8 rounded-[3rem] text-white shadow-2xl shadow-slate-900/20 relative overflow-hidden group">
                        <Activity className="absolute bottom-0 right-0 w-32 h-32 text-white/5 -mb-10 -mr-10 group-hover:scale-110 transition-transform" />
                        <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                            System Health
                        </h3>
                        <div className="space-y-4">
                            {healthStats.map(stat => (
                                <div key={stat.label} className="flex items-center justify-between border-b border-white/10 pb-3 last:border-0 last:pb-0">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</span>
                                    <span className={`text-xs font-black ${stat.color}`}>{stat.status}</span>
                                </div>
                            ))}
                        </div>
                        <button className="w-full mt-8 py-4 bg-white/10 hover:bg-white/20 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2">
                            <RefreshCw className="w-3 h-3" /> Trigger System Scan
                        </button>
                    </div>

                    <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm space-y-6">
                        <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                            <Database className="w-5 h-5 text-shifa-blue" /> Backup Registry
                        </h3>
                        <p className="text-xs text-slate-500 font-medium leading-relaxed">
                            Global platform backups are automated every 24 hours. You can trigger an manual image of the entire network here.
                        </p>
                        <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between">
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Last Backup</p>
                                <p className="text-xs font-black text-slate-700">{settings?.lastBackup ? new Date(settings.lastBackup).toLocaleString() : 'Never'}</p>
                            </div>
                            <Shield className="text-emerald-500 w-6 h-6" />
                        </div>
                        <button className="w-full py-4 bg-shifa-blue text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-shifa-blue/20 hover:scale-105 transition-all">
                            Snap Network Image
                        </button>
                    </div>
                </div>

                {/* System Controls */}
                <div className="lg:col-span-2 space-y-8">
                    <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 space-y-10">
                        {/* Maintenance Mode */}
                        <div className="flex items-center justify-between gap-10">
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                                    <Power className={`w-6 h-6 ${settings?.maintenanceMode ? 'text-rose-500' : 'text-emerald-500'}`} />
                                    Maintenance Mode
                                </h3>
                                <p className="text-slate-500 font-medium mt-1">Place the entire ShifaHub network into maintenance. Only Super Admins can login.</p>
                            </div>
                            <button
                                onClick={() => updateMutation.mutate({ maintenanceMode: !settings?.maintenanceMode })}
                                className={`w-20 h-10 rounded-full transition-all relative p-1 ${settings?.maintenanceMode ? 'bg-rose-500' : 'bg-slate-200'}`}
                            >
                                <div className={`w-8 h-8 rounded-full bg-white shadow-lg transition-all ${settings?.maintenanceMode ? 'translate-x-10' : 'translate-x-0'}`} />
                            </button>
                        </div>

                        {/* Registration Toggle */}
                        <div className="flex items-center justify-between gap-10">
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                                    <Globe className={`w-6 h-6 ${settings?.allowNewRegistrations ? 'text-shifa-blue' : 'text-slate-300'}`} />
                                    New Registrations
                                </h3>
                                <p className="text-slate-500 font-medium mt-1">Toggle visibility of the registration portal on the landing page.</p>
                            </div>
                            <button
                                onClick={() => updateMutation.mutate({ allowNewRegistrations: !settings?.allowNewRegistrations })}
                                className={`w-20 h-10 rounded-full transition-all relative p-1 ${settings?.allowNewRegistrations ? 'bg-shifa-blue' : 'bg-slate-200'}`}
                            >
                                <div className={`w-8 h-8 rounded-full bg-white shadow-lg transition-all ${settings?.allowNewRegistrations ? 'translate-x-10' : 'translate-x-0'}`} />
                            </button>
                        </div>

                        {/* System Alert Editor */}
                        <div className="space-y-6 pt-10 border-t border-slate-50">
                            <div className="flex items-center justify-between">
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                                    <AlertTriangle className="w-6 h-6 text-amber-500" />
                                    Global Platform Alert
                                </h3>
                                <div
                                    onClick={() => updateMutation.mutate({ systemAlert: { ...settings.systemAlert, active: !settings.systemAlert.active } })}
                                    className={`w-20 h-10 rounded-full cursor-pointer transition-all relative p-1 ${settings?.systemAlert?.active ? 'bg-amber-500' : 'bg-slate-200'}`}
                                >
                                    <div className={`w-8 h-8 rounded-full bg-white shadow-lg transition-all ${settings?.systemAlert?.active ? 'translate-x-10' : 'translate-x-0'}`} />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Alert Title</label>
                                    <input
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:bg-white transition-all outline-none"
                                        value={settings?.systemAlert?.title}
                                        onChange={e => updateMutation.mutate({ systemAlert: { ...settings.systemAlert, title: e.target.value } })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Alert Type</label>
                                    <select
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:bg-white transition-all outline-none appearance-none"
                                        value={settings?.systemAlert?.type}
                                        onChange={e => updateMutation.mutate({ systemAlert: { ...settings.systemAlert, type: e.target.value } })}
                                    >
                                        <option value="info">Information</option>
                                        <option value="warning">System Warning</option>
                                        <option value="danger">Urgent Action Required</option>
                                    </select>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Alert Message</label>
                                <textarea
                                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-3xl text-sm font-bold text-slate-700 focus:bg-white transition-all outline-none h-24"
                                    value={settings?.systemAlert?.message}
                                    onChange={e => updateMutation.mutate({ systemAlert: { ...settings.systemAlert, message: e.target.value } })}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SystemMaintenance;
