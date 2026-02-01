import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus, Edit2, Trash2, Check, X, Shield,
    Zap, Star, Crown, Layout, Cpu, Save,
    Package, AlertCircle, BarChart3, Ticket,
    BookOpen, DollarSign, TrendingUp, Monitor,
    Globe, User
} from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const AdminPlanManager = () => {
    const queryClient = useQueryClient();
    const [isAdding, setIsAdding] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const { data: plans, isLoading } = useQuery({
        queryKey: ['admin-plans'],
        queryFn: async () => {
            const res = await api.get('/super-admin/plans');
            return res.data;
        }
    });

    const [formData, setFormData] = useState({
        name: '',
        duration: 1,
        durationType: 'monthly',
        price: 0,
        features: [],
        featureKeys: [],
        maxStaff: 2,
        maxMedicines: 500
    });

    const planMutation = useMutation({
        mutationFn: (data) => data.id
            ? api.put(`/super-admin/plans/${data.id}`, data)
            : api.post('/super-admin/plans', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-plans']);
            toast.success('Plan saved successfully');
            resetForm();
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/super-admin/plans/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-plans']);
            toast.success('Plan deleted');
        }
    });

    const resetForm = () => {
        setIsAdding(false);
        setEditingId(null);
        setFormData({
            name: '',
            duration: 1,
            durationType: 'monthly',
            price: 0,
            features: [],
            featureKeys: [],
            maxStaff: 2,
            maxMedicines: 500
        });
    };

    const handleEdit = (plan) => {
        setEditingId(plan._id);
        setFormData({
            ...plan,
            id: plan._id
        });
        setIsAdding(true);
    };

    if (isLoading) return <div className="p-10 text-center font-bold animate-pulse text-slate-400 uppercase tracking-widest">Loading Plan Engine...</div>;

    const ALL_FEATURE_KEYS = [
        { key: 'pos_billing', label: 'POS & Retail Billing', icon: Layout },
        { key: 'inventory_unlimited', label: 'Unlimited Medicines', icon: Package },
        { key: 'low_stock_alerts', label: 'Low Stock & Expiry Alerts', icon: AlertCircle },
        { key: 'basic_reports', label: 'Basic Sales Reports', icon: BarChart3 },
        { key: 'thermal_printing', label: 'Thermal Printer Support', icon: Ticket },
        { key: 'ledgers', label: 'Customer & Supplier Ledgers', icon: BookOpen },
        { key: 'expense_mgmt', label: 'Expense Management', icon: DollarSign },
        { key: 'financial_analytics', label: 'Advanced Financial Analytics', icon: TrendingUp },
        { key: 'profit_loss', label: 'Profit/Loss Statements', icon: DollarSign },
        { key: 'returns_management', label: 'Sales Returns (Pro)', icon: Zap },
        { key: 'multi_terminal', label: 'Multi-Terminal Support', icon: Monitor },
        { key: 'audit_logs', label: 'Audit Logs & Security Info', icon: Shield },
        { key: 'global_catalog_priority', label: 'Global Catalog Priority', icon: Globe },
        { key: 'dedicated_manager', label: 'Dedicated Accounts Manager', icon: User },
        { key: 'ai_insights', label: 'Smart Analysis Engine', icon: Cpu },
    ];

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Plan Engine</h1>
                    <p className="text-slate-500 font-medium">Manage SaaS tiers, feature flags, and global pricing.</p>
                </div>
                <button
                    onClick={() => setIsAdding(true)}
                    className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-sm flex items-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10"
                >
                    <Plus className="w-5 h-5" /> Create New Tier
                </button>
            </div>

            <AnimatePresence mode="wait">
                {isAdding && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-2xl shadow-slate-200/40 space-y-8"
                    >
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">
                                {editingId ? 'Edit Subscription Tier' : 'New Subscription Tier'}
                            </h2>
                            <button onClick={resetForm} className="text-slate-400 hover:text-slate-600"><X /></button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                            <div className="space-y-3">
                                <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">Plan Name</label>
                                <input
                                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium"
                                    placeholder="e.g. Platinum Plus"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="space-y-3">
                                <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">Pricing (PKR)</label>
                                <input
                                    type="number"
                                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium"
                                    placeholder="0 for Trial"
                                    value={formData.price}
                                    onChange={e => setFormData({ ...formData, price: e.target.value })}
                                />
                            </div>
                            <div className="space-y-3">
                                <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">Duration</label>
                                <select
                                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium appearance-none"
                                    value={formData.durationType}
                                    onChange={e => setFormData({ ...formData, durationType: e.target.value })}
                                >
                                    <option value="monthly">Monthly</option>
                                    <option value="3-months">Quarterly</option>
                                    <option value="yearly">Yearly</option>
                                </select>
                            </div>
                            <div className="space-y-3">
                                <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">Medicines Limit</label>
                                <input
                                    type="number"
                                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium"
                                    value={formData.maxMedicines}
                                    onChange={e => setFormData({ ...formData, maxMedicines: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">Feature Flags (SaaS Logic)</label>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {ALL_FEATURE_KEYS.map(feature => (
                                    <button
                                        key={feature.key}
                                        onClick={() => {
                                            const keys = [...formData.featureKeys];
                                            if (keys.includes(feature.key)) {
                                                setFormData({ ...formData, featureKeys: keys.filter(k => k !== feature.key) });
                                            } else {
                                                setFormData({ ...formData, featureKeys: [...keys, feature.key] });
                                            }
                                        }}
                                        className={`flex items-center gap-3 p-5 rounded-2xl border transition-all text-left ${formData.featureKeys.includes(feature.key)
                                            ? 'bg-slate-900 border-slate-900 text-white shadow-lg'
                                            : 'bg-slate-50 border-slate-100 text-slate-500 hover:border-slate-300'
                                            }`}
                                    >
                                        <feature.icon className={`w-5 h-5 ${formData.featureKeys.includes(feature.key) ? 'text-shifa-green' : 'text-slate-400'}`} />
                                        <span className="font-bold text-xs">{feature.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="pt-6 border-t border-slate-100 flex justify-end gap-4">
                            <button
                                onClick={resetForm}
                                className="px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-sm text-slate-500 hover:bg-slate-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => planMutation.mutate(formData)}
                                disabled={planMutation.isPending}
                                className="bg-shifa-blue text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-shifa-blue/20 flex items-center gap-3 hover:scale-105 transition-all"
                            >
                                <Save className="w-5 h-5" />
                                {planMutation.isPending ? 'Syncing...' : (editingId ? 'Update Tier' : 'Activate Tier')}
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {plans?.map((plan, idx) => (
                    <motion.div
                        key={plan._id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="bg-white rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 p-10 relative overflow-hidden group hover:border-shifa-blue transition-all"
                    >
                        <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                            <button onClick={() => handleEdit(plan)} className="p-2 bg-slate-50 rounded-xl text-slate-400 hover:text-shifa-blue"><Edit2 className="w-4 h-4" /></button>
                            <button onClick={() => deleteMutation.mutate(plan._id)} className="p-2 bg-slate-50 rounded-xl text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                        </div>

                        <div className="mb-8">
                            <h3 className="text-3xl font-black text-slate-900 tracking-tight mb-2 uppercase">{plan.name}</h3>
                            <div className="flex items-baseline gap-2">
                                <span className="text-4xl font-black text-slate-900">PKR {plan.price.toLocaleString()}</span>
                                <span className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">/ {plan.durationType}</span>
                            </div>
                        </div>

                        <div className="space-y-4 mb-10">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Included Features</p>
                            {plan.featureKeys.map(k => (
                                <div key={k} className="flex items-center gap-3 text-slate-600">
                                    <div className="w-5 h-5 rounded-full bg-emerald-50 flex items-center justify-center">
                                        <Check className="w-3 h-3 text-emerald-500" />
                                    </div>
                                    <span className="text-xs font-bold">{ALL_FEATURE_KEYS.find(f => f.key === k)?.label || k}</span>
                                </div>
                            ))}
                            <div className="flex items-center gap-3 text-slate-600">
                                <div className="w-5 h-5 rounded-full bg-blue-50 flex items-center justify-center">
                                    <Layout className="w-3 h-3 text-shifa-blue" />
                                </div>
                                <span className="text-xs font-bold">Max {plan.maxMedicines} Inventory Items</span>
                            </div>
                        </div>

                        <div className="pt-8 border-t border-slate-50 flex items-center justify-between">
                            <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${plan.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                                {plan.isActive ? 'Live' : 'Draft'}
                            </span>
                            <span className="text-[10px] text-slate-400 font-bold">Updated: {new Date(plan.updatedAt || plan.createdAt).toLocaleDateString()}</span>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export default AdminPlanManager;
