// src/pages/dashboard/Settings.jsx
import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    Settings as SettingsIcon,
    LayoutDashboard,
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
    Check,
    Users,
    CreditCard,
    TrendingUp,
    AlertTriangle,
    FileText,
    Cpu,
    Palette,
    Globe,
    Zap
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

    const TabButton = ({ id, icon, label }) => (
        <button
            onClick={() => setActiveTab(id)}
            className={`w-full flex items-center gap-3 p-4 rounded-2xl font-black transition-all ${activeTab === id
                ? 'bg-shifa-blue text-white shadow-lg shadow-shifa-blue/20'
                : 'text-slate-500 hover:bg-slate-50'
                }`}
        >
            {React.cloneElement(icon, { className: "w-5 h-5" })}
            <span className="truncate">{label}</span>
        </button>
    );

    const ToggleSwitch = ({ checked, onChange, label, sublabel, icon: Icon }) => (
        <div className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="flex items-center gap-3">
                {Icon && (
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                        <Icon className="w-5 h-5 text-shifa-blue" />
                    </div>
                )}
                <div>
                    <p className="text-sm font-black text-slate-800">{label}</p>
                    {sublabel && <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{sublabel}</p>}
                </div>
            </div>
            <button
                type="button"
                onClick={onChange}
                className={`w-12 h-6 rounded-full transition-all relative ${checked ? 'bg-emerald-500' : 'bg-slate-300'}`}
            >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${checked ? (isRtl ? 'left-1' : 'right-1') : (isRtl ? 'right-1' : 'left-1')}`} />
            </button>
        </div>
    );

    // Role handling
    const token = localStorage.getItem('token');
    const payload = token ? JSON.parse(atob(token.split('.')[1])) : {};
    const userRole = payload.role;
    const isOwner = userRole === 'owner';

    const [formData, setFormData] = useState({
        name: '',
        address: '',
        phone: '',
        whatsapp: '',
        ntn: '',
        currency: 'PKR',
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
            enableHandheldScanner: true,
            paperSize: 'thermal',
            headerMessage: ''
        },
        inventorySettings: {
            lowStockThreshold: 10,
            expiryAlertDays: 30,
            autoOutOfStock: true,
            batchTracking: true
        },
        financialSettings: {
            profitCalculationMethod: 'Average',
            creditSaleLimit: 0,
            taxPercentage: 0,
            expenseCategories: ['Rent', 'Electricity', 'Salaries', 'Others']
        },
        notificationSettings: {
            expiryAlerts: true,
            lowStockAlerts: true,
            emailAlerts: false,
            whatsappAlerts: false,
            dailySummary: true
        },
        advancedSettings: {
            scannerMode: 'standard',
            aiMode: 'disabled'
        },
        layout: 'sidebar',
        brandingColors: {
            primary: '#0ea5e9',
            secondary: '#0f172a'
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
                whatsapp: store.whatsapp || '',
                ntn: store.ntn || '',
                currency: store.currency || 'PKR',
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
                    enableHandheldScanner: true,
                    paperSize: 'thermal',
                    headerMessage: ''
                },
                inventorySettings: store.inventorySettings || {
                    lowStockThreshold: 10,
                    expiryAlertDays: 30,
                    autoOutOfStock: true,
                    batchTracking: true
                },
                financialSettings: store.financialSettings || {
                    profitCalculationMethod: 'Average',
                    creditSaleLimit: 0,
                    taxPercentage: 0,
                    expenseCategories: ['Rent', 'Electricity', 'Salaries', 'Others']
                },
                notificationSettings: store.notificationSettings || {
                    expiryAlerts: true,
                    lowStockAlerts: true,
                    emailAlerts: false,
                    whatsappAlerts: false,
                    dailySummary: true
                },
                advancedSettings: store.advancedSettings || {
                    scannerMode: 'standard',
                    aiMode: 'disabled'
                },
                layout: store.layout || 'sidebar',
                brandingColors: store.brandingColors || {
                    primary: '#0ea5e9',
                    secondary: '#0f172a'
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
            toast.success(isRtl ? 'پاس ورڈ تبدیل ہو گیا ہے' : 'Password updated successfully!');
            setSecurityData({ currentPassword: '', newPassword: '', confirmPassword: '' });
            setPasswordError('');
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Update failed');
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
                        <TabButton id="profile" icon={<Store />} label={isRtl ? 'اسٹور پروفائل' : 'Store Profile'} />
                        <TabButton id="security" icon={<Shield />} label={isRtl ? 'سیکورٹی' : 'Security'} />
                        {isOwner && (
                            <>
                                <TabButton id="staff" icon={<Users />} label={isRtl ? 'عملہ' : 'Staff'} />
                                <TabButton id="branding" icon={<Palette />} label={isRtl ? 'برانڈنگ اور تھیم' : 'Branding & Theme'} />
                                <TabButton id="inventory" icon={<Database />} label={isRtl ? 'انوینٹری' : 'Inventory'} />
                                <TabButton id="finance" icon={<TrendingUp />} label={isRtl ? 'مالیات' : 'Finance'} />
                                <TabButton id="notifications" icon={<Bell />} label={isRtl ? 'اطلاعات' : 'Notifications'} />
                                <TabButton id="subscription" icon={<CreditCard />} label={isRtl ? 'سبسکرپشن' : 'Subscription'} />
                                {store?.optionalExtras?.hasManagedBackups && (
                                    <TabButton id="backups" icon={<Database />} label={isRtl ? 'بیک اپ' : 'Backup'} />
                                )}
                                <TabButton id="legal" icon={<FileText />} label={isRtl ? 'پالیسیاں' : 'Policies'} />
                                <TabButton id="advanced" icon={<Zap />} label={isRtl ? 'ایڈوانسڈ' : 'Advanced'} />
                            </>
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

                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'واٹس ایپ' : 'WhatsApp'}
                                    </label>
                                    <div className="relative group">
                                        <MessageSquare className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                        <input
                                            type="tel"
                                            value={formData.whatsapp}
                                            onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                                            className={inputClasses}
                                            placeholder="e.g. 03001234567"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'این ٹی این (اختیاری)' : 'NTN (Optional)'}
                                    </label>
                                    <div className="relative group">
                                        <Shield className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                        <input
                                            type="text"
                                            value={formData.ntn}
                                            onChange={(e) => setFormData({ ...formData, ntn: e.target.value })}
                                            className={inputClasses}
                                            placeholder="e.g. 1234567-8"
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

                            {/* Layout Selection */}
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-xl font-black text-slate-800 flex items-center gap-2 mb-2">
                                        <LayoutDashboard className="w-6 h-6 text-shifa-blue" />
                                        {isRtl ? 'لی آؤٹ کا انداز' : 'Layout Preference'}
                                    </h3>
                                    <p className="text-slate-500 text-sm font-bold">
                                        {isRtl ? 'اپنے ڈیش بورڈ کے لیے نیویگیشن کا انداز منتخب کریں' : 'Choose how you want to navigate your dashboard'}
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div
                                        onClick={() => setFormData({ ...formData, layout: 'sidebar' })}
                                        className={`cursor-pointer p-6 rounded-3xl border-2 transition-all group ${formData.layout === 'sidebar' ? 'border-shifa-blue bg-blue-50/50 ring-4 ring-shifa-blue/10' : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'}`}
                                    >
                                        <div className="flex gap-3 mb-4 opacity-50 group-hover:opacity-100 transition-opacity">
                                            <div className={`w-1/4 h-24 rounded-lg border-2 ${formData.layout === 'sidebar' ? 'bg-blue-200 border-blue-300' : 'bg-slate-200 border-slate-300'}`}></div>
                                            <div className="w-3/4 space-y-2">
                                                <div className="h-4 w-full bg-slate-100 rounded"></div>
                                                <div className="h-16 w-full bg-slate-100 rounded"></div>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <p className={`font-black ${formData.layout === 'sidebar' ? 'text-shifa-blue' : 'text-slate-600'}`}>Sidebar Navigation</p>
                                            {formData.layout === 'sidebar' && <Check className="w-5 h-5 text-shifa-blue" />}
                                        </div>
                                    </div>

                                    <div
                                        onClick={() => setFormData({ ...formData, layout: 'navbar' })}
                                        className={`cursor-pointer p-6 rounded-3xl border-2 transition-all group ${formData.layout === 'navbar' ? 'border-shifa-blue bg-blue-50/50 ring-4 ring-shifa-blue/10' : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'}`}
                                    >
                                        <div className="space-y-3 mb-4 opacity-50 group-hover:opacity-100 transition-opacity">
                                            <div className={`h-6 w-full rounded-lg border-2 ${formData.layout === 'navbar' ? 'bg-blue-200 border-blue-300' : 'bg-slate-200 border-slate-300'}`}></div>
                                            <div className="flex gap-3">
                                                <div className="h-16 w-full bg-slate-100 rounded"></div>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <p className={`font-black ${formData.layout === 'navbar' ? 'text-shifa-blue' : 'text-slate-600'}`}>Top Navbar</p>
                                            {formData.layout === 'navbar' && <Check className="w-5 h-5 text-shifa-blue" />}
                                        </div>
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

                                {store?.optionalExtras?.hasScannerSupport && (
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
                                                type="button"
                                                onClick={() => setFormData(prev => ({ ...prev, receiptSettings: { ...prev.receiptSettings, enableHandheldScanner: !prev.receiptSettings.enableHandheldScanner } }))}
                                                className={`w-12 h-6 rounded-full transition-all relative ${formData.receiptSettings.enableHandheldScanner ? 'bg-emerald-500' : 'bg-slate-300'}`}
                                            >
                                                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${formData.receiptSettings.enableHandheldScanner ? (isRtl ? 'left-1' : 'right-1') : (isRtl ? 'right-1' : 'left-1')}`} />
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <div className="h-px bg-slate-100" />

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-3">
                                        <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                            {isRtl ? 'بنیادی رنگ' : 'Primary Color'}
                                        </label>
                                        <div className="flex items-center gap-4">
                                            <input
                                                type="color"
                                                value={formData.brandingColors.primary}
                                                onChange={(e) => setFormData({ ...formData, brandingColors: { ...formData.brandingColors, primary: e.target.value } })}
                                                className="w-12 h-12 rounded-xl border-0 p-0 cursor-pointer"
                                            />
                                            <input
                                                type="text"
                                                value={formData.brandingColors.primary}
                                                onChange={(e) => setFormData({ ...formData, brandingColors: { ...formData.brandingColors, primary: e.target.value } })}
                                                className={inputClasses}
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                            {isRtl ? 'ثانوی رنگ' : 'Secondary Color'}
                                        </label>
                                        <div className="flex items-center gap-4">
                                            <input
                                                type="color"
                                                value={formData.brandingColors.secondary}
                                                onChange={(e) => setFormData({ ...formData, brandingColors: { ...formData.brandingColors, secondary: e.target.value } })}
                                                className="w-12 h-12 rounded-xl border-0 p-0 cursor-pointer"
                                            />
                                            <input
                                                type="text"
                                                value={formData.brandingColors.secondary}
                                                onChange={(e) => setFormData({ ...formData, brandingColors: { ...formData.brandingColors, secondary: e.target.value } })}
                                                className={inputClasses}
                                            />
                                        </div>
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

                    {activeTab === 'staff' && (
                        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 space-y-8">
                            <div className="text-center py-10">
                                <Users className="w-16 h-16 text-shifa-blue mx-auto mb-4" />
                                <h3 className="text-2xl font-black text-slate-800 mb-2">
                                    {isRtl ? 'عملہ کی انتظامیہ' : 'Staff Management'}
                                </h3>
                                <p className="text-slate-500 font-bold mb-8">
                                    {isRtl ? 'اپنے عملے کے ارکان، ان کے کردار اور اجازتوں کو یہاں سے مینیج کریں' : 'Manage your staff members, their roles, and permissions from the dedicated module.'}
                                </p>
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => window.location.href = '/dashboard/staff'}
                                    className="bg-shifa-blue text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-shifa-blue/20 inline-flex items-center gap-3"
                                >
                                    <Users className="w-5 h-5" />
                                    {isRtl ? 'عملہ مینیج کریں' : 'Go to Staff Management'}
                                </motion.button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'inventory' && (
                        <form onSubmit={handleSubmit} className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 space-y-8">
                            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                                <Database className="w-6 h-6 text-shifa-blue" />
                                {isRtl ? 'انوینٹری کی ترتیبات' : 'Inventory Settings'}
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'کم اسٹاک کی حد' : 'Low Stock Threshold'}
                                    </label>
                                    <input
                                        type="number"
                                        value={formData.inventorySettings.lowStockThreshold}
                                        onChange={(e) => setFormData({ ...formData, inventorySettings: { ...formData.inventorySettings, lowStockThreshold: e.target.value } })}
                                        className={inputClasses}
                                    />
                                </div>
                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'ایکسپائری وارننگ (دن)' : 'Expiry Warning Days'}
                                    </label>
                                    <input
                                        type="number"
                                        value={formData.inventorySettings.expiryAlertDays}
                                        onChange={(e) => setFormData({ ...formData, inventorySettings: { ...formData.inventorySettings, expiryAlertDays: e.target.value } })}
                                        className={inputClasses}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <ToggleSwitch
                                    label={isRtl ? 'خودکار آؤٹ آف اسٹاک' : 'Auto Out-of-Stock'}
                                    sublabel={isRtl ? 'اسٹاک ختم ہونے پر چھپائیں' : 'Disable on zero stock'}
                                    checked={formData.inventorySettings.autoOutOfStock}
                                    onChange={() => setFormData({ ...formData, inventorySettings: { ...formData.inventorySettings, autoOutOfStock: !formData.inventorySettings.autoOutOfStock } })}
                                    icon={AlertTriangle}
                                />
                                <ToggleSwitch
                                    label={isRtl ? 'بیچ ٹریکنگ' : 'Batch Tracking'}
                                    sublabel={isRtl ? 'ایکسپائری کے لیے ضروری' : 'Required for Expiry'}
                                    checked={formData.inventorySettings.batchTracking}
                                    onChange={() => setFormData({ ...formData, inventorySettings: { ...formData.inventorySettings, batchTracking: !formData.inventorySettings.batchTracking } })}
                                    icon={Check}
                                />
                            </div>
                            <div className="pt-6 border-t border-slate-100 flex justify-end">
                                <button type="submit" className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-slate-900/10 flex items-center gap-3">
                                    <Save className="w-5 h-5" /> {isRtl ? 'محفوظ کریں' : 'Save Inventory Settings'}
                                </button>
                            </div>
                        </form>
                    )}

                    {activeTab === 'finance' && (
                        <form onSubmit={handleSubmit} className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 space-y-8">
                            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                                <TrendingUp className="w-6 h-6 text-shifa-blue" />
                                {isRtl ? 'مالیاتی ترتیبات' : 'Financial Settings'}
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'منافع کا حساب' : 'Profit Calculation Method'}
                                    </label>
                                    <select
                                        value={formData.financialSettings.profitCalculationMethod}
                                        onChange={(e) => setFormData({ ...formData, financialSettings: { ...formData.financialSettings, profitCalculationMethod: e.target.value } })}
                                        className={inputClasses}
                                    >
                                        <option value="Average">Average Cost</option>
                                        <option value="FIFO">FIFO (First-In, First-Out)</option>
                                    </select>
                                </div>
                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'ادھار کی حد' : 'Credit Sale Limit'}
                                    </label>
                                    <input
                                        type="number"
                                        value={formData.financialSettings.creditSaleLimit}
                                        onChange={(e) => setFormData({ ...formData, financialSettings: { ...formData.financialSettings, creditSaleLimit: e.target.value } })}
                                        className={inputClasses}
                                    />
                                </div>
                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'ٹیکس فیصد' : 'Tax Percentage (%)'}
                                    </label>
                                    <input
                                        type="number"
                                        value={formData.financialSettings.taxPercentage}
                                        onChange={(e) => setFormData({ ...formData, financialSettings: { ...formData.financialSettings, taxPercentage: e.target.value } })}
                                        className={inputClasses}
                                    />
                                </div>
                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'کرنسی' : 'Currency'}
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.currency}
                                        readOnly
                                        className={`${inputClasses} bg-slate-100 cursor-not-allowed`}
                                    />
                                </div>
                            </div>
                            <div className="pt-6 border-t border-slate-100 flex justify-end">
                                <button type="submit" className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-slate-900/10 flex items-center gap-3">
                                    <Save className="w-5 h-5" /> {isRtl ? 'محفوظ کریں' : 'Save Financial Settings'}
                                </button>
                            </div>
                        </form>
                    )}

                    {activeTab === 'notifications' && (
                        <form onSubmit={handleSubmit} className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 space-y-8">
                            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                                <Bell className="w-6 h-6 text-shifa-blue" />
                                {isRtl ? 'اطلاعات کی ترتیبات' : 'Notification Settings'}
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <ToggleSwitch
                                    label={isRtl ? 'ایکسپائری الرٹس' : 'Expiry Alerts'}
                                    sublabel={isRtl ? 'میڈیسن ایکسپائر ہونے پر' : 'When medicine expires'}
                                    checked={formData.notificationSettings.expiryAlerts}
                                    onChange={() => setFormData({ ...formData, notificationSettings: { ...formData.notificationSettings, expiryAlerts: !formData.notificationSettings.expiryAlerts } })}
                                    icon={Bell}
                                />
                                <ToggleSwitch
                                    label={isRtl ? 'کم اسٹاک الرٹس' : 'Low Stock Alerts'}
                                    sublabel={isRtl ? 'اسٹاک ختم ہونے پر' : 'When stock is low'}
                                    checked={formData.notificationSettings.lowStockAlerts}
                                    onChange={() => setFormData({ ...formData, notificationSettings: { ...formData.notificationSettings, lowStockAlerts: !formData.notificationSettings.lowStockAlerts } })}
                                    icon={AlertTriangle}
                                />
                                <ToggleSwitch
                                    label={isRtl ? 'ای میل الرٹس' : 'Email Alerts'}
                                    sublabel={isRtl ? 'اہم اطلاعات بذریعہ ای میل' : 'Critical alerts via email'}
                                    checked={formData.notificationSettings.emailAlerts}
                                    onChange={() => setFormData({ ...formData, notificationSettings: { ...formData.notificationSettings, emailAlerts: !formData.notificationSettings.emailAlerts } })}
                                    icon={Globe}
                                />
                                <ToggleSwitch
                                    label={isRtl ? 'روزانہ خلاصہ' : 'Daily Summary'}
                                    sublabel={isRtl ? 'دن بھر کی کارکردگی' : 'Daily performance summary'}
                                    checked={formData.notificationSettings.dailySummary}
                                    onChange={() => setFormData({ ...formData, notificationSettings: { ...formData.notificationSettings, dailySummary: !formData.notificationSettings.dailySummary } })}
                                    icon={Check}
                                />
                            </div>
                            <div className="pt-6 border-t border-slate-100 flex justify-end">
                                <button type="submit" className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-slate-900/10 flex items-center gap-3">
                                    <Save className="w-5 h-5" /> {isRtl ? 'محفوظ کریں' : 'Save Notifications'}
                                </button>
                            </div>
                        </form>
                    )}

                    {activeTab === 'subscription' && (
                        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 space-y-8">
                            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                                <CreditCard className="w-6 h-6 text-shifa-blue" />
                                {isRtl ? 'میرا پلان اور بلنگ' : 'Subscription & Plan'}
                            </h3>

                            <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 space-y-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-black text-slate-500 uppercase tracking-widest">{isRtl ? 'موجودہ پلان' : 'Current Plan'}</p>
                                        <p className="text-3xl font-black text-shifa-blue uppercase">{store?.subscriptionStatus || 'TRIAL'}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-black text-slate-500 uppercase tracking-widest">{isRtl ? 'ایکسپائری ڈیٹ' : 'Expiry Date'}</p>
                                        <p className="text-xl font-black text-slate-800">
                                            {store?.subscriptionExpiryDate ? new Date(store.subscriptionExpiryDate).toLocaleDateString() : 'N/A'}
                                        </p>
                                    </div>
                                </div>
                                <div className="pt-4 border-t border-slate-200">
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={() => window.location.href = '/dashboard/subscription'}
                                        className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-slate-900/10 flex items-center justify-center gap-3"
                                    >
                                        <CreditCard className="w-5 h-5" />
                                        {isRtl ? 'پلان اپ گریڈ کریں' : 'Upgrade Plan'}
                                    </motion.button>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'legal' && (
                        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 space-y-8">
                            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                                <FileText className="w-6 h-6 text-shifa-blue" />
                                {isRtl ? 'قانونی اور پالیسیاں' : 'Legal & Policies'}
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {[
                                    { label: isRtl ? 'شرائط و ضوابط' : 'Terms & Conditions', path: '/legal/terms' },
                                    { label: isRtl ? 'پراویسی پالیسی' : 'Privacy Policy', path: '/legal/privacy' },
                                    { label: isRtl ? 'ریفنڈ پالیسی' : 'Refund Policy', path: '/legal/refund' },
                                    { label: isRtl ? 'سروس لیول ایگریمنٹ' : 'SLA', path: '/legal/sla' }
                                ].map((policy, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => window.open(policy.path, '_blank')}
                                        className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100 font-bold text-slate-700 hover:bg-white hover:border-shifa-blue transition-all"
                                    >
                                        {policy.label}
                                        <Globe className="w-4 h-4 text-slate-400" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeTab === 'advanced' && (
                        <form onSubmit={handleSubmit} className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 space-y-8">
                            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                                <Zap className="w-6 h-6 text-shifa-blue" />
                                {isRtl ? 'ایڈوانسڈ ترتیبات' : 'Advanced Settings'}
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'اسکینر موڈ' : 'Scanner Mode'}
                                    </label>
                                    <div className="relative group">
                                        <Zap className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                        <select
                                            value={formData.advancedSettings.scannerMode}
                                            onChange={(e) => setFormData({ ...formData, advancedSettings: { ...formData.advancedSettings, scannerMode: e.target.value } })}
                                            className={inputClasses}
                                        >
                                            <option value="standard">{isRtl ? 'اسٹینڈرڈ (ڈیفالٹ)' : 'Standard (Default)'}</option>
                                            <option value="pro">{isRtl ? 'پرو (تیز اسکین)' : 'Pro (Lens Fast Scan)'}</option>
                                        </select>
                                    </div>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase px-1">
                                        {formData.advancedSettings.scannerMode === 'pro'
                                            ? (isRtl ? 'پرو موڈ ہینڈ ہیلڈ اسکینرز کے لیے بہترین ہے' : 'Pro mode is optimized for high-speed handheld scanners')
                                            : (isRtl ? 'عام استعمال کے لیے موزوں ہے' : 'Suitable for standard camera or manual entry')}
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                        {isRtl ? 'اے آئی موڈ' : 'AI Insights Mode'}
                                    </label>
                                    <div className="relative group">
                                        <Globe className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                        <select
                                            value={formData.advancedSettings.aiMode}
                                            onChange={(e) => setFormData({ ...formData, advancedSettings: { ...formData.advancedSettings, aiMode: e.target.value } })}
                                            className={inputClasses}
                                        >
                                            <option value="disabled">{isRtl ? 'غیر فعال' : 'Disabled'}</option>
                                            <option value="predictive">{isRtl ? 'پیش گوئی اسٹاک (AI)' : 'Predictive Stock (AI)'}</option>
                                            <option value="financial">{isRtl ? 'مالیاتی پیشن گوئی' : 'Financial Forecaster'}</option>
                                        </select>
                                    </div>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase px-1">
                                        {isRtl ? 'اسٹاک اور سیلز کا تجزیہ کرنے کے لیے ایڈوانسڈ ڈیٹا ماڈلز کا استعمال کریں' : 'Use advanced data models to analyze stock trends and sales'}
                                    </p>
                                </div>
                            </div>
                            <div className="pt-6 border-t border-slate-100 flex justify-end">
                                <button type="submit" className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-slate-900/10 flex items-center gap-3">
                                    <Save className="w-5 h-5" /> {isRtl ? 'محفوظ کریں' : 'Save Advanced Settings'}
                                </button>
                            </div>
                        </form>
                    )}

                    {activeTab === 'backups' && (
                        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                            <BackupRestore isRtl={isRtl} />
                        </div>
                    )}
                </div>
            </div>
        </motion.div >
    );
};

export default Settings;
