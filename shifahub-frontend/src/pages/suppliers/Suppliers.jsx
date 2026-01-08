// src/pages/suppliers/Suppliers.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Truck,
    Plus,
    Search,
    Phone,
    MapPin,
    ChevronRight,
    Edit2,
    Trash2,
    Package,
    CheckCircle2,
    AlertCircle,
    X,
    Building2,
    History,
    Briefcase,
    ExternalLink,
    Mail,
    FileBarChart
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const Suppliers = () => {
    const { t, i18n } = useTranslation();
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [detailTab, setDetailTab] = useState('overview'); // overview, medicines, history
    const [selectedSupplier, setSelectedSupplier] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        company: '',
        companyCode: '',
        areaCode: '',
        country: 'Pakistan',
        phone: '',
        email: '',
        address: '',
        notes: ''
    });
    const [errors, setErrors] = useState({});
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [isAddStockModalOpen, setIsAddStockModalOpen] = useState(false);
    const [stockData, setStockData] = useState({ medicines: [] });
    const [paymentData, setPaymentData] = useState({ amount: '', paymentMethod: 'cash', reference: '', notes: '' });
    const isRtl = i18n.language === 'ur';
    const queryClient = useQueryClient();

    const handleApiError = (error) => {
        if (error.response?.status === 400 && error.response?.data?.msg) {
            setErrors({ general: error.response.data.msg });
        } else if (error.response?.data?.errors) {
            const newErrors = {};
            error.response.data.errors.forEach(err => {
                newErrors[err.path] = err.msg;
            });
            setErrors(newErrors);
        } else {
            setErrors({ general: 'Something went wrong' });
        }
    };

    const { data: suppliers = [], isLoading } = useQuery({
        queryKey: ['suppliers', searchTerm],
        queryFn: async () => {
            const res = await api.get('/supplier', { params: { q: searchTerm, isActive: 'true' } });
            return res.data.suppliers || [];
        }
    });

    const { data: supplierHistory, isLoading: isLoadingHistory } = useQuery({
        queryKey: ['supplier-history', selectedSupplier?._id],
        queryFn: async () => {
            const res = await api.get(`/supplier/${selectedSupplier._id}/history`);
            return res.data;
        },
        enabled: !!selectedSupplier && isDetailModalOpen
    });

    const addMutation = useMutation({
        mutationFn: (newSupplier) => api.post('/supplier', newSupplier),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
            setIsModalOpen(false);
            resetForm();
        },
        onError: handleApiError
    });

    const updateMutation = useMutation({
        mutationFn: (updatedSupplier) => api.put(`/supplier/${selectedSupplier._id}`, updatedSupplier),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
            setIsEditModalOpen(false);
            resetForm();
        },
        onError: handleApiError
    });

    const deleteMutation = useMutation({
        mutationFn: () => api.delete(`/supplier/${selectedSupplier._id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
            setIsDeleteModalOpen(false);
        },
        onError: handleApiError
    });

    const recordPaymentMutation = useMutation({
        mutationFn: (paymentInfo) => api.post(`/supplier/${selectedSupplier._id}/payment`, paymentInfo),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
            queryClient.invalidateQueries({ queryKey: ['supplier-history', selectedSupplier._id] });
            setIsPaymentModalOpen(false);
            setPaymentData({ amount: '', paymentMethod: 'cash', reference: '', notes: '' });
        },
        onError: handleApiError
    });

    const addStockMutation = useMutation({
        mutationFn: (stockInfo) => api.post(`/supplier/${selectedSupplier._id}/add-stock`, stockInfo),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
            queryClient.invalidateQueries({ queryKey: ['supplier-history', selectedSupplier._id] });
            setIsAddStockModalOpen(false);
            setStockData({ medicines: [] });
        },
        onError: handleApiError
    });

    const resetForm = () => {
        setFormData({
            name: '',
            company: '',
            companyCode: '',
            areaCode: '',
            country: 'Pakistan',
            phone: '',
            email: '',
            address: '',
            notes: ''
        });
        setErrors({});
    };

    const openAddStockModal = () => {
        setIsAddStockModalOpen(true);
        setStockData({ medicines: [{ medicineId: '', quantity: '', purchasePrice: '' }] });
    };

    const addMedicineToStock = () => {
        setStockData({
            medicines: [...stockData.medicines, { medicineId: '', quantity: '', purchasePrice: '' }]
        });
    };

    const removeMedicineFromStock = (index) => {
        if (stockData.medicines.length <= 1) return;
        const updatedMedicines = stockData.medicines.filter((_, i) => i !== index);
        setStockData({ medicines: updatedMedicines });
    };

    const updateMedicineStock = (index, field, value) => {
        const updatedMedicines = [...stockData.medicines];
        updatedMedicines[index][field] = value;
        setStockData({ medicines: updatedMedicines });
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.company.trim()) newErrors.company = t('errors.requiredField') || 'Company name is required';
        if (!formData.name.trim()) newErrors.name = t('errors.requiredField') || 'Contact name is required';
        if (!formData.phone.trim()) newErrors.phone = t('errors.requiredField') || 'Phone number is required';
        if (formData.email && !/^\S+@\S+\.\S+$/.test(formData.email)) {
            newErrors.email = t('errors.invalidEmail') || 'Invalid email';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!validateForm()) return;

        const payload = {
            name: formData.name,
            company: formData.company,
            companyCode: formData.companyCode,
            areaCode: formData.areaCode,
            country: formData.country,
            phone: formData.phone,
            email: formData.email || undefined,
            address: formData.address || undefined,
            notes: formData.notes || undefined
        };
        if (isEditModalOpen) {
            updateMutation.mutate(payload);
        } else {
            addMutation.mutate(payload);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    };

    const openEditModal = (e, supplier) => {
        e.stopPropagation();
        setSelectedSupplier(supplier);
        setFormData({
            name: supplier.name || '',
            company: supplier.company || '',
            companyCode: supplier.companyCode || '',
            areaCode: supplier.areaCode || '',
            country: supplier.country || 'Pakistan',
            phone: supplier.phone || '',
            email: supplier.email || '',
            address: supplier.address || '',
            notes: supplier.notes || ''
        });
        setIsEditModalOpen(true);
    };

    const openDetailModal = (supplier) => {
        setSelectedSupplier(supplier);
        setDetailTab('overview');
        setIsDetailModalOpen(true);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-8 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Truck className="text-shifa-blue w-10 h-10" />
                        {isRtl ? 'سپلائر مینجمنٹ' : 'Supplier Network'}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1">
                        {isRtl ? 'اپنے ڈسٹری بیوٹرز اور کمپنیوں کے ساتھ مکمل ریکارڈ رکھیں' : 'Track distributor relations, medicines supplied and purchase history.'}
                    </p>
                </div>

                <div className="flex gap-3">
                    <motion.button
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                            resetForm();
                            setIsModalOpen(true);
                        }}
                        className="bg-slate-900 text-white font-black px-8 py-4 rounded-2xl shadow-xl shadow-slate-900/10 flex items-center gap-2"
                    >
                        <Plus className="w-5 h-5" />
                        {isRtl ? 'رابطہ بڑھائیں' : 'Connect Supplier'}
                    </motion.button>
                </div>
            </div>

            {/* Stats Bar */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-4xl border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                        <Building2 className="w-7 h-7" />
                    </div>
                    <div>
                        <p className="text-slate-500 text-xs font-black uppercase tracking-widest">{isRtl ? 'کل سپلائرز' : 'Active Partners'}</p>
                        <p className="text-2xl font-black text-slate-900">{suppliers.length}</p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-4xl border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className="w-14 h-14 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600">
                        <AlertCircle className="w-7 h-7" />
                    </div>
                    <div>
                        <p className="text-slate-500 text-xs font-black uppercase tracking-widest">{isRtl ? 'باقی رقم' : 'Net Outstanding'}</p>
                        <p className="text-2xl font-black text-slate-900">
                            PKR {suppliers.reduce((acc, s) => acc + (s.outstandingAmount || 0), 0).toLocaleString()}
                        </p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-4xl border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                        <Package className="w-7 h-7" />
                    </div>
                    <div>
                        <p className="text-slate-500 text-xs font-black uppercase tracking-widest">{isRtl ? 'تازہ ترین سپلائی' : 'Stock Flow'}</p>
                        <p className="text-2xl font-black text-slate-900">{isRtl ? 'فعال' : 'Operational'}</p>
                    </div>
                </div>
            </div>

            {/* Search & Filter */}
            <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="relative flex-1 group">
                    <Search className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                    <input
                        type="text"
                        placeholder={isRtl ? 'کمپنی یا نام سے تلاش کریں...' : 'Search by company or representative name...'}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={`w-full ${isRtl ? 'pr-12' : 'pl-12'} py-4 bg-slate-50 border border-transparent rounded-2xl text-slate-800 focus:outline-none focus:bg-white focus:border-shifa-blue/20 transition-all font-medium`}
                    />
                </div>
            </div>

            {/* Suppliers List */}
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/50 border-b border-slate-100">
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{isRtl ? 'کمپنی و سپلائر' : 'Entity & Representative'}</th>
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{isRtl ? 'رابطہ' : 'Direct Link'}</th>
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{isRtl ? 'باقی اداگی' : 'Payable'}</th>
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">{isRtl ? 'ایکشن' : 'Actions'}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} className="animate-pulse h-20 bg-white" />
                                ))
                            ) : (
                                suppliers.map((supplier) => (
                                    <tr
                                        key={supplier._id}
                                        onClick={() => openDetailModal(supplier)}
                                        className="hover:bg-slate-50/50 transition-colors group cursor-pointer"
                                    >
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-slate-100 text-slate-400 group-hover:bg-shifa-blue group-hover:text-white transition-all shadow-sm">
                                                    <Building2 className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <p className="font-black text-slate-900 group-hover:text-shifa-blue transition-colors leading-tight">
                                                        {supplier.company}
                                                        {supplier.companyCode && <span className="ml-2 text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-400 font-bold">{supplier.companyCode}</span>}
                                                    </p>
                                                    <p className="text-xs text-slate-400 font-bold mt-1 flex items-center gap-1">
                                                        <Briefcase className="w-3 h-3" />
                                                        {supplier.name}
                                                        {supplier.areaCode && <span className="ml-2 text-shifa-blue/60">({supplier.areaCode})</span>}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex flex-col">
                                                <p className="text-sm font-black text-slate-700 flex items-center gap-1.5">
                                                    <Phone className="w-3.5 h-3.5 text-slate-300" />
                                                    {supplier.phone}
                                                </p>
                                                <p className="text-xs text-slate-400 font-bold mt-0.5">{supplier.address}</p>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${supplier.outstandingAmount > 0 ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                                                PKR {supplier.outstandingAmount?.toLocaleString() || 0}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                                                <button
                                                    onClick={(e) => openEditModal(e, supplier)}
                                                    className="p-3 bg-white shadow-lg shadow-slate-200/50 text-slate-400 hover:text-shifa-blue rounded-2xl transition-all border border-slate-100"
                                                >
                                                    <Edit2 className="w-5 h-5" />
                                                </button>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedSupplier(supplier);
                                                        setIsDeleteModalOpen(true);
                                                    }}
                                                    className="p-3 bg-white shadow-lg shadow-slate-200/50 text-slate-400 hover:text-rose-600 rounded-2xl transition-all border border-slate-100"
                                                >
                                                    <Trash2 className="w-5 h-5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* === CREATE / EDIT MODAL === */}
            <AnimatePresence>
                {(isModalOpen || isEditModalOpen) && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-[3rem] shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
                            dir={isRtl ? 'rtl' : 'ltr'}
                        >
                            <div className="p-10 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                                        {isEditModalOpen ? (isRtl ? 'سپلائر ترمیم' : 'Edit Relation') : (isRtl ? 'نیا سپلائر' : 'Connect Supplier')}
                                    </h2>
                                    <p className="text-slate-500 font-bold mt-1 uppercase tracking-widest text-[10px]">Registry Portal v.2</p>
                                </div>
                                <button onClick={() => { setIsModalOpen(false); setIsEditModalOpen(false); resetForm(); }} className="p-3 hover:bg-white rounded-2xl transition-all border border-transparent hover:border-slate-200">
                                    <X className="w-6 h-6 text-slate-400" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-10 space-y-6">
                                {errors.general && (
                                    <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl flex items-center gap-3 text-rose-600 font-bold text-sm">
                                        <AlertCircle className="w-5 h-5 shrink-0" />
                                        {errors.general}
                                    </div>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <Input
                                        label={isRtl ? 'کمپنی کا نام' : 'Company / Business Name'}
                                        name="company"
                                        value={formData.company}
                                        onChange={handleInputChange}
                                        required
                                        error={errors.company}
                                        placeholder="e.g. Standard Distributions"
                                    />
                                    <Input
                                        label={isRtl ? 'کمپنی کوڈ' : 'Company Code'}
                                        name="companyCode"
                                        value={formData.companyCode}
                                        onChange={handleInputChange}
                                        placeholder="e.g. GSK-PAK"
                                    />
                                    <Input
                                        label={isRtl ? 'ایریا کوڈ' : 'Area Code'}
                                        name="areaCode"
                                        value={formData.areaCode}
                                        onChange={handleInputChange}
                                        placeholder="e.g. LHR-01"
                                    />
                                    <Input
                                        label={isRtl ? 'ملک' : 'Country'}
                                        name="country"
                                        value={formData.country}
                                        onChange={handleInputChange}
                                    />
                                    <Input
                                        label={isRtl ? 'رابطہ شخص' : 'Representative Name'}
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        required
                                        error={errors.name}
                                        placeholder="e.g. Bilal Khan"
                                    />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <Input
                                        label={isRtl ? 'فون نمبر' : 'Direct Phone'}
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        required
                                        error={errors.phone}
                                    />
                                    <Input
                                        label={isRtl ? 'ای میل' : 'Email Address'}
                                        name="email"
                                        type="email"
                                        value={formData.email}
                                        onChange={handleInputChange}
                                        error={errors.email}
                                    />
                                </div>
                                <Input
                                    label={isRtl ? 'دفتر کا پتہ' : 'Business Address'}
                                    name="address"
                                    value={formData.address}
                                    onChange={handleInputChange}
                                    error={errors.address}
                                />
                                {/* Payment-related fields removed: now auto-calculated from purchases */}
                            </div>

                            <div className="p-10 bg-slate-50 border-t border-slate-100 flex gap-4">
                                <button
                                    type="submit"
                                    form="supplier-form"
                                    disabled={addMutation.isPending || updateMutation.isPending}
                                    className="flex-1 bg-slate-900 text-white font-black py-5 rounded-3xl hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 active:scale-95 disabled:opacity-50"
                                >
                                    {isEditModalOpen ? (isRtl ? 'تبدیلیاں محفوظ کریں' : 'Update Record') : (isRtl ? 'سپلائر شامل کریں' : 'Initialize Partner')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setIsModalOpen(false); setIsEditModalOpen(false); resetForm(); }}
                                    className="flex-1 bg-white text-slate-500 font-black py-5 rounded-3xl hover:bg-slate-50 border border-slate-200 transition-all active:scale-95"
                                >
                                    {isRtl ? 'کینسل' : 'Discard'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Hidden form to use with form attribute */}
            <form id="supplier-form" onSubmit={handleSubmit} className="hidden" />

            {/* === DETAIL MODAL (PROFESSIONAL VIEW) === */}
            <AnimatePresence>
                {isDetailModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xl">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-[#f8fafc] rounded-[3.5rem] shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden border border-white/20"
                            dir={isRtl ? 'rtl' : 'ltr'}
                        >
                            {/* Modal Header */}
                            <div className="bg-white p-10 flex items-center justify-between border-b border-slate-100">
                                <div className="flex items-center gap-6">
                                    <div className="w-20 h-20 bg-slate-900 rounded-4xl flex items-center justify-center text-white shadow-2xl shadow-slate-900/20">
                                        <Building2 className="w-10 h-10" />
                                    </div>
                                    <div>
                                        <h2 className="text-4xl font-black text-slate-900 tracking-tight">{selectedSupplier?.company}</h2>
                                        <div className="flex items-center gap-4 mt-2">
                                            <span className="flex items-center gap-1.5 text-shifa-blue font-black text-xs uppercase tracking-widest">
                                                <Briefcase className="w-3.5 h-3.5" />
                                                {selectedSupplier?.name}
                                            </span>
                                            <span className="w-1 h-1 rounded-full bg-slate-300" />
                                            <span className="flex items-center gap-1.5 text-slate-400 font-bold text-xs uppercase tracking-widest">
                                                <Phone className="w-3.5 h-3.5" />
                                                {selectedSupplier?.phone}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <Link
                                        to={`/dashboard/ledger/supplier?id=${selectedSupplier?._id}`}
                                        className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 border border-slate-800 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10"
                                    >
                                        <FileBarChart className="w-4 h-4 text-shifa-green" />
                                        {isRtl ? 'کھاتہ دیکھیں' : 'View Ledger'}
                                    </Link>
                                    <button onClick={() => setIsDetailModalOpen(false)} className="p-4 hover:bg-slate-50 rounded-3xl transition-all border border-transparent hover:border-slate-100 shadow-sm">
                                        <X className="w-8 h-8 text-slate-400" />
                                    </button>
                                </div>
                            </div>

                            {/* Tabs Navigation */}
                            <div className="px-10 py-4 bg-white/50 border-b border-slate-100 flex gap-6 overflow-x-auto">
                                {[
                                    { id: 'overview', label: isRtl ? 'خلاصہ' : 'Business Insights', icon: Building2 },
                                    { id: 'medicines', label: (isRtl ? 'سپلائی کردہ دوائیں' : 'Supply Catalog'), icon: Package },
                                    { id: 'payments', label: (isRtl ? 'ادائیگی کی تفصیلات' : 'Payment Tracking'), icon: Briefcase },
                                    { id: 'history', label: (isRtl ? 'خریداری کا ریکارڈ' : 'Purchase History'), icon: History }
                                ].map(tab => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setDetailTab(tab.id)}
                                        className={`flex items-center gap-2.5 px-6 py-4 rounded-3xl font-black text-xs uppercase tracking-[0.15em] transition-all whitespace-nowrap ${detailTab === tab.id ? 'bg-slate-900 text-white shadow-xl shadow-slate-900/10' : 'text-slate-400 hover:text-slate-900 hover:bg-white'}`}
                                    >
                                        <tab.icon className="w-4 h-4" />
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            {/* Content */}
                            <div className="flex-1 overflow-y-auto p-10">
                                {detailTab === 'overview' && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-8">
                                            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                                                <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                                                    <Briefcase className="w-5 h-5 text-shifa-blue" />
                                                    Contact & Operations
                                                </h3>
                                                <div className="space-y-6">
                                                    <div className="flex items-center justify-between group">
                                                        <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Representative</span>
                                                        <span className="font-black text-slate-800">{selectedSupplier?.name}</span>
                                                    </div>
                                                    <div className="flex items-center justify-between group">
                                                        <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Direct Phone</span>
                                                        <span className="font-black text-slate-800">{selectedSupplier?.phone}</span>
                                                    </div>
                                                    <div className="flex items-center justify-between group">
                                                        <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Email</span>
                                                        <span className="font-black text-slate-800">{selectedSupplier?.email || 'N/A'}</span>
                                                    </div>
                                                    <div className="flex items-start justify-between group">
                                                        <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Office Address</span>
                                                        <span className="font-black text-slate-800 text-right max-w-50">{selectedSupplier?.address || 'N/A'}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Payment Cycle Card */}
                                            <div className="bg-blue-50 p-8 rounded-[2.5rem] border border-blue-100">
                                                <h4 className="text-xs font-black uppercase tracking-widest text-blue-600/60 mb-4">Payment Cycle</h4>
                                                <div className="space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm text-slate-600 font-bold">Frequency</span>
                                                        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-black uppercase">
                                                            {selectedSupplier?.paymentCycle || 'Monthly'}
                                                        </span>
                                                    </div>
                                                    {selectedSupplier?.paymentCycle === 'custom' && (
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-sm text-slate-600 font-bold">Cycle Days</span>
                                                            <span className="font-black text-slate-800">{selectedSupplier?.customCycleDays || 30} days</span>
                                                        </div>
                                                    )}
                                                    {supplierHistory?.aggregates?.nextPaymentDue && (
                                                        <>
                                                            <div className="flex items-center justify-between">
                                                                <span className="text-sm text-slate-600 font-bold">Next Due</span>
                                                                <span className="font-black text-slate-800">
                                                                    {new Date(supplierHistory.aggregates.nextPaymentDue).toLocaleDateString()}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center justify-between">
                                                                <span className="text-sm text-slate-600 font-bold">Days Until Due</span>
                                                                <span className={`font-black ${supplierHistory.aggregates.daysUntilDue < 0 ? 'text-rose-600' : supplierHistory.aggregates.daysUntilDue <= 7 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                                                    {supplierHistory.aggregates.daysUntilDue} days
                                                                </span>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Supply Statistics Card */}
                                            <div className="bg-emerald-50 p-8 rounded-[2.5rem] border border-emerald-100">
                                                <h4 className="text-xs font-black uppercase tracking-widest text-emerald-600/60 mb-4">Supply Statistics</h4>
                                                <div className="space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm text-slate-600 font-bold">Total Products</span>
                                                        <span className="font-black text-emerald-900 text-xl">{supplierHistory?.aggregates?.totalProductsSupplied || 0}</span>
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm text-slate-600 font-bold">Total Stock</span>
                                                        <span className="font-black text-emerald-900 text-xl">{supplierHistory?.aggregates?.totalQuantitySupplied?.toLocaleString() || 0} units</span>
                                                    </div>
                                                    {supplierHistory?.aggregates?.lastSupplyDate && (
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-sm text-slate-600 font-bold">Last Supply</span>
                                                            <span className="font-black text-slate-800">
                                                                {new Date(supplierHistory.aggregates.lastSupplyDate).toLocaleDateString()}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-8">
                                            {/* Credit Limit Card */}
                                            {selectedSupplier?.creditLimit > 0 && (
                                                <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                                                    <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                                                        <Briefcase className="w-5 h-5 text-purple-500" />
                                                        Credit Management
                                                    </h3>
                                                    <div className="space-y-4">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Credit Limit</span>
                                                            <span className="font-black text-slate-800">PKR {selectedSupplier.creditLimit?.toLocaleString()}</span>
                                                        </div>
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Credit Used</span>
                                                            <span className="font-black text-rose-600">PKR {supplierHistory?.aggregates?.creditUsed?.toLocaleString() || 0}</span>
                                                        </div>
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Available</span>
                                                            <span className="font-black text-emerald-600">PKR {supplierHistory?.aggregates?.creditAvailable?.toLocaleString() || 0}</span>
                                                        </div>
                                                        {/* Progress bar */}
                                                        <div className="mt-4">
                                                            <div className="w-full bg-slate-100 rounded-full h-3">
                                                                <div
                                                                    className="bg-linear-to-r from-emerald-500 to-rose-500 h-3 rounded-full transition-all"
                                                                    style={{ width: `${Math.min(100, ((supplierHistory?.aggregates?.creditUsed || 0) / (selectedSupplier.creditLimit || 1)) * 100)}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden group">
                                                <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 group-hover:bg-rose-500/10 transition-colors" />
                                                <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                                                    <AlertCircle className="w-5 h-5 text-rose-500" />
                                                    Financial Standing
                                                </h3>
                                                <div className="text-center py-6">
                                                    <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mb-1">Current Payable Due</p>
                                                    <h2 className="text-5xl font-black text-slate-900">PKR {(supplierHistory?.aggregates?.remaining ?? selectedSupplier?.outstandingAmount ?? 0).toLocaleString()}</h2>
                                                    <p className="text-rose-500 font-black text-[10px] uppercase tracking-widest mt-4">Immediate Settlement Advised</p>
                                                    {supplierHistory?.aggregates && (
                                                        <div className="mt-4 text-sm text-slate-600 space-y-1">
                                                            <div className="flex justify-between">
                                                                <span className="text-xs text-slate-500">Total Payable</span>
                                                                <span className="font-black">PKR {supplierHistory.aggregates.totalPayable?.toLocaleString() || 0}</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span className="text-xs text-slate-500">Paid</span>
                                                                <span className="font-black">PKR {supplierHistory.aggregates.paidAmount?.toLocaleString() || 0}</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span className="text-xs text-slate-500">Remaining</span>
                                                                <span className="font-black">PKR {supplierHistory.aggregates.remaining?.toLocaleString() || 0}</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span className="text-xs text-slate-500">Status</span>
                                                                <span className={`font-black ${supplierHistory.aggregates.paymentStatus === 'paid' ? 'text-emerald-600' : supplierHistory.aggregates.paymentStatus === 'partial' ? 'text-amber-600' : 'text-rose-600'}`}>{(supplierHistory.aggregates.paymentStatus || 'unpaid').toUpperCase()}</span>
                                                            </div>
                                                        </div>
                                                    )}
                                                    {supplierHistory?.aggregates?.nearExpiryCount > 0 && (
                                                        <div className="mt-4 text-xs text-amber-700 font-bold">
                                                            {supplierHistory.aggregates.nearExpiryCount} items expiring within 90 days
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="bg-slate-900 p-8 rounded-[2.5rem] relative overflow-hidden group shadow-2xl shadow-slate-900/20">
                                                <Package className="absolute right-2.5 bottom-2.5 w-32 h-32 text-white/5 group-hover:text-white/10 transition-all rotate-[-10deg]" />
                                                <h4 className="text-white font-black text-lg mb-1 group-hover:translate-x-1 transition-transform">Quick Procurement</h4>
                                                <p className="text-slate-400 text-sm font-medium mb-6">Start a new purchase order with this supplier.</p>
                                                <button
                                                    onClick={openAddStockModal}
                                                    className="bg-white text-slate-900 font-black px-6 py-3 rounded-2xl flex items-center gap-2 hover:bg-shifa-blue hover:text-white transition-all"
                                                >
                                                    <Plus className="w-4 h-4" />
                                                    Add Stock
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {detailTab === 'medicines' && (
                                    <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
                                        <table className="w-full text-left">
                                            <thead>
                                                <tr className="bg-slate-50/50">
                                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-widest">Inventory Item</th>
                                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-widest text-center">Batch ID</th>
                                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-widest text-center">Current Stock</th>
                                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-widest text-right">Maturity Date</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-50">
                                                {isLoadingHistory ? (
                                                    <tr><td colSpan="4" className="p-20 text-center animate-pulse text-slate-300 font-bold">Scanning Catalog...</td></tr>
                                                ) : supplierHistory?.medicines?.length === 0 ? (
                                                    <tr>
                                                        <td colSpan="4" className="p-20 text-center">
                                                            <div className="flex flex-col items-center gap-4">
                                                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                                                                    <Package className="w-8 h-8" />
                                                                </div>
                                                                <p className="text-slate-400 font-bold">{isRtl ? 'اس سپلائر کی کوئی دوائیں موجود نہیں ہیں۔ خریداری کے بعد یہاں ادویات کا پورٹ فولیو بن جائے گا۔' : 'No medicines provided by this supplier yet. The portfolio populates automatically after products are listed.'}</p>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    supplierHistory?.medicines?.map(med => (
                                                        <tr key={med._id} className="hover:bg-slate-50/50 transition-colors">
                                                            <td className="px-8 py-6">
                                                                <p className="font-black text-slate-900">{med.name}</p>
                                                            </td>
                                                            <td className="px-8 py-6 text-center text-xs font-black text-slate-500 uppercase tracking-tighter bg-slate-50/50">
                                                                {med.batchNumber}
                                                            </td>
                                                            <td className="px-8 py-6 text-center">
                                                                <span className={`px-3 py-1 rounded-full text-[10px] font-black ${med.stock < 10 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                                                    {med.stock} Units
                                                                </span>
                                                            </td>
                                                            <td className="px-8 py-6 text-right font-bold text-slate-400 text-xs">
                                                                {new Date(med.expiry).toLocaleDateString()}
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                {detailTab === 'payments' && (
                                    <div className="space-y-8">
                                        {/* Payment Summary Cards */}
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                            <div className="bg-white p-6 rounded-4xl border border-slate-100 shadow-sm">
                                                <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mb-2">Total Payable</p>
                                                <h3 className="text-3xl font-black text-slate-900">PKR {supplierHistory?.aggregates?.totalPayable?.toLocaleString() || 0}</h3>
                                            </div>
                                            <div className="bg-emerald-50 p-6 rounded-4xl border border-emerald-100">
                                                <p className="text-emerald-600/60 font-bold text-xs uppercase tracking-widest mb-2">Total Paid</p>
                                                <h3 className="text-3xl font-black text-emerald-900">PKR {supplierHistory?.aggregates?.paidAmount?.toLocaleString() || 0}</h3>
                                            </div>
                                            <div className="bg-rose-50 p-6 rounded-4xl border border-rose-100">
                                                <p className="text-rose-600/60 font-bold text-xs uppercase tracking-widest mb-2">Remaining</p>
                                                <h3 className="text-3xl font-black text-rose-900">PKR {supplierHistory?.aggregates?.remaining?.toLocaleString() || 0}</h3>
                                            </div>
                                        </div>

                                        {/* Payment History Table */}
                                        <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
                                            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                                                <h3 className="text-2xl font-black text-slate-900">Payment History</h3>
                                                <button
                                                    onClick={() => setIsPaymentModalOpen(true)}
                                                    className="bg-shifa-blue text-white font-black px-6 py-3 rounded-2xl flex items-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
                                                >
                                                    <Plus className="w-4 h-4" />
                                                    Record Payment
                                                </button>
                                            </div>
                                            <table className="w-full text-left">
                                                <thead>
                                                    <tr className="bg-slate-50/50">
                                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-widest">Date</th>
                                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-widest text-center">Amount</th>
                                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-widest text-center">Method</th>
                                                        <th className="px-8 py-5 text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-widest text-right">Reference</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-50">
                                                    {isLoadingHistory ? (
                                                        <tr><td colSpan="4" className="p-20 text-center animate-pulse text-slate-300 font-bold">Loading Payments...</td></tr>
                                                    ) : supplierHistory?.paymentHistory?.length === 0 ? (
                                                        <tr>
                                                            <td colSpan="4" className="p-20 text-center">
                                                                <div className="flex flex-col items-center gap-4">
                                                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                                                                        <Briefcase className="w-8 h-8" />
                                                                    </div>
                                                                    <p className="text-slate-400 font-bold">No payments recorded yet. Payments are automatically tracked from purchases.</p>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ) : (
                                                        supplierHistory?.paymentHistory?.slice().reverse().map((payment, index) => (
                                                            <tr key={payment._id || index} className="hover:bg-slate-50/50 transition-colors">
                                                                <td className="px-8 py-6 font-bold text-slate-700">
                                                                    {new Date(payment.paymentDate).toLocaleDateString()}
                                                                    <span className="text-xs text-slate-400 ml-2">{new Date(payment.paymentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                                </td>
                                                                <td className="px-8 py-6 text-center font-black text-emerald-600 text-lg">
                                                                    PKR {payment.amount?.toLocaleString()}
                                                                </td>
                                                                <td className="px-8 py-6 text-center">
                                                                    <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-black uppercase">
                                                                        {payment.paymentMethod?.replace('_', ' ') || 'Cash'}
                                                                    </span>
                                                                </td>
                                                                <td className="px-8 py-6 text-right text-sm text-slate-500 font-medium">
                                                                    {payment.reference || payment.notes || 'N/A'}
                                                                </td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}

                                {detailTab === 'history' && (
                                    <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
                                        <table className="w-full text-left">
                                            <thead>
                                                <tr className="bg-slate-50/50">
                                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-widest">Transaction Ref</th>
                                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-widest text-center">Items</th>
                                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-widest text-center">Total Volume</th>
                                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-widest text-right">Entry Date</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-50">
                                                {isLoadingHistory ? (
                                                    <tr><td colSpan="4" className="p-20 text-center animate-pulse text-slate-300 font-bold">Retrieving Archive...</td></tr>
                                                ) : supplierHistory?.purchases?.length === 0 ? (
                                                    <tr>
                                                        <td colSpan="4" className="p-20 text-center">
                                                            <div className="flex flex-col items-center gap-4">
                                                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                                                                    <History className="w-8 h-8" />
                                                                </div>
                                                                <p className="text-slate-400 font-bold">{isRtl ? 'کوئی ٹرانزیکشن نہیں ملا۔ اس سپلائر سے خریداری ریکارڈ کریں تاکہ ہسٹری یہاں نظر آ سکے۔' : 'No transactions recorded yet. Purchase history is generated here once you log a supplier deal.'}</p>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    supplierHistory?.purchases?.map(p => (
                                                        <tr key={p._id} className="hover:bg-slate-50/50 transition-colors">
                                                            <td className="px-8 py-6 font-black text-slate-900 group">
                                                                <div className="flex items-center gap-2">
                                                                    {p.invoiceNumber || p._id.substring(0, 8).toUpperCase()}
                                                                    <ExternalLink className="w-3 h-3 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                                </div>
                                                            </td>
                                                            <td className="px-8 py-6 text-center text-xs font-bold text-slate-500">
                                                                {p.items?.length || 0} Products
                                                            </td>
                                                            <td className="px-8 py-6 text-center font-black text-slate-800">
                                                                PKR {p.totalAmount?.toLocaleString()}
                                                            </td>
                                                            <td className="px-8 py-6 text-right text-xs font-medium text-slate-400">
                                                                {new Date(p.purchaseDate).toLocaleDateString()}
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence >

            {/* === DELETE CONFIRMATION MODAL === */}
            < AnimatePresence >
                {isDeleteModalOpen && (
                    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md p-10 text-center"
                        >
                            <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center text-rose-600 mx-auto mb-6">
                                <Trash2 className="w-10 h-10" />
                            </div>
                            <h3 className="text-2xl font-black text-slate-900 mb-2">{isRtl ? 'رابطہ ختم کریں؟' : 'Sever Connection?'}</h3>
                            <p className="text-slate-500 font-medium mb-8">
                                {isRtl ? `کیا آپ واقعی ${selectedSupplier?.company} کو غیر فعال کرنا چاہتے ہیں؟` : `Are you sure you want to deactivate ${selectedSupplier?.company}? This will archive their transaction history.`}
                            </p>
                            <div className="flex gap-4">
                                <button
                                    onClick={() => deleteMutation.mutate()}
                                    disabled={deleteMutation.isPending}
                                    className="flex-1 bg-rose-600 text-white font-black py-4 rounded-2xl hover:bg-rose-700 transition-all disabled:opacity-50"
                                >
                                    {isRtl ? 'جی ہاں، ختم کریں' : 'Confirm Deletion'}
                                </button>
                                <button
                                    onClick={() => setIsDeleteModalOpen(false)}
                                    className="flex-1 bg-slate-100 text-slate-600 font-black py-4 rounded-2xl hover:bg-slate-200 transition-all"
                                >
                                    {isRtl ? 'کینسل' : 'Keep Direct Link'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence >

            {/* Add Stock Modal */}
            <AnimatePresence>
                {isAddStockModalOpen && selectedSupplier && (
                    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-[3rem] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
                            dir={isRtl ? 'rtl' : 'ltr'}
                        >
                            <div className="p-10 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                                        Add Stock from {selectedSupplier.company}
                                    </h2>
                                    <p className="text-slate-500 font-bold mt-1 uppercase tracking-widest text-[10px]">Stock Management</p>
                                </div>
                                <button onClick={() => setIsAddStockModalOpen(false)} className="p-3 hover:bg-white rounded-2xl transition-all border border-transparent hover:border-slate-200">
                                    <X className="w-6 h-6 text-slate-400" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-10 space-y-6">
                                <div className="space-y-4">
                                    {stockData.medicines.map((med, index) => (
                                        <div key={index} className="grid grid-cols-12 gap-4 p-4 bg-slate-50 rounded-2xl">
                                            <div className="col-span-5">
                                                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Medicine</label>
                                                <select
                                                    value={med.medicineId}
                                                    onChange={(e) => updateMedicineStock(index, 'medicineId', e.target.value)}
                                                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-shifa-blue/20 focus:border-shifa-blue"
                                                >
                                                    <option value="">Select Medicine</option>
                                                    {/* We would fetch medicines here */}
                                                </select>
                                            </div>
                                            <div className="col-span-3">
                                                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Quantity</label>
                                                <input
                                                    type="number"
                                                    value={med.quantity}
                                                    onChange={(e) => updateMedicineStock(index, 'quantity', e.target.value)}
                                                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-shifa-blue/20 focus:border-shifa-blue"
                                                    placeholder="Quantity"
                                                />
                                            </div>
                                            <div className="col-span-3">
                                                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Price</label>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    value={med.purchasePrice}
                                                    onChange={(e) => updateMedicineStock(index, 'purchasePrice', e.target.value)}
                                                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-shifa-blue/20 focus:border-shifa-blue"
                                                    placeholder="Price per unit"
                                                />
                                            </div>
                                            <div className="col-span-1 flex items-end">
                                                {stockData.medicines.length > 1 && (
                                                    <button
                                                        onClick={() => removeMedicineFromStock(index)}
                                                        className="w-full p-3 bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition-colors"
                                                    >
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <button
                                    type="button"
                                    onClick={addMedicineToStock}
                                    className="w-full py-4 bg-slate-100 text-slate-600 font-black rounded-2xl hover:bg-slate-200 transition-all flex items-center justify-center gap-2"
                                >
                                    <Plus className="w-5 h-5" />
                                    Add Another Medicine
                                </button>
                            </div>

                            <div className="p-10 bg-slate-50 border-t border-slate-100 flex gap-4">
                                <button
                                    onClick={() => addStockMutation.mutate({ supplierId: selectedSupplier._id, medicines: stockData.medicines })}
                                    disabled={addStockMutation.isPending}
                                    className="flex-1 bg-shifa-blue text-white font-black py-5 rounded-3xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/10 active:scale-95 disabled:opacity-50"
                                >
                                    {addStockMutation.isPending ? 'Adding Stock...' : 'Add Stock to Inventory'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsAddStockModalOpen(false)}
                                    className="flex-1 bg-white text-slate-500 font-black py-5 rounded-3xl hover:bg-slate-50 border border-slate-200 transition-all active:scale-95"
                                >
                                    Cancel
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </motion.div >
    );
};

export default Suppliers;
