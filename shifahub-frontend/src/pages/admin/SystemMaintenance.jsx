import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    Activity, Shield, Zap, Database,
    RefreshCw, CheckCircle,
    Power, Settings, Server, Globe
} from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const SystemMaintenance = () => {
    const queryClient = useQueryClient();

    const { data: settings, isLoading } = useQuery({
        queryKey: ['admin-global-settings'],
        queryFn: async () => {
            const res = await api.get('/super-admin/settings');
            return res.data;
        },
        refetchOnWindowFocus: false // Prevents wiping inputs when switching tabs
    });

    const updateMutation = useMutation({
        mutationFn: (data) => api.put('/super-admin/settings', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-global-settings']);
            toast.success('System settings updated');
            setHasLoaded(false);
        }
    });

    const { data: health, refetch: refetchHealth, isFetching: isScanning } = useQuery({
        queryKey: ['system-health'],
        queryFn: async () => {
            const res = await api.get('/super-admin/health-check');
            return res.data;
        }
    });

    const backupMutation = useMutation({
        mutationFn: () => api.post('/super-admin/backup-trigger'),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-global-settings']);
            toast.success('Full network snapshot completed!');
        },
        onError: () => toast.error('Backup failed. Check logs.')
    });

    if (isLoading) return <div className="p-10 text-center font-bold animate-pulse text-slate-400 uppercase tracking-widest">Checking System Vitals...</div>;

    const healthStats = [
        { label: 'Core API', status: health?.api || 'Checking...', color: health?.api === 'Operational' ? 'text-emerald-500' : 'text-rose-500' },
        { label: 'Database', status: health?.db || 'Checking...', color: health?.db === 'Connected' ? 'text-emerald-500' : 'text-rose-500' },
        { label: 'Storage', status: health?.storage || 'Calculating...', color: 'text-emerald-500' },
        { label: 'Latency', status: health?.latency || 'Waiting...', color: 'text-amber-500' },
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
                        <button
                            onClick={() => refetchHealth()}
                            disabled={isScanning}
                            className="w-full mt-8 py-4 bg-white/10 hover:bg-white/20 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            <RefreshCw className={`w-3 h-3 ${isScanning ? 'animate-spin' : ''}`} /> {isScanning ? 'Scanning Cluster...' : 'Trigger System Scan'}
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
                        <button
                            onClick={() => backupMutation.mutate()}
                            disabled={backupMutation.isPending}
                            className="w-full py-4 bg-shifa-blue text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-shifa-blue/20 hover:scale-105 transition-all disabled:opacity-50 disabled:scale-100"
                        >
                            {backupMutation.isPending ? 'Processing Image...' : 'Snap Network Image'}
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

                        {/* Marketplace Toggle */}
                        <div className="flex items-center justify-between gap-10">
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                                    <Zap className={`w-6 h-6 ${settings?.marketplaceEnabled ? 'text-amber-500' : 'text-slate-300'}`} />
                                    Marketplace Visibility
                                </h3>
                                <p className="text-slate-500 font-medium mt-1">Control whether Store Owners can see the Marketplace & Add-ons section.</p>
                            </div>
                            <button
                                onClick={() => updateMutation.mutate({ marketplaceEnabled: !settings?.marketplaceEnabled })}
                                className={`w-20 h-10 rounded-full transition-all relative p-1 ${settings?.marketplaceEnabled ? 'bg-amber-500' : 'bg-slate-200'}`}
                            >
                                <div className={`w-8 h-8 rounded-full bg-white shadow-lg transition-all ${settings?.marketplaceEnabled ? 'translate-x-10' : 'translate-x-0'}`} />
                            </button>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default SystemMaintenance;
