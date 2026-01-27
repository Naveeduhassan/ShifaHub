// src/pages/admin/CreateStore.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import {
    Building2,
    Phone,
    MapPin,
    User,
    Mail,
    Lock,
    ArrowLeft,
    PlusCircle,
    Store as StoreIcon,
    ShieldCheck
} from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const CreateStore = () => {
    const [formData, setFormData] = useState({
        name: '',
        address: '',
        phone: '',
        ownerName: '',
        ownerEmail: '',
        ownerPassword: '',
        optionalExtras: {
            hasScannerSupport: false,
            hasCustomDev: false,
            hasManagedBackups: false,
            hasHosting: false
        }
    });
    const navigate = useNavigate();

    const createStoreMutation = useMutation({
        mutationFn: (data) => api.post('/super-admin/stores', data),
        onSuccess: () => {
            toast.success('Store created successfully!');
            navigate('/admin/stores');
        },
        onError: (err) => {
            toast.error(`Error: ${err.response?.data?.msg || err.message}`);
        }
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        createStoreMutation.mutate(formData);
    };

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
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Onboard New Pharmacy</h1>
                    <p className="text-slate-500 font-bold mt-1">Register a new medical store and configure its owner account.</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Store Details */}
                <div className="lg:col-span-2 space-y-8">
                    <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-shifa-blue/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

                        <div className="flex items-center gap-3 mb-8 relative">
                            <div className="p-3 bg-blue-50 rounded-2xl text-shifa-blue">
                                <StoreIcon className="w-6 h-6" />
                            </div>
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Pharmacy Information</h2>
                        </div>

                        <div className="space-y-6 relative">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Store Legal Name</label>
                                    <div className="relative">
                                        <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                                        <input
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-bold text-slate-700"
                                            placeholder="e.g. Al-Shifa Pharmacy"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Official Contact</label>
                                    <div className="relative">
                                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                                        <input
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleChange}
                                            className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-bold text-slate-700"
                                            placeholder="0300-1234567"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Physical Address</label>
                                <div className="relative">
                                    <MapPin className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
                                    <textarea
                                        name="address"
                                        value={formData.address}
                                        onChange={handleChange}
                                        rows="3"
                                        className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue outline-none transition-all font-bold text-slate-700 resize-none"
                                        placeholder="Full address of the medical store..."
                                        required
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

                        <div className="flex items-center gap-3 mb-8 relative">
                            <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
                                <User className="w-6 h-6" />
                            </div>
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Owner Credentials</h2>
                        </div>

                        <div className="space-y-6 relative text-left">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Full Name</label>
                                    <div className="relative">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                                        <input
                                            name="ownerName"
                                            value={formData.ownerName}
                                            onChange={handleChange}
                                            className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all font-bold text-slate-700"
                                            placeholder="Proprietor Name"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                                    <div className="relative">
                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                                        <input
                                            name="ownerEmail"
                                            type="email"
                                            value={formData.ownerEmail}
                                            onChange={handleChange}
                                            className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all font-bold text-slate-700"
                                            placeholder="owner@shifahub.pk"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Initial Security Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                                    <input
                                        name="ownerPassword"
                                        type="password"
                                        value={formData.ownerPassword}
                                        onChange={handleChange}
                                        className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all font-bold text-slate-700"
                                        placeholder="••••••••"
                                        required
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: CTA & Info */}
                <div className="space-y-8">
                    <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                        <div className="flex items-center gap-2 mb-6 px-1">
                            <ShieldCheck className="w-5 h-5 text-shifa-blue" />
                            <h4 className="font-black text-slate-900">Optional Extras</h4>
                        </div>
                        <div className="space-y-4">
                            {[
                                { key: 'hasScannerSupport', label: 'Barcode Scanner Support', price: '25k' },
                                { key: 'hasCustomDev', label: 'Custom Development', price: '10k+' },
                                { key: 'hasManagedBackups', label: 'Managed Cloud Backups', price: '12k' },
                                { key: 'hasHosting', label: 'Hosting & Domain', price: '15k' }
                            ].map((item) => (
                                <label key={item.key} className="flex items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-2xl cursor-pointer hover:border-shifa-blue transition-all group">
                                    <div className="flex items-center gap-3">
                                        <input
                                            type="checkbox"
                                            checked={formData.optionalExtras?.[item.key] || false}
                                            onChange={(e) => setFormData({
                                                ...formData,
                                                optionalExtras: {
                                                    ...formData.optionalExtras,
                                                    [item.key]: e.target.checked
                                                }
                                            })}
                                            className="w-5 h-5 rounded-lg border-2 border-slate-300 text-shifa-blue focus:ring-0 cursor-pointer"
                                        />
                                        <span className="text-sm font-bold text-slate-700 group-hover:text-slate-900">{item.label}</span>
                                    </div>
                                    <span className="text-[10px] font-black bg-white px-2 py-1 rounded-lg border border-slate-200 text-slate-400 uppercase">{item.price}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div className="bg-slate-900 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

                        <ShieldCheck className="w-12 h-12 text-shifa-blue mb-6" />
                        <h3 className="text-2xl font-black mb-4">Finalize Registration</h3>
                        <p className="text-slate-400 text-sm font-bold mb-8 leading-relaxed">
                            By creating this store, the system will automatically generate a dedicated workspace for the owner and send an onboarding email.
                        </p>

                        <button
                            type="submit"
                            disabled={createStoreMutation.isPending}
                            className="w-full bg-white text-slate-900 font-black py-5 rounded-2xl hover:bg-shifa-blue hover:text-white transition-all shadow-xl active:scale-95 flex items-center justify-center gap-2"
                        >
                            {createStoreMutation.isPending ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <PlusCircle className="w-5 h-5" />
                                    Initialize Pharmacy
                                </>
                            )}
                        </button>
                    </div>

                    <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                        <h4 className="font-black text-slate-900 mb-4 px-1">Quick Tips</h4>
                        <ul className="space-y-4">
                            {[
                                'Ensure phone number is unique',
                                'Email must be active for alerts',
                                'Store name appears on invoices',
                                'Owner can change password later'
                            ].map((tip, i) => (
                                <li key={i} className="flex items-start gap-3">
                                    <div className="w-5 h-5 bg-shifa-blue/10 rounded-full flex items-center justify-center mt-0.5">
                                        <div className="w-1.5 h-1.5 bg-shifa-blue rounded-full" />
                                    </div>
                                    <span className="text-xs font-bold text-slate-500">{tip}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </form>
        </motion.div>
    );
};

export default CreateStore;