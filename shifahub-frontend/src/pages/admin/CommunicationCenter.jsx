import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Bell, Send, Trash2, Megaphone,
    AlertTriangle, Info, CheckCircle, X, Plus,
    Users, Clock, Globe
} from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const CommunicationCenter = () => {
    const queryClient = useQueryClient();
    const [isCreating, setIsCreating] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        message: '',
        type: 'info',
        targetAudience: 'all'
    });

    const { data: announcements, isLoading } = useQuery({
        queryKey: ['admin-announcements'],
        queryFn: async () => {
            const res = await api.get('/super-admin/announcements');
            return res.data;
        }
    });

    const createMutation = useMutation({
        mutationFn: (data) => api.post('/super-admin/announcements', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-announcements']);
            toast.success('Announcement broadcast successfully');
            setIsCreating(false);
            setFormData({ title: '', message: '', type: 'info', targetAudience: 'all' });
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/super-admin/announcements/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-announcements']);
            toast.success('Announcement removed');
        }
    });

    if (isLoading) return <div className="p-10 text-center font-bold animate-pulse text-slate-400 uppercase tracking-widest">Waking up Broadcast Engine...</div>;

    const getTypeIcon = (type) => {
        switch (type) {
            case 'warning': return <AlertTriangle className="text-amber-500" />;
            case 'danger': return <X className="text-rose-500" />;
            case 'success': return <CheckCircle className="text-emerald-500" />;
            case 'maintenance': return <Clock className="text-blue-500" />;
            default: return <Info className="text-shifa-blue" />;
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Megaphone className="text-shifa-blue w-10 h-10" />
                        Broadcast Center
                    </h1>
                    <p className="text-slate-500 font-medium">Platform-wide communication and maintenance notices.</p>
                </div>
                <button
                    onClick={() => setIsCreating(true)}
                    className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-sm flex items-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10"
                >
                    <Plus className="w-5 h-5" /> New Announcement
                </button>
            </div>

            <AnimatePresence>
                {isCreating && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-2xl space-y-8"
                    >
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Draft Global Message</h2>
                            <button onClick={() => setIsCreating(false)} className="text-slate-400 hover:text-slate-600"><X /></button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-3">
                                <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">Message Title</label>
                                <input
                                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium"
                                    placeholder="e.g. Server Maintenance Notice"
                                    value={formData.title}
                                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                                />
                            </div>
                            <div className="flex gap-4">
                                <div className="space-y-3 flex-1">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">Notice Type</label>
                                    <select
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 focus:bg-white focus:outline-none transition-all font-medium appearance-none"
                                        value={formData.type}
                                        onChange={e => setFormData({ ...formData, type: e.target.value })}
                                    >
                                        <option value="info">Information</option>
                                        <option value="warning">System Warning</option>
                                        <option value="danger">Urgent Action</option>
                                        <option value="maintenance">Maintenance</option>
                                    </select>
                                </div>
                                <div className="space-y-3 flex-1">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">Target</label>
                                    <select
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 focus:bg-white focus:outline-none transition-all font-medium appearance-none"
                                        value={formData.targetAudience}
                                        onChange={e => setFormData({ ...formData, targetAudience: e.target.value })}
                                    >
                                        <option value="all">All Stores</option>
                                        <option value="active_stores">Active Only</option>
                                        <option value="expired_stores">Expired Only</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">Message Body</label>
                            <textarea
                                className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-3xl text-slate-800 focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium h-32"
                                placeholder="Write your platform announcement here..."
                                value={formData.message}
                                onChange={e => setFormData({ ...formData, message: e.target.value })}
                            />
                        </div>

                        <div className="flex justify-end gap-4">
                            <button
                                onClick={() => setIsCreating(false)}
                                className="px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-sm text-slate-500 hover:bg-slate-50"
                            >
                                Discard
                            </button>
                            <button
                                onClick={() => createMutation.mutate(formData)}
                                disabled={createMutation.isPending}
                                className="bg-shifa-blue text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-shifa-blue/20 flex items-center gap-3 hover:scale-105 transition-all"
                            >
                                <Send className="w-5 h-5" />
                                {createMutation.isPending ? 'Broadcasting...' : 'Send Global Broadcast'}
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid gap-6">
                {announcements?.length > 0 ? announcements.map((item, idx) => (
                    <motion.div
                        key={item._id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center justify-between group"
                    >
                        <div className="flex items-center gap-6">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center bg-slate-50 border border-slate-100 shadow-inner group-hover:scale-110 transition-transform`}>
                                {getTypeIcon(item.type)}
                            </div>
                            <div>
                                <div className="flex items-center gap-3 mb-1">
                                    <h3 className="text-xl font-black text-slate-900 tracking-tight">{item.title}</h3>
                                    <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-slate-100 text-slate-500">
                                        {item.type}
                                    </span>
                                </div>
                                <p className="text-slate-500 font-medium line-clamp-1 max-w-2xl">{item.message}</p>
                                <div className="flex items-center gap-4 mt-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                    <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {item.targetAudience.replace('_', ' ')}</span>
                                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(item.createdAt).toLocaleDateString()}</span>
                                    <span className="flex items-center gap-1 text-emerald-500"><Globe className="w-3 h-3" /> Live on Dashboards</span>
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => deleteMutation.mutate(item._id)}
                            className="p-4 rounded-2xl bg-slate-50 text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
                        >
                            <Trash2 className="w-5 h-5" />
                        </button>
                    </motion.div>
                )) : (
                    <div className="text-center py-20 bg-slate-50 rounded-[4rem] border-4 border-dashed border-slate-100">
                        <Megaphone className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                        <p className="text-slate-400 font-black uppercase tracking-widest">No global announcements sent yet.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CommunicationCenter;
