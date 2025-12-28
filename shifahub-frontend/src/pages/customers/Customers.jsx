// src/pages/customers/Customers.jsx
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Users,
    Plus,
    Search,
    Phone,
    Banknote,
    Edit2,
    Trash2,
    History,
    ShieldCheck,
    User,
    CheckCircle2,
    X,
    Package,
    MapPin,
    AlertCircle,
    TrendingUp,
    ExternalLink
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const Customers = () => {
    const { t, i18n } = useTranslation();
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [detailTab, setDetailTab] = useState('overview'); // overview, sales, medicines
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        email: '',
        address: '',
        customerType: 'Regular',
        totalPurchases: '0',
        discount: '0',
        paidAmount: '0',
        medicineHistory: []
    });
    const [paymentAmount, setPaymentAmount] = useState('');
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [medSearchTerm, setMedSearchTerm] = useState('');
    const [activeRowIndex, setActiveRowIndex] = useState(null);
    const [errors, setErrors] = useState({});
    const isRtl = i18n.language === 'ur';
    const queryClient = useQueryClient();

    const handleApiError = (error) => {
        if (error.response?.status === 400 && error.response?.data?.msg) {
            setErrors({ general: error.response.data.msg });
        } else if (error.response?.data?.errors) {
            const newErrors = {};
            error.response.data.errors.forEach(err => newErrors[err.path] = err.msg);
            setErrors(newErrors);
        } else {
            setErrors({ general: 'Something went wrong' });
        }
    };

    const { data: customers = [], isLoading } = useQuery({
        queryKey: ['customers', searchTerm],
        queryFn: async () => {
            const res = await api.get('/customer', { params: { q: searchTerm } });
            return res.data.customers || [];
        }
    });

    const { data: medResults = [] } = useQuery({
        queryKey: ['medicines-search', medSearchTerm],
        queryFn: async () => {
            if (!medSearchTerm) return [];
            const res = await api.get('/medicine/search', { params: { q: medSearchTerm } });
            return res.data.medicines;
        },
        enabled: medSearchTerm.length > 1
    });

    const { data: customerHistory, isLoading: isLoadingHistory } = useQuery({
        queryKey: ['customer-history', selectedCustomer?._id],
        queryFn: async () => {
            const res = await api.get(`/customer/${selectedCustomer._id}/history`);
            return res.data;
        },
        enabled: !!selectedCustomer && isDetailModalOpen
    });

    const addMutation = useMutation({
        mutationFn: (newCustomer) => api.post('/customer', newCustomer),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            setIsModalOpen(false);
            resetForm();
        },
        onError: handleApiError
    });

    const updateMutation = useMutation({
        mutationFn: (updatedCustomer) => api.put(`/customer/${selectedCustomer._id}`, updatedCustomer),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            queryClient.invalidateQueries({ queryKey: ['customer-history', selectedCustomer._id] });
            setIsEditModalOpen(false);
            // Optionally update the selected customer in state to reflect changes in detail view immediately
            if (selectedCustomer && data.data?.customer) {
                setSelectedCustomer(data.data.customer);
            }
        },
        onError: handleApiError
    });

    const deleteMutation = useMutation({
        mutationFn: () => api.delete(`/customer/${selectedCustomer._id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            setIsDeleteModalOpen(false);
        },
        onError: handleApiError
    });

    const recordPaymentMutation = useMutation({
        mutationFn: (amount) => api.post(`/customer/${selectedCustomer._id}/payment`, { amount }),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            queryClient.invalidateQueries({ queryKey: ['customer-history', selectedCustomer._id] });
            setIsPaymentModalOpen(false);
            setPaymentAmount('');
            if (data.data?.customer) {
                setSelectedCustomer(data.data.customer);
            }
        },
        onError: handleApiError
    });

    const calculateTotal = (history) => {
        const total = history.reduce((acc, row) => acc + (parseFloat(row.quantity) || 0) * (parseFloat(row.price) || 0), 0);
        setFormData(prev => ({ ...prev, totalPurchases: total.toString() }));
    };

    const resetForm = () => {
        setFormData({
            name: '',
            phone: '',
            email: '',
            address: '',
            customerType: 'Regular',
            totalPurchases: '0',
            discount: '0',
            paidAmount: '0',
            medicineHistory: []
        });
        setErrors({});
    };

    const addHistoryRow = () => {
        setFormData(prev => ({
            ...prev,
            medicineHistory: [
                ...prev.medicineHistory,
                { name: '', quantity: 1, price: 0, date: new Date().toISOString().split('T')[0] }
            ]
        }));
    };

    const removeHistoryRow = (index) => {
        setFormData(prev => {
            const newHistory = prev.medicineHistory.filter((_, i) => i !== index);
            const total = newHistory.reduce((acc, row) => acc + (parseFloat(row.quantity) || 0) * (parseFloat(row.price) || 0), 0);
            return { ...prev, medicineHistory: newHistory, totalPurchases: total.toString() };
        });
    };

    const updateHistoryRow = (index, field, value) => {
        setFormData(prev => {
            const newHistory = prev.medicineHistory.map((row, i) =>
                i === index ? { ...row, [field]: value } : row
            );
            // Auto-calculate total if price or quantity changed
            if (field === 'price' || field === 'quantity') {
                const total = newHistory.reduce((acc, row) => acc + (parseFloat(row.quantity) || 0) * (parseFloat(row.price) || 0), 0);
                return { ...prev, medicineHistory: newHistory, totalPurchases: total.toString() };
            }
            return { ...prev, medicineHistory: newHistory };
        });
    };

    const selectMedicine = (index, med) => {
        setFormData(prev => {
            const newHistory = prev.medicineHistory.map((row, i) =>
                i === index ? { ...row, name: med.name, price: med.salePrice } : row
            );
            const total = newHistory.reduce((acc, row) => acc + (parseFloat(row.quantity) || 0) * (parseFloat(row.price) || 0), 0);
            return { ...prev, medicineHistory: newHistory, totalPurchases: total.toString() };
        });
        setMedSearchTerm('');
        setActiveRowIndex(null);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const payload = {
            ...formData,
            totalPurchases: parseFloat(formData.totalPurchases) || 0,
            discount: parseFloat(formData.discount) || 0,
            paidAmount: parseFloat(formData.paidAmount) || 0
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

    const openEditModal = (e, customer) => {
        e.stopPropagation();
        setSelectedCustomer(customer);
        setFormData({
            name: customer.name || '',
            phone: customer.phone || '',
            email: customer.email || '',
            address: customer.address || '',
            customerType: customer.customerType || 'Regular',
            totalPurchases: customer.totalPurchases?.toString() || '0',
            discount: customer.discount?.toString() || '0',
            paidAmount: customer.paidAmount?.toString() || '0',
            medicineHistory: customer.medicineHistory || []
        });
        setIsEditModalOpen(true);
    };

    const openDetailModal = (customer) => {
        setSelectedCustomer(customer);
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
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Users className="text-shifa-blue w-10 h-10" />
                        {isRtl ? 'کسٹمر ریکارڈز' : 'Patient Profiles'}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1">
                        {isRtl ? 'اپنے مستقل مریضوں اور کسٹمرز کا محفوظ ڈیٹا' : 'Professional management of patient records and purchase loyalty.'}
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
                        {isRtl ? 'نیا کسٹمر' : 'Register Patient'}
                    </motion.button>
                </div>
            </div>

            {/* Privacy Shield */}
            <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-[2.5rem] flex items-center gap-6 shadow-sm">
                <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center shadow-lg shadow-emerald-600/5">
                    <ShieldCheck className="text-emerald-500 w-8 h-8" />
                </div>
                <div>
                    <p className="text-emerald-900 font-black text-lg">{isRtl ? 'تحفظِ ڈیٹا (امانت)' : 'Commitment to Amanat'}</p>
                    <p className="text-emerald-700/70 text-sm font-bold">{isRtl ? 'تمام مریضوں کا ریکارڈ انکرپٹڈ اور اسلامی رازداری کے اصولوں کے تحت محفوظ ہے۔' : 'Patient sensitive data is fully encrypted and handled with absolute medical confidentiality.'}</p>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                        <User className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest leading-none mb-1">Total Patients</p>
                        <p className="text-xl font-black text-slate-900">{customers.length}</p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600">
                        <AlertCircle className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest leading-none mb-1">Outstanding</p>
                        <p className="text-xl font-black text-slate-900">PKR {customers.reduce((acc, c) => acc + (c.outstandingBalance || 0), 0).toLocaleString()}</p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                        <TrendingUp className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest leading-none mb-1">Lifetime Value</p>
                        <p className="text-xl font-black text-slate-900">PKR {customers.reduce((acc, c) => acc + (c.totalPurchases || 0), 0).toLocaleString()}</p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
                        <History className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest leading-none mb-1">Frequent Visits</p>
                        <p className="text-xl font-black text-slate-900">{isRtl ? 'فعال' : 'Active Registry'}</p>
                    </div>
                </div>
            </div>

            {/* Search */}
            <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
                <div className="relative group">
                    <Search className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                    <input
                        type="text"
                        placeholder={isRtl ? 'نام یا فون نمبر سے تلاش کریں...' : 'Search by patient name or contact number...'}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={`w-full ${isRtl ? 'pr-12' : 'pl-12'} py-4 bg-slate-50 border border-transparent rounded-2xl text-slate-800 focus:outline-none focus:bg-white focus:border-shifa-blue/20 transition-all font-medium`}
                    />
                </div>
            </div>

            {/* Customer List */}
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/50 border-b border-slate-100">
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{isRtl ? 'مریض کی تفصیل' : 'Patient Information'}</th>
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{isRtl ? 'رابطہ' : 'Contact Detail'}</th>
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{isRtl ? 'کل خریداری' : 'Total Revenue'}</th>
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{isRtl ? 'باقی اداگی' : 'Statement'}</th>
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">{isRtl ? 'ایکشن' : 'Actions'}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} className="animate-pulse h-20 bg-white" />
                                ))
                            ) : (
                                customers.map((customer) => (
                                    <tr
                                        key={customer._id}
                                        onClick={() => openDetailModal(customer)}
                                        className="hover:bg-slate-50/50 transition-colors group cursor-pointer"
                                    >
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-slate-100 text-slate-400 group-hover:bg-shifa-blue group-hover:text-white transition-all shadow-sm">
                                                    <User className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <p className="font-black text-slate-900 group-hover:text-shifa-blue transition-colors leading-tight">{customer.name}</p>
                                                    <p className="text-[10px] text-emerald-600 font-black mt-1 uppercase tracking-widest">{isRtl ? 'رجسٹرڈ مریض' : 'Registered Patient'}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <p className="text-sm font-black text-slate-700 flex items-center gap-1.5">
                                                <Phone className="w-3.5 h-3.5 text-slate-300" />
                                                {customer.phone}
                                            </p>
                                        </td>
                                        <td className="px-8 py-6">
                                            <p className="text-sm font-black text-slate-900">PKR {customer.totalPurchases?.toLocaleString() || 0}</p>
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${customer.outstandingBalance > 0 ? 'bg-amber-50 text-amber-600 border border-amber-100' : 'bg-slate-50 text-slate-400 border border-slate-100'}`}>
                                                {customer.outstandingBalance > 0 ? `PKR ${customer.outstandingBalance.toLocaleString()}` : 'Cleared'}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                                                <button
                                                    onClick={(e) => openEditModal(e, customer)}
                                                    className="p-3 bg-white shadow-lg shadow-slate-200/50 text-slate-400 hover:text-shifa-blue rounded-2xl transition-all border border-slate-100"
                                                >
                                                    <Edit2 className="w-5 h-5" />
                                                </button>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedCustomer(customer);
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
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-[3.5rem] shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden"
                            dir={isRtl ? 'rtl' : 'ltr'}
                        >
                            <div className="p-10 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                                    {isEditModalOpen ? (isRtl ? 'معلومات درست کریں' : 'Update Profile') : (isRtl ? 'نیا مریض' : 'Patient Intake')}
                                </h2>
                                <button onClick={() => { setIsModalOpen(false); setIsEditModalOpen(false); resetForm(); }} className="p-3 hover:bg-white rounded-2xl transition-all border border-transparent hover:border-slate-200">
                                    <X className="w-6 h-6 text-slate-400" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-10">
                                {errors.general && (
                                    <div className="bg-rose-50 border border-rose-100 p-5 rounded-[1.5rem] flex items-center gap-4 text-rose-600 font-bold text-sm mb-8 animate-in fade-in slide-in-from-top-4 duration-300">
                                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg shadow-rose-200/50">
                                            <AlertCircle className="w-6 h-6" />
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-black uppercase tracking-widest text-[10px] opacity-60 mb-0.5">Registration Error</p>
                                            <p>{errors.general}</p>
                                        </div>
                                    </div>
                                )}
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                                    {/* Left Column: Patient Details */}
                                    <div className="lg:col-span-7 space-y-6">
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="w-1.5 h-6 bg-shifa-blue rounded-full" />
                                            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">
                                                {isRtl ? 'بنیادی معلومات' : 'Patient Details'}
                                            </h3>
                                        </div>

                                        <Input
                                            label={isRtl ? 'مریض کا نام' : 'Full Name'}
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            required
                                            error={errors.name}
                                            placeholder="e.g. Javed Iqbal"
                                        />

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <Input
                                                label={isRtl ? 'فون نمبر' : 'Phone Number'}
                                                name="phone"
                                                value={formData.phone}
                                                onChange={handleInputChange}
                                                required
                                                error={errors.phone}
                                            />
                                            <Input
                                                label={isRtl ? 'ای میل' : 'Email (Optional)'}
                                                name="email"
                                                type="email"
                                                value={formData.email}
                                                onChange={handleInputChange}
                                                error={errors.email}
                                            />
                                        </div>

                                        <Input
                                            label={isRtl ? 'پتہ' : 'Residential Address'}
                                            name="address"
                                            value={formData.address}
                                            onChange={handleInputChange}
                                            error={errors.address}
                                        />

                                        <div className="space-y-4">
                                            <label className="text-slate-500 font-black text-[10px] uppercase tracking-widest px-1">
                                                {isRtl ? 'کسٹمر کی قسم' : 'Customer Category'}
                                            </label>
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                {['Regular', 'Walk-in', 'Credit', 'VIP'].map(type => (
                                                    <button
                                                        key={type}
                                                        type="button"
                                                        onClick={() => setFormData(prev => ({ ...prev, customerType: type }))}
                                                        className={`py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border transition-all ${formData.customerType === type ? 'bg-slate-900 text-white border-slate-900 shadow-lg' : 'bg-white text-slate-400 border-slate-200 hover:border-slate-400'}`}
                                                    >
                                                        {type}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right Column: Financial Live Dashboard */}
                                    <div className="lg:col-span-5">
                                        <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white sticky top-0 shadow-2xl shadow-slate-900/20">
                                            <div className="flex items-center gap-3 mb-8">
                                                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                                                    <TrendingUp className="w-5 h-5 text-shifa-blue" />
                                                </div>
                                                <h3 className="text-sm font-black uppercase tracking-widest">
                                                    {isRtl ? 'مالیاتی خلاصہ' : 'Financial Summary'}
                                                </h3>
                                            </div>

                                            <div className="space-y-6">
                                                <div>
                                                    <p className="text-white/40 font-black text-[10px] uppercase tracking-widest mb-1">Gross Total Amount</p>
                                                    <p className="text-3xl font-black">PKR {(parseFloat(formData.totalPurchases) || 0).toLocaleString()}</p>
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div>
                                                        <label className="text-white/40 font-black text-[9px] uppercase tracking-widest block mb-2">Discount</label>
                                                        <input
                                                            type="number"
                                                            name="discount"
                                                            value={formData.discount}
                                                            onChange={handleInputChange}
                                                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:border-shifa-blue transition-all"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-white/40 font-black text-[9px] uppercase tracking-widest block mb-2">Paid Amount</label>
                                                        <input
                                                            type="number"
                                                            name="paidAmount"
                                                            value={formData.paidAmount}
                                                            onChange={handleInputChange}
                                                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:border-emerald-500 transition-all"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="pt-6 border-t border-white/10">
                                                    <p className="text-white/40 font-black text-[10px] uppercase tracking-widest mb-1">Remaining Balance</p>
                                                    <div className="flex items-center justify-between">
                                                        <h4 className={`text-4xl font-black ${Math.max(0, (parseFloat(formData.totalPurchases) || 0) - (parseFloat(formData.discount) || 0) - (parseFloat(formData.paidAmount) || 0)) > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                                                            PKR {Math.max(0, (parseFloat(formData.totalPurchases) || 0) - (parseFloat(formData.discount) || 0) - (parseFloat(formData.paidAmount) || 0)).toLocaleString()}
                                                        </h4>
                                                        {Math.max(0, (parseFloat(formData.totalPurchases) || 0) - (parseFloat(formData.discount) || 0) - (parseFloat(formData.paidAmount) || 0)) === 0 && (
                                                            <div className="w-8 h-8 bg-emerald-500/20 rounded-full flex items-center justify-center border border-emerald-500/50">
                                                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Bottom: Full-width Medicine Registry */}
                                <div className="mt-12 pt-10 border-t border-slate-100">
                                    <div className="flex items-center justify-between mb-8">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-shifa-blue/10 rounded-xl flex items-center justify-center">
                                                <Package className="w-5 h-5 text-shifa-blue" />
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest leading-none">
                                                    {isRtl ? 'خریداری کا ریکارڈ (دستی)' : 'Medicine Registry'}
                                                </h3>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Manual intake historical entry</p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                addHistoryRow();
                                            }}
                                            className="px-6 py-3 bg-shifa-blue text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-shifa-blue-dark shadow-xl shadow-shifa-blue/20 transition-all flex items-center gap-2 active:scale-95"
                                        >
                                            <Plus className="w-5 h-5" />
                                            {isRtl ? 'اندراج شامل کریں' : 'Quick Add Entry'}
                                        </button>
                                    </div>

                                    {formData.medicineHistory.length > 0 ? (
                                        <div className="space-y-4">
                                            {formData.medicineHistory.map((row, index) => (
                                                <div key={index} className="flex gap-4 items-end bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100 relative group transition-all hover:bg-white hover:shadow-xl hover:shadow-slate-200/50">
                                                    <div className="flex-1 relative">
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">Medicine Name</label>
                                                        <input
                                                            value={activeRowIndex === index ? medSearchTerm : row.name}
                                                            onChange={(e) => {
                                                                if (activeRowIndex !== index) {
                                                                    setActiveRowIndex(index);
                                                                    setMedSearchTerm(e.target.value);
                                                                } else {
                                                                    setMedSearchTerm(e.target.value);
                                                                }
                                                                updateHistoryRow(index, 'name', e.target.value);
                                                            }}
                                                            onFocus={() => {
                                                                setActiveRowIndex(index);
                                                                setMedSearchTerm(row.name);
                                                            }}
                                                            onBlur={() => {
                                                                setTimeout(() => setActiveRowIndex(null), 200);
                                                            }}
                                                            className="w-full bg-white border border-slate-200 rounded-[1.25rem] px-5 py-4 text-sm font-bold focus:outline-none focus:border-shifa-blue focus:ring-4 focus:ring-shifa-blue/5 transition-all shadow-sm"
                                                            placeholder="Search inventory..."
                                                        />

                                                        {activeRowIndex === index && (
                                                            <div className="absolute z-[60] left-0 right-0 mt-3 bg-white border border-slate-100 shadow-2xl rounded-[2rem] overflow-hidden border border-slate-100">
                                                                {medResults.length > 0 ? (
                                                                    <div className="max-h-60 overflow-y-auto p-2">
                                                                        {medResults.map(med => (
                                                                            <button
                                                                                key={med._id}
                                                                                type="button"
                                                                                onClick={() => selectMedicine(index, med)}
                                                                                className="w-full text-left p-4 hover:bg-shifa-blue text-slate-600 hover:text-white rounded-[1.25rem] transition-all group/item flex items-center gap-4 mb-1 last:mb-0"
                                                                            >
                                                                                <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center group-hover/item:bg-white/20 transition-all">
                                                                                    <Package className="w-5 h-5 text-slate-400 group-hover/item:text-white" />
                                                                                </div>
                                                                                <div className="flex-1">
                                                                                    <div className="flex items-center justify-between">
                                                                                        <p className="font-black text-sm transition-colors">{med.name}</p>
                                                                                        <span className="text-xs font-black">PKR {med.salePrice}</span>
                                                                                    </div>
                                                                                    <div className="flex items-center gap-2 mt-1">
                                                                                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase tracking-widest ${med.stock > 10 ? 'bg-emerald-500/20 text-emerald-600 group-hover/item:bg-white/20 group-hover/item:text-white' : 'bg-rose-500/20 text-rose-600 group-hover/item:bg-white/20 group-hover/item:text-white'}`}>
                                                                                            Stock: {med.stock}
                                                                                        </span>
                                                                                        <span className="text-[9px] font-bold uppercase tracking-widest opacity-60">
                                                                                            Exp: {new Date(med.expiry).toLocaleDateString()}
                                                                                        </span>
                                                                                    </div>
                                                                                </div>
                                                                            </button>
                                                                        ))}
                                                                    </div>
                                                                ) : medSearchTerm.length > 1 ? (
                                                                    <div className="p-10 text-center bg-white">
                                                                        <div className="w-16 h-16 bg-slate-50 rounded-[2rem] flex items-center justify-center mx-auto mb-4">
                                                                            <AlertCircle className="w-8 h-8 text-slate-300" />
                                                                        </div>
                                                                        <p className="text-sm font-black text-slate-900 uppercase tracking-widest mb-1">No Match Found</p>
                                                                        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Entering manual record...</p>
                                                                    </div>
                                                                ) : null}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="w-24">
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">Quantity</label>
                                                        <input
                                                            type="number"
                                                            value={row.quantity}
                                                            onChange={(e) => updateHistoryRow(index, 'quantity', e.target.value)}
                                                            className="w-full bg-white border border-slate-200 rounded-[1.25rem] px-5 py-4 text-sm font-bold focus:outline-none focus:border-shifa-blue transition-all shadow-sm"
                                                        />
                                                    </div>
                                                    <div className="w-32">
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">Sale Price</label>
                                                        <input
                                                            type="number"
                                                            value={row.price}
                                                            onChange={(e) => updateHistoryRow(index, 'price', e.target.value)}
                                                            className="w-full bg-white border border-slate-200 rounded-[1.25rem] px-5 py-4 text-sm font-bold focus:outline-none focus:border-shifa-blue transition-all shadow-sm"
                                                        />
                                                    </div>
                                                    <div className="w-40 text-right hidden md:block border-l border-slate-200 pl-6 ml-2">
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Item Total</label>
                                                        <div className="h-14 flex items-center justify-end">
                                                            <span className="text-lg font-black text-slate-900 tracking-tight">
                                                                PKR {(parseFloat(row.quantity || 0) * parseFloat(row.price || 0)).toLocaleString()}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="w-44">
                                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">Date</label>
                                                        <input
                                                            type="date"
                                                            value={row.date?.split('T')[0]}
                                                            onChange={(e) => updateHistoryRow(index, 'date', e.target.value)}
                                                            className="w-full bg-white border border-slate-200 rounded-[1.25rem] px-5 py-4 text-xs font-bold focus:outline-none focus:border-shifa-blue transition-all shadow-sm"
                                                        />
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeHistoryRow(index)}
                                                        className="h-14 w-14 flex items-center justify-center text-rose-400 hover:bg-rose-50 hover:text-rose-600 rounded-[1.25rem] transition-all"
                                                    >
                                                        <Trash2 className="w-6 h-6" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="py-20 text-center bg-slate-50/50 rounded-[3rem] border-2 border-dashed border-slate-200">
                                            <div className="w-20 h-20 bg-white shadow-xl shadow-slate-200/50 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
                                                <Package className="w-10 h-10 text-slate-200" />
                                            </div>
                                            <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No medicine history recorded for this profile</p>
                                            <button type="button" onClick={addHistoryRow} className="mt-6 text-shifa-blue font-black text-xs uppercase tracking-[0.2em] hover:tracking-[0.3em] transition-all">
                                                + Click here to add entries
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="p-10 bg-slate-50 border-t border-slate-100 flex gap-4">
                                <button
                                    type="submit"
                                    form="customer-form"
                                    disabled={addMutation.isPending || updateMutation.isPending}
                                    className="flex-1 bg-slate-900 text-white font-black py-5 rounded-[1.5rem] hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 active:scale-95 disabled:opacity-50"
                                >
                                    {isEditModalOpen ? (isRtl ? 'محفوظ کریں' : 'Update Record') : (isRtl ? 'مریض رجسٹر کریں' : 'Confirm Intake')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setIsModalOpen(false); setIsEditModalOpen(false); resetForm(); }}
                                    className="flex-1 bg-white text-slate-500 font-black py-5 rounded-[1.5rem] hover:bg-slate-50 border border-slate-200 transition-all active:scale-95"
                                >
                                    {isRtl ? 'کینسل' : 'Discard'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Hidden form to use with form attribute */}
            <form id="customer-form" onSubmit={handleSubmit} className="hidden" />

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
                            {/* Header */}
                            <div className="bg-white p-10 flex items-center justify-between border-b border-slate-100">
                                <div className="flex items-center gap-6">
                                    <div className="w-20 h-20 bg-emerald-500 rounded-[2rem] flex items-center justify-center text-white shadow-2xl shadow-emerald-500/20">
                                        <History className="w-10 h-10" />
                                    </div>
                                    <div>
                                        <h2 className="text-4xl font-black text-slate-900 tracking-tight">{selectedCustomer?.name}</h2>
                                        <div className="flex items-center gap-4 mt-2">
                                            <span className="flex items-center gap-1.5 text-emerald-600 font-black text-xs uppercase tracking-widest">
                                                <TrendingUp className="w-3.5 h-3.5" />
                                                LTV: PKR {selectedCustomer?.totalPurchases?.toLocaleString() || 0}
                                            </span>
                                            <span className="w-1 h-1 rounded-full bg-slate-300" />
                                            <span className="flex items-center gap-1.5 text-slate-400 font-bold text-xs uppercase tracking-widest">
                                                <Phone className="w-3.5 h-3.5" />
                                                {selectedCustomer?.phone}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    {(selectedCustomer?.outstandingBalance > 0 || customerHistory?.aggregates?.totalDue > 0) && (
                                        <button
                                            onClick={() => setIsPaymentModalOpen(true)}
                                            className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all flex items-center gap-2"
                                        >
                                            <Banknote className="w-4 h-4" />
                                            {isRtl ? 'ادائیگی ریکارڈ کریں' : 'Record Payment'}
                                        </button>
                                    )}
                                    <button onClick={() => setIsDetailModalOpen(false)} className="p-4 hover:bg-slate-50 rounded-3xl transition-all">
                                        <X className="w-8 h-8 text-slate-400" />
                                    </button>
                                </div>
                            </div>

                            {/* Tabs Navigation (simplified) */}
                            <div className="px-10 py-4 bg-white/50 border-b border-slate-100 flex gap-6 overflow-x-auto">
                                {[
                                    { id: 'overview', label: isRtl ? 'پروفائل' : 'Patient Summary', icon: User },
                                    { id: 'medicines', label: (isRtl ? 'ادوایات کی تفصیل' : 'Medicine Log'), icon: Package }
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
                                        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
                                            <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                                                <User className="w-5 h-5 text-shifa-blue" />
                                                Registry Information
                                            </h3>
                                            <div className="space-y-4">
                                                <div className="flex justify-between border-b border-slate-50 pb-4">
                                                    <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Full Name</span>
                                                    <span className="font-black text-slate-800">{selectedCustomer?.name}</span>
                                                </div>
                                                <div className="flex justify-between border-b border-slate-50 pb-4">
                                                    <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Phone Number</span>
                                                    <span className="font-black text-slate-800">{selectedCustomer?.phone}</span>
                                                </div>
                                                <div className="flex justify-between border-b border-slate-50 pb-4">
                                                    <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Email</span>
                                                    <span className="font-black text-slate-800">{selectedCustomer?.email || 'N/A'}</span>
                                                </div>
                                                <div className="flex justify-between border-b border-slate-50 pb-4">
                                                    <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Customer Type</span>
                                                    <span className="px-3 py-1 bg-shifa-blue/10 text-shifa-blue rounded-lg font-black text-[10px] uppercase">{selectedCustomer?.customerType || 'Regular'}</span>
                                                </div>
                                                <div className="flex justify-between border-b border-slate-50 pb-4">
                                                    <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Home Address</span>
                                                    <span className="font-black text-slate-800 text-right max-w-[200px]">{selectedCustomer?.address || 'N/A'}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-8">
                                            <div className="bg-emerald-50 p-8 rounded-[2.5rem] border border-emerald-100 group">
                                                <p className="text-emerald-600/60 font-black text-[10px] uppercase tracking-[0.2em] mb-1">Total Contribution</p>
                                                <h4 className="text-4xl font-black text-emerald-900">PKR {selectedCustomer?.totalPurchases?.toLocaleString() || 0}</h4>
                                                <div className="flex items-center gap-2 mt-4 text-emerald-600 font-black text-[10px] uppercase tracking-widest">
                                                    <CheckCircle2 className="w-4 h-4" />
                                                    Active Loyal Member
                                                </div>
                                            </div>

                                            <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
                                                <div className="grid grid-cols-3 gap-4 text-center">
                                                    <div>
                                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sales</p>
                                                        <p className="text-xl font-black text-slate-900">{customerHistory?.aggregates?.numberOfSales ?? 0}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Medicines</p>
                                                        <p className="text-xl font-black text-slate-900">{customerHistory?.aggregates?.numberOfMedicines ?? 0}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Type</p>
                                                        <p className="text-xl font-black text-slate-900">{customerHistory?.aggregates?.customerType ?? selectedCustomer?.customerType ?? 'Regular'}</p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="bg-rose-50 p-8 rounded-[2.5rem] border border-rose-100 group">
                                                <p className="text-rose-600/60 font-black text-[10px] uppercase tracking-[0.2em] mb-1">Pending Balance</p>
                                                <h4 className="text-4xl font-black text-rose-900">PKR {(customerHistory?.aggregates?.remainingDue ?? customerHistory?.aggregates?.totalDue ?? selectedCustomer?.outstandingBalance ?? 0).toLocaleString()}</h4>
                                                <div className="flex items-center gap-2 mt-4 text-rose-600 font-black text-[10px] uppercase tracking-widest">
                                                    <AlertCircle className="w-4 h-4" />
                                                    Account Settlement Due
                                                </div>
                                                {customerHistory?.aggregates && (
                                                    <div className="mt-4 text-sm text-slate-600 space-y-2">
                                                        <div className="flex justify-between">
                                                            <span className="font-bold">Total</span>
                                                            <span>PKR {(customerHistory?.aggregates?.totalAmount ?? selectedCustomer?.totalPurchases ?? 0).toLocaleString()}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span className="font-bold">Discount</span>
                                                            <span>PKR {(customerHistory?.aggregates?.discountAmount ?? selectedCustomer?.discount ?? 0).toLocaleString()}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span className="font-bold">Paid</span>
                                                            <span>PKR {(customerHistory?.aggregates?.paidAmount ?? selectedCustomer?.paidAmount ?? 0).toLocaleString()}</span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span className="font-bold">Remaining</span>
                                                            <span className={`font-black ${((customerHistory?.aggregates?.remainingDue ?? selectedCustomer?.outstandingBalance) > 0) ? 'text-rose-600' : 'text-emerald-600'}`}>{(customerHistory?.aggregates?.remainingDue ?? selectedCustomer?.outstandingBalance ?? 0).toLocaleString()}</span>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* analytics tab removed per request */}

                                {/* sales/invoices tab removed per request */}

                                {detailTab === 'medicines' && (
                                    <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden">
                                        <table className="w-full text-left">
                                            <thead className="bg-slate-50/50">
                                                <tr>
                                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Medicine Name</th>
                                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Total Qty</th>
                                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Avg Price</th>
                                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Latest Purchase</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-50">
                                                {isLoadingHistory ? (
                                                    <tr><td colSpan="4" className="p-20 text-center animate-pulse text-slate-300 font-bold">Mapping Medicine Log...</td></tr>
                                                ) : customerHistory?.medicineHistory?.length === 0 ? (
                                                    <tr>
                                                        <td colSpan="4" className="p-20 text-center">
                                                            <div className="flex flex-col items-center gap-4">
                                                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                                                                    <Package className="w-8 h-8" />
                                                                </div>
                                                                <p className="text-slate-400 font-bold">{isRtl ? 'ادویات کا ریکارڈ خالی ہے۔ خریداری کے بعد یہاں ادویات کی تفصیل خود بخود شامل ہو جائے گی۔' : 'Medicine log is empty. Itemized purchase history stabilizes automatically after the first transaction.'}</p>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    customerHistory?.medicineHistory?.map((item, idx) => (
                                                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                                            <td className="px-8 py-6">
                                                                <p className="font-black text-slate-900">{item.name}</p>
                                                            </td>
                                                            <td className="px-8 py-6 text-center">
                                                                <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black">
                                                                    {item.quantity} units
                                                                </span>
                                                            </td>
                                                            <td className="px-8 py-6 text-center font-black text-slate-800">
                                                                PKR {item.price?.toLocaleString()}
                                                            </td>
                                                            <td className="px-8 py-6 text-right text-xs font-medium text-slate-400">
                                                                {new Date(item.date).toLocaleDateString()}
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

            {/* === RECORD PAYMENT MODAL === */}
            <AnimatePresence>
                {isPaymentModalOpen && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden"
                        >
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                                <h3 className="text-xl font-black text-slate-900">{isRtl ? 'ادائیگی ریکارڈ کریں' : 'Record Payment'}</h3>
                                <button onClick={() => setIsPaymentModalOpen(false)} className="p-2 hover:bg-slate-50 rounded-xl transition-all">
                                    <X className="w-5 h-5 text-slate-400" />
                                </button>
                            </div>
                            <div className="p-8 space-y-6">
                                <div>
                                    <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mb-2">Customer Outstanding</p>
                                    <p className="text-3xl font-black text-slate-900">PKR {selectedCustomer?.outstandingBalance?.toLocaleString() || 0}</p>
                                </div>
                                <Input
                                    label={isRtl ? 'رقم' : 'Amount Received (PKR)'}
                                    type="number"
                                    value={paymentAmount}
                                    onChange={(e) => setPaymentAmount(e.target.value)}
                                    placeholder="Enter amount"
                                />
                            </div>
                            <div className="p-8 bg-slate-50 flex gap-4">
                                <button
                                    onClick={() => recordPaymentMutation.mutate(paymentAmount)}
                                    disabled={recordPaymentMutation.isPending || !paymentAmount}
                                    className="flex-1 bg-slate-900 text-white font-black py-4 rounded-2xl hover:bg-slate-800 transition-all disabled:opacity-50"
                                >
                                    {recordPaymentMutation.isPending ? 'Processing...' : (isRtl ? 'ادائیگی مکمل کریں' : 'Confirm Payment')}
                                </button>
                                <button
                                    onClick={() => setIsPaymentModalOpen(false)}
                                    className="flex-1 bg-white text-slate-500 font-black py-4 rounded-2xl hover:bg-slate-50 border border-slate-200"
                                >
                                    {isRtl ? 'بند کریں' : 'Cancel'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* === DELETE CONFIRMATION MODAL === */}
            < AnimatePresence >
                {isDeleteModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md p-10 text-center"
                        >
                            <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center text-rose-600 mx-auto mb-6">
                                <Trash2 className="w-10 h-10" />
                            </div>
                            <h3 className="text-2xl font-black text-slate-900 mb-2">{isRtl ? 'ریکارڈ حذف کریں؟' : 'Purge Record?'}</h3>
                            <p className="text-slate-500 font-medium mb-8">
                                {isRtl ? `کیا آپ واقعی ${selectedCustomer?.name} کا ڈیٹا حذف کرنا چاہتے ہیں؟ اسے واپس نہیں لایا جا سکے گا۔` : `Are you sure you want to permanently delete ${selectedCustomer?.name}? All their purchase history will be lost.`}
                            </p>
                            <div className="flex gap-4">
                                <button
                                    onClick={() => deleteMutation.mutate()}
                                    disabled={deleteMutation.isPending}
                                    className="flex-1 bg-rose-600 text-white font-black py-4 rounded-2xl hover:bg-rose-700 transition-all disabled:opacity-50"
                                >
                                    {isRtl ? 'جی ہاں، حذف کریں' : 'Confirm Purge'}
                                </button>
                                <button
                                    onClick={() => setIsDeleteModalOpen(false)}
                                    className="flex-1 bg-slate-100 text-slate-600 font-black py-4 rounded-2xl hover:bg-slate-200 transition-all"
                                >
                                    {isRtl ? 'کینسل' : 'Retain Data'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence >
        </motion.div >
    );
};

export default Customers;
