// src/pages/admin/EditStore.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
    Store,
    MapPin,
    Phone,
    Globe,
    Shield,
    Save,
    X,
    ArrowLeft,
    Building2,
    Settings,
    CheckCircle,
    AlertTriangle,
    PlusCircle,
    ArrowRight,
    ScanLine,
    Cloud,
    Server,
    Hammer,
    Zap,
    Monitor
} from 'lucide-react';
import { motion } from 'framer-motion';
const ICONS = { ScanLine, Cloud, Server, Hammer, Zap, Shield, Monitor };
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const EditStore = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        address: '',
        phone: '',
        isActive: true,
        language: 'en',
        optionalExtras: {}
    });

    const { data: addons } = useQuery({
        queryKey: ['marketplace-addons'],
        queryFn: async () => {
            const res = await api.get('/super-admin/marketplace/addons');
            return res.data;
        }
    });

    const { isLoading } = useQuery({
        queryKey: ['store', id],
        queryFn: async () => {
            const res = await api.get(`/super-admin/stores/${id}`);
            setFormData({
                name: res.data.name,
                address: res.data.address,
                phone: res.data.phone,
                isActive: res.data.isActive,
                language: res.data.language || 'en',
                optionalExtras: res.data.optionalExtras || {}
            });
            return res.data;
        }
    });

    const updateStoreMutation = useMutation({
        mutationFn: (data) => api.put(`/super-admin/stores/${id}`, data),
        onSuccess: () => {
            toast.success('Store updated successfully!');
            navigate('/admin/stores');
        },
        onError: (err) => {
            toast.error(`Error: ${err.response?.data?.msg || err.message}`);
        }
    });

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        if (name.startsWith('opt_')) {
            const key = name.replace('opt_', '');
            setFormData({
                ...formData,
                optionalExtras: {
                    ...formData.optionalExtras,
                    [key]: checked
                }
            });
        } else {
            setFormData({
                ...formData,
                [name]: type === 'checkbox' ? checked : value
            });
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        updateStoreMutation.mutate(formData);
    };

    if (isLoading) return (
        <div className="flex items-center justify-center h-[calc(100vh-200px)]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-shifa-blue"></div>
        </div>
    );

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-5xl mx-auto pb-20"
        >
            <div className="flex items-center gap-4 mb-8">
                <button
                    onClick={() => navigate('/admin/stores')}
                    className="p-3 bg-white border border-slate-100 rounded-2xl text-slate-400 hover:text-shifa-blue hover:shadow-lg transition-all"
                >
                    <ArrowLeft className="w-6 h-6" />
                </button>
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Modify Pharmacy</h1>
                    <p className="text-slate-500 font-bold mt-1">Updating configuration for <span className="text-shifa-blue">{formData.name}</span></p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-8">
                    <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-2xl relative overflow-hidden text-left">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-shifa-blue/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

                        <div className="flex items-center gap-3 mb-8 relative">
                            <div className="p-3 bg-blue-50 rounded-2xl text-shifa-blue">
                                <Building2 className="w-6 h-6" />
                            </div>
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Core Configuration</h2>
                        </div>

                        <div className="space-y-6 relative">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Pharmacy Name</label>
                                    <div className="relative">
                                        <Store className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                                        <input
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-bold text-slate-700"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Contact Number</label>
                                    <div className="relative">
                                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                                        <input
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleChange}
                                            className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-bold text-slate-700"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Workplace Address</label>
                                <div className="relative">
                                    <MapPin className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
                                    <textarea
                                        name="address"
                                        value={formData.address}
                                        onChange={handleChange}
                                        rows="3"
                                        className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-bold text-slate-700 resize-none"
                                        required
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-2xl relative overflow-hidden text-left">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-slate-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

                        <div className="flex items-center gap-3 mb-8 relative">
                            <div className="p-3 bg-slate-50 rounded-2xl text-slate-600">
                                <Settings className="w-6 h-6" />
                            </div>
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Localization & Status</h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">System Language</label>
                                <div className="relative">
                                    <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                                    <select
                                        name="language"
                                        value={formData.language}
                                        onChange={handleChange}
                                        className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-bold text-slate-700 appearance-none"
                                    >
                                        <option value="en">English (default)</option>
                                        <option value="ur">Urdu (اردو)</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex flex-col justify-end pb-1">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2">Operational Status</label>
                                <div
                                    onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                                    className={`flex items-center justify-between p-4 rounded-2xl border-2 cursor-pointer transition-all ${formData.isActive ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${formData.isActive ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                                            {formData.isActive ? <CheckCircle className="w-5 h-5 text-white" /> : <AlertTriangle className="w-5 h-5 text-white" />}
                                        </div>
                                        <span className={`font-black ${formData.isActive ? 'text-emerald-700' : 'text-rose-700'}`}>
                                            {formData.isActive ? 'Active & Live' : 'Maintenance / Inactive'}
                                        </span>
                                    </div>
                                    <div className={`w-12 h-6 rounded-full relative transition-colors ${formData.isActive ? 'bg-emerald-200' : 'bg-rose-200'}`}>
                                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${formData.isActive ? 'right-1' : 'left-1'}`} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sidebar Actions */}
                <div className="space-y-8">
                    <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                        <div className="flex items-center gap-2 mb-6 px-1">
                            <Shield className="w-5 h-5 text-shifa-blue" />
                            <h4 className="font-black text-slate-900">Optional Extras</h4>
                        </div>
                        <div className="space-y-4">
                            {addons?.map((item) => (
                                <label key={item.key} className="flex items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-2xl cursor-pointer hover:border-shifa-blue transition-all group">
                                    <div className="flex items-center gap-3">
                                        <input
                                            type="checkbox"
                                            name={`opt_${item.key}`}
                                            checked={formData.optionalExtras?.[item.key] || false}
                                            onChange={handleChange}
                                            className="w-5 h-5 rounded-lg border-2 border-slate-300 text-shifa-blue focus:ring-0 cursor-pointer"
                                        />
                                        <div className="flex flex-col">
                                            <span className="text-sm font-bold text-slate-700 group-hover:text-slate-900">{item.title}</span>
                                            <span className="text-[9px] font-medium text-slate-400">{item.key}</span>
                                        </div>
                                    </div>
                                    <span className="text-[10px] font-black bg-white px-2 py-1 rounded-lg border border-slate-200 text-slate-400 uppercase">{item.price}</span>
                                </label>
                            ))}
                            {(!addons || addons.length === 0) && (
                                <p className="text-center py-4 text-xs font-bold text-slate-400">No dynamic add-ons found in registry.</p>
                            )}
                        </div>
                    </div>

                    <div className="bg-slate-900 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

                        <Save className="w-12 h-12 text-shifa-blue mb-6 border-2 border-shifa-blue/20 p-2 rounded-2xl" />
                        <h3 className="text-2xl font-black mb-4">Commit Changes</h3>
                        <p className="text-slate-400 text-sm font-bold mb-8 leading-relaxed">
                            Changes will take effect immediately. The owner will see the updated configuration upon their next sync.
                        </p>

                        <div className="space-y-4">
                            <button
                                type="submit"
                                disabled={updateStoreMutation.isPending}
                                className="w-full bg-white text-slate-900 font-black py-5 rounded-2xl hover:bg-shifa-blue hover:text-white transition-all shadow-xl active:scale-95 flex items-center justify-center gap-2"
                            >
                                {updateStoreMutation.isPending ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-5 h-5" />
                                        Update Pharmacy
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate('/admin/stores')}
                                className="w-full bg-slate-800 text-slate-400 font-black py-4 rounded-2xl hover:bg-slate-700 hover:text-white transition-all flex items-center justify-center gap-2"
                            >
                                <X className="w-5 h-5" />
                                Discard Changes
                            </button>
                        </div>
                    </div>

                    <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl overflow-hidden relative">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-shifa-blue/5 -translate-y-1/2 translate-x-1/2 rounded-full" />
                        <h4 className="font-black text-slate-900 mb-6 flex items-center gap-2">
                            <Shield className="w-5 h-5 text-shifa-blue" />
                            Security Audit
                        </h4>
                        <div className="space-y-4">
                            <div className="p-4 bg-slate-50 rounded-2xl">
                                <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Last Synchronization</p>
                                <p className="text-sm font-bold text-slate-700">Just moments ago</p>
                            </div>
                            <div className="p-4 bg-slate-50 rounded-2xl">
                                <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Encryption Mode</p>
                                <p className="text-sm font-bold text-slate-700">AES-256 Multi-tenant</p>
                            </div>
                        </div>
                    </div>
                </div>
            </form>
        </motion.div>
    );
};

export default EditStore;
