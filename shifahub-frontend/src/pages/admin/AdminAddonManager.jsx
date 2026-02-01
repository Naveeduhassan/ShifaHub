import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus, Edit3, Trash2, Zap, Palette, Tag,
    ChevronRight, CheckCircle2, XCircle, Search,
    ScanLine, Cloud, Server, Hammer, Shield, Monitor
} from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const ICONS = { ScanLine, Cloud, Server, Hammer, Zap, Shield, Monitor };
const COLORS = ['blue', 'emerald', 'indigo', 'amber', 'rose', 'purple', 'slate', 'cyan'];

const AdminAddonManager = () => {
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingAddon, setEditingAddon] = useState(null);
    const [formData, setFormData] = useState({
        key: '', title: '', description: '', price: '', icon: 'Zap', color: 'blue', isActive: true
    });

    const { data: addons, isLoading } = useQuery({
        queryKey: ['admin-marketplace-addons'],
        queryFn: async () => {
            const res = await api.get('/super-admin/marketplace/addons');
            return res.data;
        }
    });

    const createMutation = useMutation({
        mutationFn: (data) => api.post('/super-admin/marketplace/addons', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-marketplace-addons']);
            toast.success('Add-on created successfully!');
            closeModal();
        }
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }) => api.put(`/super-admin/marketplace/addons/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-marketplace-addons']);
            toast.success('Add-on updated successfully!');
            closeModal();
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/super-admin/marketplace/addons/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-marketplace-addons']);
            toast.success('Add-on removed from ecosystem.');
        }
    });

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingAddon(null);
        setFormData({ key: '', title: '', description: '', price: '', icon: 'Zap', color: 'blue', isActive: true });
    };

    const handleEdit = (addon) => {
        setEditingAddon(addon);
        setFormData(addon);
        setIsModalOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingAddon) {
            updateMutation.mutate({ id: editingAddon._id, data: formData });
        } else {
            createMutation.mutate(formData);
        }
    };

    const filteredAddons = addons?.filter(a =>
        a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.key.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (isLoading) return <div className="p-20 text-center font-black animate-pulse text-slate-300">Syncing Add-on Engine...</div>;

    return (
        <div className="space-y-8 pb-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Zap className="text-shifa-blue w-10 h-10" />
                        Marketplace Manager
                    </h1>
                    <p className="text-slate-500 font-medium whitespace-nowrap">Control the global catalog of premium features and services.</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-sm flex items-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10"
                >
                    <Plus className="w-5 h-5" /> New Offering
                </button>
            </div>

            <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-wrap gap-4 items-center">
                <div className="flex items-center gap-3 bg-slate-50 px-6 py-3 rounded-2xl border border-slate-100 flex-1 max-w-xl">
                    <Search className="w-5 h-5 text-slate-400" />
                    <input
                        className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 w-full placeholder:text-slate-300"
                        placeholder="Search catalog by title or key..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <AnimatePresence>
                    {filteredAddons?.map((addon) => (
                        <motion.div
                            key={addon._id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden"
                        >
                            {!addon.isActive && (
                                <div className="absolute top-0 right-0 bg-rose-500 text-white px-4 py-1 text-[8px] font-black uppercase tracking-[0.2em] transform rotate-45 translate-x-6 translate-y-2">
                                    Disabled
                                </div>
                            )}
                            <div className="flex gap-8">
                                <div className={`w-20 h-20 rounded-3xl bg-${addon.color}-50 flex items-center justify-center text-${addon.color}-600 flex-shrink-0`}>
                                    {React.createElement(ICONS[addon.icon] || Zap, { size: 40 })}
                                </div>
                                <div className="flex-1 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-full border border-slate-100">{addon.key}</span>
                                        <div className="flex gap-2">
                                            <button onClick={() => handleEdit(addon)} className="p-3 bg-slate-50 text-slate-400 hover:text-shifa-blue hover:bg-shifa-blue/5 rounded-xl transition-all"><Edit3 size={16} /></button>
                                            <button onClick={() => { if (window.confirm('Delete this offering?')) deleteMutation.mutate(addon._id) }} className="p-3 bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"><Trash2 size={16} /></button>
                                        </div>
                                    </div>
                                    <h3 className="text-xl font-black text-slate-900">{addon.title}</h3>
                                    <p className="text-slate-500 text-sm font-medium line-clamp-2 leading-relaxed">{addon.description}</p>
                                    <div className="pt-4 border-t border-slate-50 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Tag className="w-4 h-4 text-emerald-500" />
                                            <span className="font-black text-slate-900">{addon.price}</span>
                                        </div>
                                        {addon.isActive ? (
                                            <span className="flex items-center gap-1.5 text-[10px] font-black text-emerald-500 uppercase tracking-widest">
                                                <CheckCircle2 size={12} /> Active & Selling
                                            </span>
                                        ) : (
                                            <span className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                                <XCircle size={12} /> Hidden from Hub
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {/* Editor Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeModal} className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" />
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl relative z-10 overflow-hidden">
                            <form onSubmit={handleSubmit} className="p-10 space-y-8">
                                <div className="flex items-center justify-between border-b border-slate-50 pb-6 -mx-10 px-10">
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">{editingAddon ? 'Update Offering' : 'New Platform Offering'}</h2>
                                    <div className="flex items-center gap-3">
                                        <span className="text-xs font-bold text-slate-400">Market Visibility</span>
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                                            className={`w-14 h-7 rounded-full transition-all relative ${formData.isActive ? 'bg-emerald-500' : 'bg-slate-200'}`}
                                        >
                                            <div className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${formData.isActive ? 'right-1' : 'left-1'}`} />
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Technical Key</label>
                                        <input
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:bg-white focus:border-shifa-blue outline-none transition-all"
                                            placeholder="e.g. hasScannerSupport"
                                            value={formData.key}
                                            onChange={e => setFormData({ ...formData, key: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Display Title</label>
                                        <input
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:bg-white focus:border-shifa-blue outline-none transition-all"
                                            placeholder="e.g. Barcode Scanning"
                                            value={formData.title}
                                            onChange={e => setFormData({ ...formData, title: e.target.value })}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Description</label>
                                    <textarea
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-[2rem] text-sm font-bold text-slate-700 focus:bg-white focus:border-shifa-blue outline-none transition-all resize-none h-24"
                                        placeholder="Explain what this offering provides to the store owner..."
                                        value={formData.description}
                                        onChange={e => setFormData({ ...formData, description: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Price Label</label>
                                        <input
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:bg-white focus:border-shifa-blue outline-none transition-all"
                                            placeholder="e.g. 25,000 PKR"
                                            value={formData.price}
                                            onChange={e => setFormData({ ...formData, price: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Icon Style</label>
                                        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                                            {Object.keys(ICONS).map(icon => (
                                                <button
                                                    key={icon}
                                                    type="button"
                                                    onClick={() => setFormData({ ...formData, icon })}
                                                    className={`p-3 rounded-xl border transition-all flex-shrink-0 ${formData.icon === icon ? 'bg-shifa-blue border-shifa-blue text-white shadow-lg' : 'bg-slate-50 border-slate-100 text-slate-400'}`}
                                                >
                                                    {React.createElement(ICONS[icon], { size: 20 })}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Visual Theme (Color)</label>
                                    <div className="flex gap-3">
                                        {COLORS.map(color => (
                                            <button
                                                key={color}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, color })}
                                                className={`w-10 h-10 rounded-xl border-2 transition-all flex items-center justify-center ${formData.color === color ? 'border-shifa-blue scale-110 shadow-lg' : 'border-transparent'}`}
                                            >
                                                <div className={`w-6 h-6 rounded-lg bg-${color}-500`} />
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="pt-8 border-t border-slate-50 flex justify-end gap-4">
                                    <button type="button" onClick={closeModal} className="px-8 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">Cancel</button>
                                    <button
                                        type="submit"
                                        disabled={createMutation.isPending || updateMutation.isPending}
                                        className="bg-shifa-blue text-white px-10 py-5 rounded-[2rem] font-black uppercase tracking-widest text-xs shadow-2xl shadow-shifa-blue/30 flex items-center gap-3 hover:scale-105 transition-all disabled:opacity-50"
                                    >
                                        {editingAddon ? 'Save Changes' : 'Create Offering'}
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

export default AdminAddonManager;
