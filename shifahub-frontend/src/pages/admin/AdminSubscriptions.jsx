// src/pages/admin/AdminSubscriptions.jsx
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Plus,
    Edit,
    Trash2,
    Check,
    X,
    Zap,
    Shield,
    Crown,
    Settings2,
    Users,
    Package,
    ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../utils/axios';

const AdminSubscriptions = () => {
    const queryClient = useQueryClient();
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState(null);
    const [newPlan, setNewPlan] = useState({
        name: '',
        price: 10000,
        duration: 30,
        durationType: 'monthly',
        maxStaff: 3,
        maxMedicines: 5000,
        features: ['POS & Billing', 'Inventory'],
        isActive: true
    });

    const { data: plansData, isLoading } = useQuery({
        queryKey: ['admin-plans'],
        queryFn: async () => {
            const res = await api.get('/subscription/plans/all');
            return res.data;
        }
    });

    const createMutation = useMutation({
        mutationFn: (plan) => api.post('/subscription/plans', plan),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
            setIsCreateModalOpen(false);
            setNewPlan({
                name: '', price: 10000, duration: 30, durationType: 'monthly',
                maxStaff: 3, maxMedicines: 5000, features: ['POS & Billing', 'Inventory'], isActive: true
            });
        }
    });

    const updateMutation = useMutation({
        mutationFn: (plan) => api.put(`/subscription/plans/${plan._id}`, plan),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
            setIsEditModalOpen(false);
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/subscription/plans/${id}`),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-plans'] }),
        onError: (err) => alert(err.response?.data?.msg || 'Error deleting plan')
    });

    const handleEdit = (plan) => {
        setEditingPlan({ ...plan });
        setIsEditModalOpen(true);
    };

    const handleDelete = (id) => {
        if (window.confirm('Are you sure you want to delete this plan? This cannot be undone if stores are linked.')) {
            deleteMutation.mutate(id);
        }
    };

    const handleSave = (e) => {
        e.preventDefault();
        updateMutation.mutate(editingPlan);
    };

    const getPlanIcon = (name = '') => {
        const n = name.toLowerCase();
        if (n.includes('standard')) return <Zap className="w-8 h-8 text-blue-500" />;
        if (n.includes('professional') || n.includes('pro')) return <Shield className="w-8 h-8 text-purple-500" />;
        if (n.includes('enterprise') || n.includes('elite')) return <Crown className="w-8 h-8 text-amber-500" />;
        return <Package className="w-8 h-8 text-slate-500" />;
    };

    const getPlanBg = (name = '') => {
        const n = name.toLowerCase();
        if (n.includes('standard')) return 'from-blue-50 to-indigo-50 border-blue-100';
        if (n.includes('professional') || n.includes('pro')) return 'from-purple-50 to-fuchsia-50 border-purple-100';
        if (n.includes('enterprise') || n.includes('elite')) return 'from-amber-50 to-orange-50 border-amber-100';
        return 'from-slate-50 to-slate-100 border-slate-200';
    };

    if (isLoading) return (
        <div className="flex items-center justify-center h-[calc(100vh-200px)]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-shifa-blue"></div>
        </div>
    );

    return (
        <div className="space-y-8 p-1">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Subscription Architecture</h1>
                    <p className="text-slate-500 font-medium mt-1">Configure pricing tiers, features and platform limits.</p>
                </div>
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setIsCreateModalOpen(true)}
                    className="flex items-center gap-2 px-6 py-4 bg-slate-900 text-white rounded-3xl font-black shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all"
                >
                    <Plus className="w-5 h-5" />
                    Forge New Plan
                </motion.button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {plansData?.plans?.map((plan, index) => (
                    <motion.div
                        key={plan._id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className={`relative bg-gradient-to-br ${getPlanBg(plan.name)} border-2 p-8 rounded-[2.5rem] shadow-xl shadow-slate-200/40 group overflow-hidden`}
                    >
                        <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            {getPlanIcon(plan.name)}
                        </div>

                        <div className="flex items-start justify-between mb-8">
                            <div className="p-4 bg-white rounded-2xl shadow-sm">
                                {getPlanIcon(plan.name)}
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handleEdit(plan)}
                                    className="p-3 bg-white/80 hover:bg-white text-slate-500 hover:text-shifa-blue rounded-xl transition-all shadow-sm border border-transparent hover:border-slate-200"
                                >
                                    <Settings2 className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={() => handleDelete(plan._id)}
                                    className="p-3 bg-white/80 hover:bg-red-50 text-slate-300 hover:text-red-500 rounded-xl transition-all shadow-sm border border-transparent"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        <h3 className="text-2xl font-black text-slate-900 mb-2">{plan.name}</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <span className="text-3xl font-black text-slate-900">Rs. {plan.price.toLocaleString()}</span>
                            <span className="text-sm font-bold text-slate-500">/{plan.durationType}</span>
                        </div>

                        <div className="space-y-4 mb-8">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white/60 rounded-lg">
                                    <Users className="w-4 h-4 text-slate-600" />
                                </div>
                                <span className="text-sm font-bold text-slate-700">Max {plan.maxStaff} Staff Members</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white/60 rounded-lg">
                                    <Package className="w-4 h-4 text-slate-600" />
                                </div>
                                <span className="text-sm font-bold text-slate-700">{plan.maxMedicines.toLocaleString()} Medicines Label</span>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {plan.features.map((feature, i) => (
                                <div key={i} className="flex items-center gap-2">
                                    <Check className="w-4 h-4 text-emerald-500" />
                                    <span className="text-xs font-bold text-slate-600">{feature}</span>
                                </div>
                            ))}
                        </div>

                        <div className="mt-8 pt-6 border-t border-white/40 flex items-center justify-between">
                            <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${plan.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                {plan.isActive ? 'Active Plan' : 'Draft'}
                            </span>
                        </div>
                    </motion.div>
                ))}

                {/* Add New Plan Card */}
                <motion.div
                    whileHover={{ y: -5 }}
                    onClick={() => setIsCreateModalOpen(true)}
                    className="border-4 border-dashed border-slate-100 rounded-[2.5rem] p-8 flex flex-col items-center justify-center text-center group cursor-pointer hover:border-shifa-blue/30 transition-all bg-slate-50/30"
                >
                    <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 group-hover:bg-shifa-blue group-hover:text-white transition-all">
                        <Plus className="w-10 h-10 text-slate-300 group-hover:text-white" />
                    </div>
                    <h4 className="text-xl font-black text-slate-900 group-hover:text-shifa-blue transition-colors">Create Service Tier</h4>
                    <p className="text-sm text-slate-400 font-bold mt-2 max-w-[200px]">Define new pricing, limits, and market features</p>
                </motion.div>
            </div>

            {/* Edit Modal */}
            <AnimatePresence>
                {isEditModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-white rounded-[3rem] shadow-2xl w-full max-w-xl overflow-hidden"
                        >
                            <div className="p-10 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                                <div>
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Configure Plan</h2>
                                    <p className="text-slate-500 font-bold mt-1">Adjust pricing and limits for {editingPlan.name}</p>
                                </div>
                                <button onClick={() => setIsEditModalOpen(false)} className="p-3 bg-white hover:bg-slate-50 rounded-2xl shadow-sm border border-slate-200 transition-all">
                                    <X className="w-6 h-6 text-slate-400" />
                                </button>
                            </div>

                            <form onSubmit={handleSave} className="p-10 space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Plan Name</label>
                                    <input
                                        type="text"
                                        value={editingPlan.name}
                                        onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-black"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Plan Price (PKR)</label>
                                        <input
                                            type="number"
                                            value={editingPlan.price}
                                            onChange={(e) => setEditingPlan({ ...editingPlan, price: parseInt(e.target.value) })}
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-black"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Staff Limit</label>
                                        <input
                                            type="number"
                                            value={editingPlan.maxStaff}
                                            onChange={(e) => setEditingPlan({ ...editingPlan, maxStaff: parseInt(e.target.value) })}
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-black"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Features (Comma separated)</label>
                                    <textarea
                                        value={editingPlan.features.join(', ')}
                                        onChange={(e) => setEditingPlan({ ...editingPlan, features: e.target.value.split(',').map(f => f.trim()).filter(f => f !== '') })}
                                        rows="3"
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-bold text-sm"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Medicine Limit</label>
                                        <input
                                            type="number"
                                            value={editingPlan.maxMedicines}
                                            onChange={(e) => setEditingPlan({ ...editingPlan, maxMedicines: parseInt(e.target.value) })}
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-black text-sm"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Visible Status</label>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setEditingPlan({ ...editingPlan, isActive: true })}
                                                className={`flex-1 py-4 text-xs rounded-xl font-black transition-all border-2 ${editingPlan.isActive ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-slate-400 border-slate-100'}`}
                                            >
                                                Active
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setEditingPlan({ ...editingPlan, isActive: false })}
                                                className={`flex-1 py-4 text-xs rounded-xl font-black transition-all border-2 ${!editingPlan.isActive ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-400 border-slate-100'}`}
                                            >
                                                Draft
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-6">
                                    <button
                                        type="submit"
                                        disabled={updateMutation.isPending}
                                        className="w-full bg-shifa-blue text-white font-black py-5 rounded-[1.5rem] hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 active:scale-95 disabled:opacity-50"
                                    >
                                        {updateMutation.isPending ? 'Propagating Changes...' : 'Save Configuration'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Create Modal */}
            <AnimatePresence>
                {isCreateModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-white rounded-[3rem] shadow-2xl w-full max-w-xl overflow-hidden"
                        >
                            <div className="p-10 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                                <div>
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Forge New Tier</h2>
                                    <p className="text-slate-500 font-bold mt-1">Define pricing and market capabilities</p>
                                </div>
                                <button onClick={() => setIsCreateModalOpen(false)} className="p-3 bg-white hover:bg-slate-50 rounded-2xl shadow-sm border border-slate-200 transition-all">
                                    <X className="w-6 h-6 text-slate-400" />
                                </button>
                            </div>

                            <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(newPlan); }} className="p-10 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Plan Name</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Standard Plan"
                                        value={newPlan.name}
                                        onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })}
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-black text-lg"
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Price (PKR)</label>
                                        <input
                                            type="number"
                                            value={newPlan.price}
                                            onChange={(e) => setNewPlan({ ...newPlan, price: parseInt(e.target.value) })}
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-black"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Staff Limit</label>
                                        <input
                                            type="number"
                                            value={newPlan.maxStaff}
                                            onChange={(e) => setNewPlan({ ...newPlan, maxStaff: parseInt(e.target.value) })}
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-black"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Features (Comma separated)</label>
                                    <textarea
                                        placeholder="POS Billing, Inventory, Reports..."
                                        value={newPlan.features.join(', ')}
                                        onChange={(e) => setNewPlan({ ...newPlan, features: e.target.value.split(',').map(f => f.trim()).filter(f => f !== '') })}
                                        rows="3"
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-bold text-sm"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Medicine Limit</label>
                                        <input
                                            type="number"
                                            value={newPlan.maxMedicines}
                                            onChange={(e) => setNewPlan({ ...newPlan, maxMedicines: parseInt(e.target.value) })}
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-black"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Status</label>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setNewPlan({ ...newPlan, isActive: true })}
                                                className={`flex-1 py-4 text-xs rounded-xl font-black transition-all border-2 ${newPlan.isActive ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-slate-400 border-slate-100'}`}
                                            >
                                                Active
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setNewPlan({ ...newPlan, isActive: false })}
                                                className={`flex-1 py-4 text-xs rounded-xl font-black transition-all border-2 ${!newPlan.isActive ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-400 border-slate-100'}`}
                                            >
                                                Draft
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-6">
                                    <button
                                        type="submit"
                                        disabled={createMutation.isPending}
                                        className="w-full bg-slate-900 text-white font-black py-5 rounded-[1.5rem] hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 active:scale-95 disabled:opacity-50"
                                    >
                                        {createMutation.isPending ? 'Constructing Tier...' : 'Harden Plan'}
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

export default AdminSubscriptions;
