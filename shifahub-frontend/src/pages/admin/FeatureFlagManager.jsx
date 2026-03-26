import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Zap, Search, Layout, Shield,
    Cpu, Star, Crown, Plus, Check,
    Store as StoreIcon, Settings, Save, AlertCircle
} from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const FeatureFlagManager = () => {
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedStore, setSelectedStore] = useState(null);

    const [page, setPage] = useState(1);
    const { data, isLoading: loadingStores } = useQuery({
        queryKey: ['admin-stores-short', page, searchTerm],
        queryFn: async () => {
            const res = await api.get(`/super-admin/stores?page=${page}&limit=10&search=${searchTerm}`);
            return res.data;
        }
    });

    const stores = data?.stores || [];
    const totalPages = data?.totalPages || 1;

    const filteredStores = stores;

    const featureMutation = useMutation({
        mutationFn: ({ storeId, features }) =>
            api.patch(`/super-admin/stores/${storeId}/features`, { features }),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-stores-short']);
            toast.success('Feature overrides updated');
            setSelectedStore(null);
        }
    });

    const ALL_FEATURE_KEYS = [
        { key: 'advance_analytics', label: 'Advanced Analytics', icon: Layout },
        { key: 'audit_logs', label: 'Security Audit Logs', icon: Shield },
        { key: 'ai_insights', label: 'Smart Analysis Engine', icon: Cpu },
        { key: 'multiple_branches', label: 'Multi-Branch Support', icon: Star },
        { key: 'priority_support', label: '24/7 Priority Support', icon: Crown },
        { key: 'unlimited_users', label: 'Unlimited Staff', icon: Plus },
        { key: 'returns_management', label: 'Sales Returns (Pro)', icon: Zap },
    ];

    if (loadingStores) return <div className="p-10 text-center font-bold animate-pulse text-slate-400 uppercase tracking-widest">Opening Registry...</div>;

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Settings className="text-shifa-blue w-10 h-10" />
                        Feature Registry
                    </h1>
                    <p className="text-slate-500 font-medium">Granular feature overrides and beta access management.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Store Selector */}
                <div className="lg:col-span-1 space-y-4">
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="relative mb-4">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm font-bold text-slate-700 focus:bg-white transition-all outline-none"
                                placeholder="Search pharmacies..."
                                value={searchTerm}
                                onChange={e => {
                                    setSearchTerm(e.target.value);
                                    setPage(1);
                                }}
                            />
                        </div>
                        <div className="space-y-2 max-h-[600px] overflow-auto pr-2">
                            {filteredStores?.map(store => (
                                <button
                                    key={store._id}
                                    onClick={() => setSelectedStore(store)}
                                    className={`w-full flex items-center gap-3 p-4 rounded-2xl border transition-all text-left ${selectedStore?._id === store._id
                                        ? 'bg-slate-900 border-slate-900 text-white shadow-xl translate-x-1'
                                        : 'bg-white border-slate-50 text-slate-600 hover:border-slate-200'
                                        }`}
                                >
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${selectedStore?._id === store._id ? 'bg-white/10' : 'bg-slate-50'}`}>
                                        <StoreIcon className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1 overflow-hidden">
                                        <p className="font-black text-xs truncate">{store.name}</p>
                                        <p className={`text-[10px] font-bold ${selectedStore?._id === store._id ? 'text-slate-400' : 'text-slate-400'}`}>
                                            {store.subscriptionStatus}
                                        </p>
                                    </div>
                                </button>
                            ))}
                        </div>

                        {/* Pagination for Store List */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-50">
                                <button
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="p-2 bg-slate-50 rounded-xl disabled:opacity-30 transition-all hover:bg-slate-100"
                                >
                                    <AlertCircle className="w-4 h-4 rotate-180" />
                                </button>
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                    {page} / {totalPages}
                                </span>
                                <button
                                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    className="p-2 bg-slate-50 rounded-xl disabled:opacity-30 transition-all hover:bg-slate-100"
                                >
                                    <Plus className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Feature Controls */}
                <div className="lg:col-span-2 space-y-8">
                    <AnimatePresence mode="wait">
                        {selectedStore ? (
                            <motion.div
                                key={selectedStore._id}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 relative"
                            >
                                <div className="flex items-center justify-between mb-10">
                                    <div>
                                        <h2 className="text-3xl font-black text-slate-900 tracking-tight">{selectedStore.name}</h2>
                                        <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Live Feature Overrides</p>
                                    </div>
                                    <span className="px-4 py-1.5 bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest rounded-full border border-emerald-100">
                                        {selectedStore.subscriptionStatus} Plan
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {ALL_FEATURE_KEYS.map(feature => {
                                        const isEnabled = selectedStore.enabledFeatures?.includes(feature.key);
                                        return (
                                            <button
                                                key={feature.key}
                                                onClick={() => {
                                                    const features = selectedStore.enabledFeatures || [];
                                                    const newFeatures = isEnabled
                                                        ? features.filter(k => k !== feature.key)
                                                        : [...features, feature.key];
                                                    setSelectedStore({ ...selectedStore, enabledFeatures: newFeatures });
                                                }}
                                                className={`flex items-center justify-between p-6 rounded-[2rem] border transition-all text-left ${isEnabled
                                                    ? 'bg-slate-900 border-slate-900 text-white shadow-xl'
                                                    : 'bg-slate-50 border-transparent text-slate-500 hover:border-slate-200'
                                                    }`}
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isEnabled ? 'bg-white/10 shadow-inner' : 'bg-white'}`}>
                                                        <feature.icon className={`w-5 h-5 ${isEnabled ? 'text-shifa-green' : 'text-slate-300'}`} />
                                                    </div>
                                                    <span className="font-black text-xs uppercase tracking-widest">{feature.label}</span>
                                                </div>
                                                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${isEnabled ? 'bg-shifa-green text-slate-900' : 'bg-slate-200 text-slate-400'}`}>
                                                    {isEnabled ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="mt-10 pt-8 border-t border-slate-50 flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-rose-500 font-black text-[10px] uppercase tracking-widest">
                                        <AlertCircle className="w-4 h-4" /> Overrides bypass plan restrictions
                                    </div>
                                    <button
                                        onClick={() => featureMutation.mutate({ storeId: selectedStore._id, features: selectedStore.enabledFeatures })}
                                        disabled={featureMutation.isPending}
                                        className="bg-shifa-blue text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-shifa-blue/20 flex items-center gap-3 hover:scale-105 transition-all"
                                    >
                                        <Save className="w-5 h-5" />
                                        {featureMutation.isPending ? 'Syncing...' : 'Save Registry'}
                                    </button>
                                </div>
                            </motion.div>
                        ) : (
                            <div className="bg-slate-50 h-[600px] rounded-[3rem] border-4 border-dashed border-slate-100 flex flex-col items-center justify-center p-20 text-center">
                                <div className="w-20 h-20 bg-white rounded-[2rem] shadow-xl flex items-center justify-center mb-6">
                                    <StoreIcon className="w-10 h-10 text-slate-200" />
                                </div>
                                <h3 className="text-xl font-black text-slate-400 tracking-tight mb-2">Select a Pharmacy</h3>
                                <p className="text-slate-400 font-bold max-w-xs">Pick a store from the list to manage their custom feature access and overrides.</p>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};

export default FeatureFlagManager;
