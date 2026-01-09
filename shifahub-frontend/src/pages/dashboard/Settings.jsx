// src/pages/dashboard/Settings.jsx
import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    Settings as SettingsIcon,
    Store,
    MapPin,
    Phone,
    Bell,
    Save,
    Shield,
    Languages,
    Key,
    Calendar,
    User,
    Lock,
    Database
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import BackupRestore from '../../components/settings/BackupRestore';

const Settings = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState('profile');
    const [formData, setFormData] = useState({
        name: '',
        address: '',
        phone: '',
        alertDays: 30,
        language: 'en',
        defaultReportRange: '1'
    });

    const [securityData, setSecurityData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [passwordError, setPasswordError] = useState('');

    const { data: store, isLoading } = useQuery({
        queryKey: ['my-store'],
        queryFn: async () => {
            const res = await api.get('/store/me');
            return res.data;
        }
    });

    useEffect(() => {
        if (store) {
            setFormData({
                name: store.name || '',
                address: store.address || '',
                phone: store.phone || '',
                alertDays: store.alertDays || 30,
                language: store.language || 'en',
                defaultReportRange: store.defaultReportRange || '1'
            });
        }
    }, [store]);

    const updateMutation = useMutation({
        mutationFn: (data) => api.put('/store/settings', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['my-store']);
            alert(isRtl ? 'ترتیبات محفوظ ہو گئی ہیں' : 'Settings updated successfully!');
        }
    });

    const passwordMutation = useMutation({
        mutationFn: (data) => api.put('/auth/profile', data),
        onSuccess: () => {
            alert(isRtl ? 'پاس ورڈ تبدیل ہو گیا ہے' : 'Password updated successfully!');
            setSecurityData({ currentPassword: '', newPassword: '', confirmPassword: '' });
            setPasswordError('');
        },
        onError: (err) => {
            alert(err.response?.data?.msg || 'Update failed');
        }
    });

    const handlePasswordSubmit = (e) => {
        e.preventDefault();
        if (securityData.newPassword !== securityData.confirmPassword) {
            setPasswordError(isRtl ? 'پاس ورڈز میچ نہیں کرتے' : 'Passwords do not match');
            return;
        }
        passwordMutation.mutate({
            currentPassword: securityData.currentPassword,
            newPassword: securityData.newPassword
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        updateMutation.mutate(formData);
    };

    const inputClasses = `w-full ${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium`;

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-8 ${isRtl ? 'font-urdu' : ''} max-w-5xl`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <SettingsIcon className="text-shifa-blue w-10 h-10" />
                        {t('settings')}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1 ml-1">
                        {isRtl ? 'اپنے اسٹور کی معلومات اور ترتیبات تبدیل کریں' : 'Manage your store profile and system preferences'}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Sidebar */}
                <div className="space-y-4">
                    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-2">
                        <button
                            onClick={() => setActiveTab('profile')}
                            className={`w-full flex items-center gap-3 p-4 rounded-2xl font-black transition-all ${activeTab === 'profile'
                                ? 'bg-shifa-blue text-white'
                                : 'text-slate-500 hover:bg-slate-50'
                                }`}
                        >
                            <Store className="w-5 h-5" />
                            {isRtl ? 'اسٹور پروفائل' : 'Store Profile'}
                        </button>
                        {/* <button
                            onClick={() => setActiveTab('notifications')}
                            className={`w-full flex items-center gap-3 p-4 rounded-2xl font-bold transition-all ${activeTab === 'notifications'
                                ? 'bg-shifa-blue text-white font-black'
                                : 'text-slate-500 hover:bg-slate-50'
                                }`}
                        >
                            <Bell className="w-5 h-5" />
                            {isRtl ? 'اطلاعات کی ترتیبات' : 'Notifications'}
                        </button> */}
                        <button
                            onClick={() => setActiveTab('security')}
                            className={`w-full flex items-center gap-3 p-4 rounded-2xl font-bold transition-all ${activeTab === 'security'
                                ? 'bg-shifa-blue text-white font-black'
                                : 'text-slate-500 hover:bg-slate-50'
                                }`}
                        >
                            <Shield className="w-5 h-5" />
                            {isRtl ? 'سیکورٹی' : 'Security'}
                        </button>
                        <button
                            onClick={() => setActiveTab('backups')}
                            className={`w-full flex items-center gap-3 p-4 rounded-2xl font-bold transition-all ${activeTab === 'backups'
                                ? 'bg-shifa-blue text-white font-black'
                                : 'text-slate-500 hover:bg-slate-50'
                                }`}
                        >
                            <Database className="w-5 h-5" />
                            {isRtl ? 'بیک اپ اور بحالی' : 'Backup & Restore'}
                        </button>
                    </div>
                </div>

                {/* Main Content */}
                <div className="lg:col-span-2">
                    {activeTab === 'profile' && (
                        <form onSubmit={handleSubmit} className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'اسٹور کا نام' : 'Store Name'}
                                    </label>
                                    <div className="relative group">
                                        <Store className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className={inputClasses}
                                            placeholder="e.g. Al-Shifa Medical Store"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'فون نمبر' : 'Phone Number'}
                                    </label>
                                    <div className="relative group">
                                        <Phone className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                        <input
                                            type="tel"
                                            value={formData.phone}
                                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                            className={inputClasses}
                                            placeholder="e.g. 03001234567"
                                        />
                                    </div>
                                </div>

                                <div className="md:col-span-2 space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'پتہ' : 'Store Address'}
                                    </label>
                                    <div className="relative group">
                                        <MapPin className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                        <input
                                            type="text"
                                            value={formData.address}
                                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                            className={inputClasses}
                                            placeholder="e.g. Shop #12, Phase 4, Lahore"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'ایکسپائری الرٹ (دن)' : 'Expiry Alert (Days)'}
                                    </label>
                                    <div className="relative group">
                                        <Bell className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                        <input
                                            type="number"
                                            value={formData.alertDays}
                                            onChange={(e) => setFormData({ ...formData, alertDays: e.target.value })}
                                            className={inputClasses}
                                            min="1"
                                            max="365"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'پہلے سے منتخب زبان' : 'Preferred Language'}
                                    </label>
                                    <div className="relative group">
                                        <Languages className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                        <select
                                            value={formData.language}
                                            onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                                            className={`${inputClasses} appearance-none cursor-pointer`}
                                        >
                                            <option value="en">English</option>
                                            <option value="ur">اردو (Urdu)</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'رپورٹ کا دورانیہ' : 'Default Report Range'}
                                    </label>
                                    <div className="relative group">
                                        <Calendar className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                        <select
                                            value={formData.defaultReportRange}
                                            onChange={(e) => setFormData({ ...formData, defaultReportRange: e.target.value })}
                                            className={`${inputClasses} appearance-none cursor-pointer`}
                                        >
                                            <option value="1">{isRtl ? 'روزانہ' : 'Daily'}</option>
                                            <option value="7">{isRtl ? '7 دن' : '7 Days'}</option>
                                            <option value="15">{isRtl ? '15 دن' : '15 Days'}</option>
                                            <option value="30">{isRtl ? '30 دن' : '30 Days'}</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-6 border-t border-slate-100 flex justify-end">
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    type="submit"
                                    disabled={updateMutation.isPending}
                                    className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-slate-900/10 flex items-center gap-3 hover:bg-slate-800 transition-all disabled:opacity-70"
                                >
                                    {updateMutation.isPending ? (
                                        <div className="w-5 h-5 border-4 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <Save className="w-5 h-5" />
                                    )}
                                    {isRtl ? 'ترتیبات محفوظ کریں' : 'Save Settings'}
                                </motion.button>
                            </div>
                        </form>
                    )}

                    {activeTab === 'notifications' && (
                        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                            <div className="text-center py-20">
                                <Bell className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                                <h3 className="text-xl font-black text-slate-800 mb-2">
                                    {isRtl ? 'اطلاعات کی ترتیبات' : 'Notification Settings'}
                                </h3>
                                <p className="text-slate-500 font-bold">
                                    {isRtl ? 'جلد آ رہا ہے' : 'Coming Soon'}
                                </p>
                            </div>
                        </div>
                    )}

                    {activeTab === 'security' && (
                        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 space-y-8">
                            <div>
                                <h3 className="text-xl font-black text-slate-800 flex items-center gap-2 mb-2">
                                    <Shield className="w-6 h-6 text-shifa-blue" />
                                    {isRtl ? 'سیکورٹی اور پاس ورڈ' : 'Security & Password'}
                                </h3>
                                <p className="text-slate-500 text-sm font-bold">
                                    {isRtl ? 'اپنے اکاؤنٹ کو محفوظ رکھنے کے لیے اپنا پاس ورڈ تبدیل کریں' : 'Update your password to keep your account secure'}
                                </p>
                            </div>

                            <form onSubmit={handlePasswordSubmit} className="space-y-6">
                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'موجودہ پاس ورڈ' : 'Current Password'}
                                    </label>
                                    <div className="relative group">
                                        <Key className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                        <input
                                            type="password"
                                            value={securityData.currentPassword}
                                            onChange={(e) => setSecurityData({ ...securityData, currentPassword: e.target.value })}
                                            className={inputClasses}
                                            placeholder="••••••••"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-3">
                                        <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                            {isRtl ? 'نیا پاس ورڈ' : 'New Password'}
                                        </label>
                                        <div className="relative group">
                                            <Lock className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                            <input
                                                type="password"
                                                value={securityData.newPassword}
                                                onChange={(e) => setSecurityData({ ...securityData, newPassword: e.target.value })}
                                                className={inputClasses}
                                                placeholder="Min. 6 chars"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                            {isRtl ? 'تصدیق کریں' : 'Confirm Password'}
                                        </label>
                                        <div className="relative group">
                                            <Lock className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                            <input
                                                type="password"
                                                value={securityData.confirmPassword}
                                                onChange={(e) => setSecurityData({ ...securityData, confirmPassword: e.target.value })}
                                                className={inputClasses}
                                                placeholder="Match new password"
                                                required
                                            />
                                        </div>
                                    </div>
                                </div>

                                {passwordError && (
                                    <p className="text-red-500 text-xs font-bold px-1 animate-shake">{passwordError}</p>
                                )}

                                <div className="pt-6 border-t border-slate-100 flex justify-end">
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        type="submit"
                                        disabled={passwordMutation.isPending}
                                        className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-slate-900/10 flex items-center gap-3 hover:bg-slate-800 transition-all disabled:opacity-70"
                                    >
                                        {passwordMutation.isPending ? (
                                            <div className="w-5 h-5 border-4 border-white border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                            <Shield className="w-5 h-5" />
                                        )}
                                        {isRtl ? 'پاس ورڈ اپ ڈیٹ کریں' : 'Update Password'}
                                    </motion.button>
                                </div>
                            </form>
                        </div>
                    )}

                    {activeTab === 'backups' && (
                        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                            <BackupRestore isRtl={isRtl} />
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
};

export default Settings;
