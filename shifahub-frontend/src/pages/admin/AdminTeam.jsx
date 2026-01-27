import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Users, Plus, Mail, Shield,
    Lock, MoreVertical, Trash2, CheckCircle,
    UserPlus, Search, Filter, Cpu, DollarSign, Headphones
} from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const AdminTeam = () => {
    const queryClient = useQueryClient();
    const [isAdding, setIsAdding] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'support'
    });

    const { data: team, isLoading } = useQuery({
        queryKey: ['admin-team'],
        queryFn: async () => {
            const res = await api.get('/super-admin/team');
            return res.data;
        }
    });

    const createMutation = useMutation({
        mutationFn: (data) => api.post('/super-admin/team', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-team']);
            toast.success('Admin team member added');
            setIsAdding(false);
            setFormData({ name: '', email: '', password: '', role: 'support' });
        }
    });

    const getRoleIcon = (role) => {
        switch (role) {
            case 'superAdmin': return <Shield className="text-shifa-blue" />;
            case 'support': return <Headphones className="text-emerald-500" />;
            case 'finance': return <DollarSign className="text-amber-500" />;
            case 'admin': return <Cpu className="text-purple-500" />;
            default: return <Users className="text-slate-400" />;
        }
    };

    if (isLoading) return <div className="p-10 text-center font-bold animate-pulse text-slate-400 uppercase tracking-widest">Calling the Squad...</div>;

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Users className="text-shifa-blue w-10 h-10" />
                        Internal Team
                    </h1>
                    <p className="text-slate-500 font-medium">Manage platform staff, support agents, and finance controllers.</p>
                </div>
                <button
                    onClick={() => setIsAdding(true)}
                    className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-sm flex items-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10"
                >
                    <UserPlus className="w-5 h-5" /> Add Team Member
                </button>
            </div>

            <AnimatePresence>
                {isAdding && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-2xl space-y-8"
                    >
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">New Internal Access</h2>
                            <button onClick={() => setIsAdding(false)} className="text-slate-400">Esc</button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Full Name</label>
                                <input
                                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 outline-none focus:bg-white transition-all"
                                    placeholder="Naveed"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Work Email</label>
                                <input
                                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 outline-none focus:bg-white transition-all"
                                    placeholder="naveed@shifahub.com"
                                    value={formData.email}
                                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Temp Password</label>
                                <input
                                    type="password"
                                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 outline-none focus:bg-white transition-all"
                                    value={formData.password}
                                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Access Role</label>
                                <select
                                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 outline-none appearance-none focus:bg-white transition-all"
                                    value={formData.role}
                                    onChange={e => setFormData({ ...formData, role: e.target.value })}
                                >
                                    <option value="support">Support Agent</option>
                                    <option value="finance">Finance Auditor</option>
                                    <option value="admin">Platform Admin</option>
                                    <option value="superAdmin">Super Master</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex justify-end gap-4">
                            <button onClick={() => setIsAdding(false)} className="px-8 py-3 text-sm font-black text-slate-400 uppercase tracking-widest">Cancel</button>
                            <button
                                onClick={() => createMutation.mutate(formData)}
                                className="bg-shifa-blue text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-shifa-blue/10 flex items-center gap-2 hover:scale-105 transition-all"
                            >
                                <CheckCircle className="w-5 h-5" /> Activate access
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {team?.map(member => (
                    <motion.div
                        key={member._id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-xl hover:shadow-slate-200/50 transition-all"
                    >
                        <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button className="p-2 bg-slate-50 rounded-xl text-slate-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                        </div>

                        <div className="flex items-center gap-4 mb-6">
                            <div className="w-16 h-16 rounded-[1.5rem] bg-slate-50 flex items-center justify-center border border-slate-100 group-hover:bg-shifa-blue/5 transition-colors">
                                {getRoleIcon(member.role)}
                            </div>
                            <div>
                                <h3 className="text-lg font-black text-slate-900 tracking-tight">{member.name}</h3>
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-shifa-blue">{member.role}</span>
                                    <div className="w-1 h-1 rounded-full bg-slate-200" />
                                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Active</span>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                                <Mail className="w-3 h-3" /> {member.email}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] font-black text-slate-300 uppercase tracking-widest">
                                <Lock className="w-3 h-3" /> Last login: Just now
                            </div>
                        </div>

                        <div className="mt-6 pt-6 border-t border-slate-50 flex items-center justify-between">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ID: {member._id.substring(18)}</span>
                            <button className="text-[10px] font-black uppercase tracking-widest text-slate-900 hover:underline">Revoke Access</button>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export default AdminTeam;
