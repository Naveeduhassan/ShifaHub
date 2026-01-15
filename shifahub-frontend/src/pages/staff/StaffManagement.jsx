// src/pages/staff/StaffManagement.jsx
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Users,
    Plus,
    Search,
    Edit2,
    Trash2,
    Shield,
    CheckCircle2,
    XCircle,
    AlertTriangle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const StaffManagement = () => {
    const { t, i18n } = useTranslation();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingStaff, setEditingStaff] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        employeeId: '',
        permissions: ['view_dashboard', 'manage_sales']
    });
    const [errors, setErrors] = useState({});
    const isRtl = i18n.language === 'ur';

    const { data: staff, isLoading, error } = useQuery({
        queryKey: ['staff'],
        queryFn: async () => {
            const res = await api.get('/staff');
            return res.data.staff || [];
        },
        retry: 1
    });

    // Handle API errors
    const handleApiError = (error) => {
        if (error.response?.data?.msg) {
            setErrors({ general: error.response.data.msg });
        } else if (error.response?.data?.errors) {
            const newErrors = {};
            error.response.data.errors.forEach(err => {
                newErrors[err.path] = err.msg;
            });
            setErrors(newErrors);
        } else {
            setErrors({ general: t('errors.somethingWentWrong') });
        }
    };

    const addMutation = useMutation({
        mutationFn: (newStaff) => {
            // Don't send empty password
            const payload = { ...newStaff };
            if (!payload.password) delete payload.password;
            return api.post('/staff', payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['staff'] });
            setIsModalOpen(false);
            resetForm();
        },
        onError: handleApiError
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }) => {
            // Don't send empty password
            const payload = { ...data };
            if (!payload.password) delete payload.password;
            return api.put(`/staff/${id}`, payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['staff'] });
            setIsModalOpen(false);
            resetForm();
        },
        onError: handleApiError
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/staff/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['staff'] });
        },
        onError: handleApiError
    });

    const resetForm = () => {
        setFormData({
            name: '',
            email: '',
            password: '',
            employeeId: '',
            permissions: ['view_dashboard', 'manage_sales']
        });
        setEditingStaff(null);
        setErrors({});
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.name.trim()) newErrors.name = t('errors.requiredField');
        if (!formData.email.trim()) {
            newErrors.email = t('errors.requiredField');
        } else if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
            newErrors.email = t('errors.invalidEmail');
        }
        if (editingStaff && formData.password && formData.password.length < 6) {
            newErrors.password = t('errors.passwordMinLength');
        }
        if (!editingStaff && !formData.password) {
            newErrors.password = t('errors.requiredField');
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (validateForm()) {
            if (editingStaff) {
                updateMutation.mutate({ id: editingStaff._id, data: formData });
            } else {
                addMutation.mutate(formData);
            }
        }
    };

    const handleEdit = (staffMember) => {
        setEditingStaff(staffMember);
        setFormData({
            name: staffMember.name,
            email: staffMember.email,
            password: '', // Leave empty for no change
            employeeId: staffMember.employeeId || '',
            permissions: staffMember.permissions || ['view_dashboard', 'manage_sales']
        });
        setIsModalOpen(true);
    };

    const handleDelete = (staffMember) => {
        if (window.confirm(
            isRtl
                ? `کیا آپ واقعی "${staffMember.name}" کو ہٹانا چاہتے ہیں؟`
                : `Are you sure you want to remove "${staffMember.name}"?`
        )) {
            deleteMutation.mutate(staffMember._id);
        }
    };

    const togglePermission = (permission) => {
        setFormData(prev => ({
            ...prev,
            permissions: prev.permissions.includes(permission)
                ? prev.permissions.filter(p => p !== permission)
                : [...prev.permissions, permission]
        }));
    };

    const permissionGroups = [
        {
            title: isRtl ? 'بنیادی رسائی' : 'Core Access',
            items: [
                { key: 'view_dashboard', label: isRtl ? 'ڈیش بورڈ دیکھیں' : 'View Dashboard' },
                { key: 'view_inventory', label: isRtl ? 'انوینٹری دیکھیں' : 'View Inventory' },
                { key: 'view_reports', label: isRtl ? 'رپورٹس دیکھیں' : 'View Reports' },
                { key: 'export_data', label: isRtl ? 'ڈیٹا ایکسپورٹ کریں' : 'Export Data' }
            ]
        },
        {
            title: isRtl ? 'روزمرہ کام' : 'Daily Operations',
            items: [
                { key: 'manage_medicines', label: isRtl ? 'ادویات کا انتظام' : 'Manage Medicines' },
                { key: 'manage_sales', label: isRtl ? 'فروخت کا انتظام' : 'Manage Sales' },
                { key: 'manage_returns', label: isRtl ? 'واپسی کا انتظام' : 'Manage Returns' },
                { key: 'manage_customers', label: isRtl ? 'کسٹمرز کا انتظام' : 'Manage Customers' },
                { key: 'manage_suppliers', label: isRtl ? 'سپلائرز کا انتظام' : 'Manage Suppliers' }
            ]
        },
        {
            title: isRtl ? 'مالیات' : 'Financials',
            items: [
                { key: 'view_financial_reports', label: isRtl ? 'مالی رپورٹس دیکھیں' : 'Financial Reports' },
                { key: 'manage_expenses', label: isRtl ? 'اخراجات کا انتظام' : 'Manage Expenses' }
            ]
        },
        {
            title: isRtl ? 'سیکورٹی (اعلی رسک)' : 'Security (High Risk)',
            items: [
                { key: 'void_sales', label: isRtl ? 'سیل منسوخ کریں' : 'Void Sales' },
                { key: 'delete_records', label: isRtl ? 'ریکارڈز حذف کریں' : 'Delete Records' },
                { key: 'manage_staff', label: isRtl ? 'اسٹاف کا انتظام' : 'Manage Staff' },
                { key: 'manage_settings', label: isRtl ? 'سیٹنگز تبدیل کریں' : 'Manage Settings' }
            ]
        }
    ];


    if (error) {
        return (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white p-8 rounded-3xl border border-red-100 flex items-center gap-3"
            >
                <AlertTriangle className="text-red-500 w-6 h-6" />
                <p className="text-red-600 font-bold">
                    {t('errors.loadFailed')} {error.message}
                </p>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-8 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Users className="text-shifa-blue w-10 h-10" />
                        {isRtl ? 'اسٹاف کا انتظام' : 'Staff Management'}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1 ml-1 flex items-center gap-2">
                        {isRtl ? 'کیشیئر اور اسٹاف اکاؤنٹس کا انتظام کریں' : 'Manage cashier and staff accounts'}
                        <span className="w-1.5 h-1.5 rounded-full bg-shifa-green" />
                        <span className="text-shifa-green font-bold">{staff?.length || 0} {isRtl ? 'ممبرز' : 'Members'}</span>
                    </p>
                </div>

                <motion.button
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                        resetForm();
                        setIsModalOpen(true);
                    }}
                    className="bg-slate-900 text-white font-bold px-6 py-3.5 rounded-2xl shadow-xl shadow-slate-900/10 flex items-center gap-2"
                >
                    <Plus className="w-5 h-5" />
                    {isRtl ? 'نیا اسٹاف شامل کریں' : 'Add Staff Member'}
                </motion.button>
            </div>

            <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
                <div className="relative group">
                    <Search className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                    <input
                        type="text"
                        placeholder={isRtl ? 'نام یا ای میل سے تلاش کریں...' : 'Search by name or email...'}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={`w-full ${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-3.5 bg-slate-50 border border-transparent rounded-2xl text-slate-800 focus:outline-none focus:bg-white focus:border-shifa-blue/20 transition-all font-medium`}
                    />
                </div>
            </div>

            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="bg-white p-8 rounded-[2.5rem] animate-pulse h-64 border border-slate-100" />
                    ))}
                </div>
            ) : staff?.filter(s =>
                s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                s.email.toLowerCase().includes(searchTerm.toLowerCase())
            ).map((staffMember) => (
                <motion.div
                    key={staffMember._id}
                    whileHover={{ y: -5 }}
                    className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/30 relative overflow-hidden group"
                >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-shifa-blue/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

                    <div className="flex items-center gap-4 mb-6 relative z-10">
                        <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 group-hover:bg-shifa-blue group-hover:border-shifa-blue transition-all">
                            <Users className="text-slate-400 w-8 h-8 group-hover:text-white transition-colors" />
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-slate-900 leading-none">{staffMember.name}</h3>
                            <div className="flex gap-2 mt-2">
                                <p className="text-xs text-shifa-blue font-bold uppercase tracking-widest">{isRtl ? 'اسٹاف ممبر' : 'Staff Member'}</p>
                                {staffMember.employeeId && (
                                    <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 font-mono">
                                        ID: {staffMember.employeeId}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3 relative z-10 mb-6">
                        <p className="text-sm text-slate-600 font-bold">{staffMember.email}</p>
                        <div className="flex items-center gap-2">
                            <Shield className="w-4 h-4 text-slate-300" />
                            <span className="text-xs text-slate-500 font-bold">
                                {staffMember.permissions?.length || 0} {isRtl ? 'اجازتیں' : 'Permissions'}
                            </span>
                        </div>
                        {staffMember.isActive ? (
                            <div className="flex items-center gap-2 text-shifa-green">
                                <CheckCircle2 className="w-4 h-4" />
                                <span className="text-xs font-black uppercase">{isRtl ? 'فعال' : 'Active'}</span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 text-red-500">
                                <XCircle className="w-4 h-4" />
                                <span className="text-xs font-black uppercase">{isRtl ? 'غیر فعال' : 'Inactive'}</span>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-2 relative z-10">
                        <button
                            onClick={() => handleEdit(staffMember)}
                            className="flex-1 p-2.5 rounded-xl hover:bg-slate-100 text-slate-600 transition-colors flex items-center justify-center gap-2"
                        >
                            <Edit2 className="w-4 h-4" />
                            <span className="text-xs font-bold">{isRtl ? 'ترمیم' : 'Edit'}</span>
                        </button>
                        <button
                            onClick={() => handleDelete(staffMember)}
                            className="flex-1 p-2.5 rounded-xl hover:bg-red-50 text-red-500 transition-colors flex items-center justify-center gap-2"
                        >
                            <Trash2 className="w-4 h-4" />
                            <span className="text-xs font-bold">{isRtl ? 'حذف' : 'Remove'}</span>
                        </button>
                    </div>
                </motion.div>
            ))}

            {/* Add/Edit Staff Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden"
                            dir={isRtl ? 'rtl' : 'ltr'}
                        >
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                                <h2 className="text-2xl font-black text-slate-800 tracking-tight">
                                    {editingStaff
                                        ? (isRtl ? 'اسٹاف میں ترمیم' : 'Edit Staff Member')
                                        : (isRtl ? 'نیا اسٹاف شامل کریں' : 'Add Staff Member')
                                    }
                                </h2>
                                <button onClick={() => { setIsModalOpen(false); resetForm(); }} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                                    <Plus className="w-6 h-6 rotate-45 text-slate-400" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto max-h-[70vh]">
                                {errors.general && (
                                    <div className="bg-red-50 p-3 rounded-2xl text-red-600 text-sm font-bold">
                                        {errors.general}
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <Input
                                        label={isRtl ? 'نام' : 'Name'}
                                        id="name"
                                        name="name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        required={true}
                                        error={errors.name}
                                    />
                                    <Input
                                        label={isRtl ? 'ملازم شناخت' : 'Employee ID (Optional)'}
                                        id="employeeId"
                                        name="employeeId"
                                        value={formData.employeeId}
                                        onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                                        placeholder="e.g. EMP-001"
                                    />
                                    <Input
                                        label={isRtl ? 'ای میل' : 'Email'}
                                        id="email"
                                        name="email"
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        required={true}
                                        error={errors.email}
                                    />
                                    <div className="md:col-span-2 space-y-2">
                                        <label className={`text-sm font-bold text-slate-700 block ${isRtl ? 'mr-1' : 'ml-1'}`}>
                                            {isRtl ? 'پاس ورڈ' : 'Password'} {editingStaff && `(${isRtl ? 'خالی چھوڑیں اگر تبدیل نہیں کرنا' : 'leave empty to keep current'})`}
                                        </label>
                                        <input
                                            type="password"
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            className={`w-full px-5 py-3.5 bg-slate-50 border ${errors.password ? 'border-red-500' : 'border-slate-100'
                                                } rounded-2xl focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium`}
                                        />
                                        {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
                                        {!editingStaff && (
                                            <p className="text-xs text-slate-500 mt-1">
                                                {isRtl ? 'کم از کم 6 حروف' : 'Minimum 6 characters'}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <label className={`text-sm font-bold text-slate-700 block ${isRtl ? 'mr-1' : 'ml-1'}`}>
                                        {isRtl ? 'اجازتیں' : 'Staff Permissions'}
                                    </label>
                                    <div className="space-y-8">
                                        {permissionGroups.map(group => (
                                            <div key={group.title} className="space-y-4">
                                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-4">
                                                    {group.title}
                                                </h4>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                    {group.items.map(perm => (
                                                        <label
                                                            key={perm.key}
                                                            className={`flex items-center gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all ${formData.permissions.includes(perm.key)
                                                                ? 'border-shifa-blue bg-shifa-blue/5'
                                                                : 'border-slate-50 hover:border-slate-100 bg-slate-50/30'
                                                                }`}
                                                        >
                                                            <div className={`w-5 h-5 rounded flex items-center justify-center border-2 transition-all ${formData.permissions.includes(perm.key) ? 'bg-shifa-blue border-shifa-blue' : 'border-slate-200'}`}>
                                                                {formData.permissions.includes(perm.key) && <CheckCircle2 className="w-3 h-3 text-white" />}
                                                            </div>
                                                            <input
                                                                type="checkbox"
                                                                checked={formData.permissions.includes(perm.key)}
                                                                onChange={() => togglePermission(perm.key)}
                                                                className="hidden"
                                                            />
                                                            <span className="text-sm font-bold text-slate-700">{perm.label}</span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>


                                <div className="flex gap-4 pt-4">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => { setIsModalOpen(false); resetForm(); }}
                                    >
                                        {t('cancel')}
                                    </Button>
                                    <Button
                                        type="submit"
                                        loading={addMutation.isPending || updateMutation.isPending}
                                    >
                                        {isRtl ? 'محفوظ کریں' : 'Save'}
                                    </Button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default StaffManagement;