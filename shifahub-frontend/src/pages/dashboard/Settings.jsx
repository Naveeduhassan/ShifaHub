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
    Database,
    Image as ImageIcon,
    Plus,
    Trash2,
    QrCode,
    MessageSquare,
    Check
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';

import api from '../../utils/axios';
import BackupRestore from '../../components/settings/BackupRestore';

const Settings = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState('profile');

    // Role handling
    const token = localStorage.getItem('token');
    const payload = token ? JSON.parse(atob(token.split('.')[1])) : {};
    const userRole = payload.role;
    const isOwner = userRole === 'owner';

    const [formData, setFormData] = useState({
        name: '',

        address: '',
        phone: '',
        alertDays: 30,
        language: 'en',
        defaultReportRange: '1',
        logoUrl: '',
        receiptSettings: {
            footerMessage: '',
            showFooterMessage: true,
            showLogo: true,
            showQrCode: true,
            enableCameraScanner: true,
            enableHandheldScanner: true
        }
    });


    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState('');
    const [isUploading, setIsUploading] = useState(false);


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
                defaultReportRange: store.defaultReportRange || '1',
                logoUrl: store.logoUrl || '',
                receiptSettings: store.receiptSettings || {
                    footerMessage: 'Medicines once sold cannot be returned without invoice.',
                    showFooterMessage: true,
                    showLogo: true,
                    showQrCode: true,
                    enableCameraScanner: true,
                    enableHandheldScanner: true
                }
            });
            if (store.logoUrl) setLogoPreview(store.logoUrl);

        }
    }, [store]);

    const handleLogoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                toast.error(isRtl ? 'فائل کا سائز 2MB سے کم ہونا چاہیے' : 'File size must be less than 2MB');
                return;
            }
            setLogoFile(file);
            setLogoPreview(URL.createObjectURL(file));
        }
    };

    const uploadLogo = async () => {
        if (!logoFile) return;
        setIsUploading(true);
        try {
            const uploadFormData = new FormData();
            uploadFormData.append('logo', logoFile);
            const res = await api.post('/store/upload-logo', uploadFormData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setFormData(prev => ({ ...prev, logoUrl: res.data.logoUrl }));
            toast.success(isRtl ? 'لوگو اپ لوڈ ہو گیا' : 'Logo uploaded successfully');
            return res.data.logoUrl;
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Logo upload failed');
        } finally {
            setIsUploading(false);
        }
    };


    const updateMutation = useMutation({
        mutationFn: (data) => api.put('/store/settings', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['my-store']);
            toast.success(isRtl ? 'ترتیبات محفوظ ہو گئی ہیں' : 'Settings updated successfully!');
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Update failed');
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


                        {/* Branding - Only for Owner */}
                        {isOwner && (
                            <button
                                onClick={() => setActiveTab('branding')}
                                className={`w-full flex items-center gap-3 p-4 rounded-2xl font-bold transition-all ${activeTab === 'branding'
                                    ? 'bg-shifa-blue text-white font-black'
                                    : 'text-slate-500 hover:bg-slate-50'
                                    }`}
                            >
                                <ImageIcon className="w-5 h-5" />
                                {isRtl ? 'برانڈنگ اور رسید' : 'Branding & Receipt'}
                            </button>
                        )}
                        {isOwner && (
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
                        )}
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
                                    disabled={updateMutation.isPending || !isOwner}
                                    className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-slate-900/10 flex items-center gap-3 hover:bg-slate-800 transition-all disabled:opacity-70"
                                >
                                    {!isOwner && <Lock className="w-4 h-4" />}
                                    {updateMutation.isPending ? (
                                        <div className="w-5 h-5 border-4 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <Save className="w-5 h-5" />
                                    )}
                                    {isRtl ? 'ترتیبات محفوظ کریں' : 'Save Settings'}
                                </motion.button>
                                {!isOwner && (
                                    <p className="text-[10px] text-red-500 font-bold mt-2 text-right uppercase tracking-widest">
                                        {isRtl ? 'صرف اسٹور کا مالک تبدیل کر سکتا ہے' : 'Only store owner can edit profile'}
                                    </p>
                                )}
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

                    {activeTab === 'branding' && (
                        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 space-y-10">
                            {/* Logo Upload Section */}
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-xl font-black text-slate-800 flex items-center gap-2 mb-2">
                                        <ImageIcon className="w-6 h-6 text-shifa-blue" />
                                        {isRtl ? 'اسٹور لوگو' : 'Store Logo'}
                                    </h3>
                                    <p className="text-slate-500 text-sm font-bold">
                                        {isRtl ? 'اپنے اسٹور کا لوگو اپ لوڈ کریں جو رسید پر ظاہر ہوگا' : 'Upload your store logo to appear on invoices'}
                                    </p>
                                </div>

                                <div className="flex flex-col md:flex-row items-center gap-8 bg-slate-50 p-6 rounded-3xl border border-dashed border-slate-200">
                                    <div className="w-32 h-32 rounded-2xl bg-white border border-slate-100 shadow-sm overflow-hidden flex items-center justify-center relative group">
                                        {logoPreview ? (
                                            <img
                                                src={logoPreview.startsWith('blob') ? logoPreview : `${api.defaults.baseURL.replace('/api', '')}${logoPreview}`}
                                                alt="Logo Preview"
                                                loading="eager"
                                                className="w-full h-full object-contain p-2"
                                            />
                                        ) : (

                                            <ImageIcon className="w-10 h-10 text-slate-300" />
                                        )}
                                    </div>
                                    <div className="flex-1 space-y-4 text-center md:text-left">
                                        <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                                            <label className="bg-shifa-blue text-white px-6 py-3 rounded-xl font-bold text-sm cursor-pointer hover:bg-shifa-blue-dark transition-all flex items-center gap-2">
                                                <Plus className="w-4 h-4" />
                                                {isRtl ? 'لوگو منتخب کریں' : 'Choose Logo'}
                                                <input type="file" className="hidden" onChange={handleLogoChange} accept="image/*" />
                                            </label>
                                            {logoFile && (
                                                <button
                                                    onClick={uploadLogo}
                                                    disabled={isUploading}
                                                    className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-slate-800 transition-all flex items-center gap-2 disabled:opacity-50"
                                                >
                                                    {isUploading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
                                                    {isRtl ? 'اپ لوڈ کریں' : 'Upload Now'}
                                                </button>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-400 font-medium">Max size: 2MB. Format: PNG, JPG, SVG</p>
                                    </div>
                                </div>
                            </div>

                            <div className="h-px bg-slate-100" />

                            {/* Receipt Settings Section */}
                            <div className="space-y-8">
                                <div>
                                    <h3 className="text-xl font-black text-slate-800 flex items-center gap-2 mb-2">
                                        <QrCode className="w-6 h-6 text-shifa-blue" />
                                        {isRtl ? 'رسید کی ترتیبات' : 'Receipt Customization'}
                                    </h3>
                                    <p className="text-slate-500 text-sm font-bold">
                                        {isRtl ? 'رسید پر ظاہر ہونے والی معلومات کو اپنی مرضی کے مطابق بنائیں' : 'Control what information is displayed on your thermal receipts'}
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                                <ImageIcon className="w-5 h-5 text-shifa-blue" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-slate-800">{isRtl ? 'لوگو دکھائیں' : 'Show Logo'}</p>
                                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{isRtl ? 'رسید کے اوپر' : 'On Top of Receipt'}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setFormData(prev => ({ ...prev, receiptSettings: { ...prev.receiptSettings, showLogo: !prev.receiptSettings.showLogo } }))}
                                            className={`w-12 h-6 rounded-full transition-all relative ${formData.receiptSettings.showLogo ? 'bg-emerald-500' : 'bg-slate-300'}`}
                                        >
                                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${formData.receiptSettings.showLogo ? (isRtl ? 'left-1' : 'right-1') : (isRtl ? 'right-1' : 'left-1')}`} />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                                <QrCode className="w-5 h-5 text-shifa-blue" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-slate-800">{isRtl ? 'کیو آر کوڈ' : 'Invoice QR Code'}</p>
                                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{isRtl ? 'رسید کی تصدیق کے لیے' : 'For Verification'}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setFormData(prev => ({ ...prev, receiptSettings: { ...prev.receiptSettings, showQrCode: !prev.receiptSettings.showQrCode } }))}
                                            className={`w-12 h-6 rounded-full transition-all relative ${formData.receiptSettings.showQrCode ? 'bg-emerald-500' : 'bg-slate-300'}`}
                                        >
                                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${formData.receiptSettings.showQrCode ? (isRtl ? 'left-1' : 'right-1') : (isRtl ? 'right-1' : 'left-1')}`} />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                                <Phone className="w-5 h-5 text-shifa-blue" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-slate-800">{isRtl ? 'موبائل کیمرہ اسکینر' : 'Mobile Cam Scanner'}</p>
                                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{isRtl ? 'کیمرہ استعمال کریں' : 'Enable Camera Scan'}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setFormData(prev => ({ ...prev, receiptSettings: { ...prev.receiptSettings, enableCameraScanner: !prev.receiptSettings.enableCameraScanner } }))}
                                            className={`w-12 h-6 rounded-full transition-all relative ${formData.receiptSettings.enableCameraScanner ? 'bg-emerald-500' : 'bg-slate-300'}`}
                                        >
                                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${formData.receiptSettings.enableCameraScanner ? (isRtl ? 'left-1' : 'right-1') : (isRtl ? 'right-1' : 'left-1')}`} />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                                <Shield className="w-5 h-5 text-shifa-blue" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-slate-800">{isRtl ? 'ہینڈ ہیلڈ اسکینر' : 'Handheld Scanner'}</p>
                                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{isRtl ? 'بیرونی ڈیوائس' : 'Hardware Optimization'}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setFormData(prev => ({ ...prev, receiptSettings: { ...prev.receiptSettings, enableHandheldScanner: !prev.receiptSettings.enableHandheldScanner } }))}
                                            className={`w-12 h-6 rounded-full transition-all relative ${formData.receiptSettings.enableHandheldScanner ? 'bg-emerald-500' : 'bg-slate-300'}`}
                                        >
                                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${formData.receiptSettings.enableHandheldScanner ? (isRtl ? 'left-1' : 'right-1') : (isRtl ? 'right-1' : 'left-1')}`} />
                                        </button>
                                    </div>
                                </div>


                                <div className="space-y-4">
                                    <div className="flex items-center justify-between px-1">
                                        <label className="text-sm font-black text-slate-700 uppercase tracking-widest flex items-center gap-2">
                                            <MessageSquare className="w-4 h-4 text-slate-400" />
                                            {isRtl ? 'رسید کا آخری پیغام' : 'Receipt Footer Message'}
                                        </label>
                                        <button
                                            onClick={() => setFormData(prev => ({ ...prev, receiptSettings: { ...prev.receiptSettings, showFooterMessage: !prev.receiptSettings.showFooterMessage } }))}
                                            className="text-xs font-bold text-shifa-blue hover:underline"
                                        >
                                            {formData.receiptSettings.showFooterMessage ? (isRtl ? 'چھپائیں' : 'Disable') : (isRtl ? 'دکھائیں' : 'Enable')}
                                        </button>
                                    </div>
                                    <div className="relative group">
                                        <textarea
                                            value={formData.receiptSettings.footerMessage}
                                            onChange={(e) => setFormData({ ...formData, receiptSettings: { ...formData.receiptSettings, footerMessage: e.target.value } })}
                                            className={`${inputClasses} h-32 resize-none pt-4 pr-6 pl-12`}
                                            placeholder={isRtl ? 'شکریہ یا واپسی کی پالیسی لکھیے...' : 'Write custom thank you message or return policy...'}
                                        />
                                        <MessageSquare className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-6 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                    </div>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest px-1">
                                        {isRtl ? 'یہ پیغام آپ کی تمام تھرمل رسیدوں کے نیچے نظر آئے گا' : 'This message will appear at the bottom of all thermal receipts'}
                                    </p>
                                </div>
                            </div>

                            <div className="pt-6 border-t border-slate-100 flex justify-end">
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={handleSubmit}
                                    disabled={updateMutation.isPending}
                                    className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-slate-900/10 flex items-center gap-3 hover:bg-slate-800 transition-all disabled:opacity-70"
                                >
                                    {updateMutation.isPending ? (
                                        <div className="w-5 h-5 border-4 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <Save className="w-5 h-5" />
                                    )}
                                    {isRtl ? 'برانڈنگ محفوظ کریں' : 'Save Branding'}
                                </motion.button>
                            </div>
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
