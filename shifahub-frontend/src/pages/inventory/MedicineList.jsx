// src/pages/inventory/MedicineList.jsx
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    Search,
    Filter,
    Download,
    MoreHorizontal,
    Pill,
    AlertTriangle,
    Edit2,
    Trash2,
    Calendar,
    Package,
    ArrowUpDown,
    CheckCircle2,
    ChevronRight
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';

const MedicineList = () => {
    const { t, i18n } = useTranslation();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('all');
    const [specialFilter, setSpecialFilter] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'ascending' });
    const [page, setPage] = useState(1);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingMedicine, setEditingMedicine] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        batchNumber: '',
        expiry: '',
        purchasePrice: '',
        salePrice: '',
        stock: '',
        supplier: '',
        category: 'Tablet'
    });

    const { data, isLoading } = useQuery({
        queryKey: ['medicines', searchTerm, filterCategory, specialFilter, sortConfig, page],
        queryFn: async () => {
            const res = await api.get('/medicine/medicines', {
                params: {
                    q: searchTerm,
                    category: filterCategory !== 'all' ? filterCategory : undefined,
                    filter: specialFilter,
                    sort: sortConfig.key,
                    order: sortConfig.direction === 'ascending' ? 'asc' : 'desc',
                    page
                }
            });
            return res.data;
        }
    });

    const categories = ['all', 'Tablet', 'Syrup', 'Injection', 'Cream', 'Others'];
    const validCategories = ['Tablet', 'Syrup', 'Injection', 'Cream', 'Others'];
    const isRtl = i18n.language === 'ur';

    const addMutation = useMutation({
        mutationFn: (newMed) => api.post('/medicine/medicines', newMed),
        onSuccess: () => {
            queryClient.invalidateQueries(['medicines']);
            closeModal();
        }
    });

    const updateMutation = useMutation({
        mutationFn: (updatedMed) => api.put(`/medicine/medicines/${updatedMed._id}`, updatedMed),
        onSuccess: () => {
            queryClient.invalidateQueries(['medicines']);
            closeModal();
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/medicine/medicines/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries(['medicines']);
        }
    });

    const handleSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const handleDelete = (id) => {
        if (window.confirm(t('areYouSureDelete'))) {
            deleteMutation.mutate(id);
        }
    };

    const handleExport = () => {
        if (!data?.medicines) return;
        const headers = ['Name', 'Batch', 'Category', 'Stock', 'Sale Price', 'Expiry'];
        const rows = data.medicines.map(m => [
            m.name,
            m.batchNumber,
            m.category,
            m.stock,
            m.salePrice,
            new Date(m.expiry).toLocaleDateString()
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(e => e.join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `inventory_export_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const openModal = (med = null) => {
        setEditingMedicine(med);
        setFormData(med ? { ...med, expiry: med.expiry.split('T')[0] } : {
            name: '',
            batchNumber: '',
            expiry: '',
            purchasePrice: '',
            salePrice: '',
            stock: '',
            supplier: '',
            category: 'Tablet'
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingMedicine(null);
        setFormData({
            name: '',
            batchNumber: '',
            expiry: '',
            purchasePrice: '',
            salePrice: '',
            stock: '',
            supplier: '',
            category: 'Tablet'
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingMedicine) {
            updateMutation.mutate({ ...formData, _id: editingMedicine._id });
        } else {
            addMutation.mutate(formData);
        }
    };

    const specialFilterCards = [
        { key: 'outOfStock', label: t('outOfStock'), count: data?.extra?.outOfStockCount || 0, color: 'text-red-500', bg: 'bg-red-50', icon: AlertTriangle },
        { key: 'expiringSoon', label: t('expiringSoon'), count: data?.extra?.expiringSoonCount || 0, color: 'text-amber-500', bg: 'bg-amber-50', icon: Calendar },
        { key: 'lowStock', label: t('lowStock'), count: data?.extra?.lowStockCount || 0, color: 'text-blue-500', bg: 'bg-blue-50', icon: Package }
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-8 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Pill className="text-shifa-blue w-10 h-10" />
                        {t('medicines')}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1 ml-1 flex items-center gap-2">
                        {t('manageInventory')}
                        <span className="w-1.5 h-1.5 rounded-full bg-shifa-green" />
                        <span className="text-shifa-green font-bold">{data?.pagination?.total || 0} {t('totalItems')}</span>
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleExport}
                        className="bg-white text-slate-600 font-bold px-5 py-3.5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-2 hover:bg-slate-50 transition-colors"
                    >
                        <Download className="w-5 h-5" />
                        {t('export')}
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => openModal()}
                        className="bg-slate-900 text-white font-bold px-6 py-3.5 rounded-2xl shadow-xl shadow-slate-900/10 flex items-center gap-2"
                    >
                        <Plus className="w-5 h-5" />
                        {t('addMedicine')}
                    </motion.button>
                </div>
            </div>

            {/* Filter Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {specialFilterCards.map((stat, i) => (
                    <motion.div
                        key={i}
                        whileHover={{ y: -5 }}
                        onClick={() => setSpecialFilter(specialFilter === stat.key ? null : stat.key)}
                        className={`bg-white p-6 rounded-4xl border shadow-sm flex items-center justify-between group cursor-pointer transition-all ${specialFilter === stat.key ? 'border-shifa-blue' : 'border-slate-100'}`}
                    >
                        <div className="flex items-center gap-4">
                            <div className={`w-14 h-14 ${stat.bg} rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110`}>
                                <stat.icon className={`w-7 h-7 ${stat.color}`} />
                            </div>
                            <div>
                                <p className="text-slate-500 text-sm font-bold uppercase tracking-wider">{stat.label}</p>
                                <p className="text-2xl font-black text-slate-900">{stat.count}</p>.
                            </div>
                        </div>
                        <ChevronRight className={`w-5 h-5 text-slate-300 group-hover:text-slate-900 transition-colors ${isRtl ? 'rotate-180' : ''} ${specialFilter === stat.key ? 'text-shifa-blue' : ''}`} />
                    </motion.div>
                ))}
            </div>

            {/* Controls Bar */}
            <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4">
                <div className="relative flex-1 group">
                    <Search className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                    <input
                        type="text"
                        placeholder={t('searchMedicines')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={`w-full ${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-3.5 bg-slate-50 border border-transparent rounded-2xl text-slate-800 focus:outline-none focus:bg-white focus:border-shifa-blue/20 transition-all font-medium`}
                    />
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setFilterCategory(cat)}
                            className={`px-5 py-3 rounded-2xl font-bold text-sm whitespace-nowrap transition-all
                                ${filterCategory === cat
                                    ? 'bg-shifa-blue text-white shadow-lg shadow-shifa-blue/20'
                                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
                        >
                            {cat === 'all' ? t('viewAll') : cat}
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Table Section */}
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden text-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse" dir={isRtl ? 'rtl' : 'ltr'}>
                        <thead>
                            <tr className="bg-slate-50/50 border-b border-slate-100">
                                <th className={`px-8 py-5 text-slate-400 font-bold text-xs uppercase tracking-widest leading-none ${isRtl ? 'text-right' : 'text-left'}`}>
                                    <div onClick={() => handleSort('name')} className="flex items-center gap-2 cursor-pointer hover:text-slate-900 transition-colors">
                                        {t('medicineInfo')} <ArrowUpDown className="w-3 h-3" />
                                    </div>
                                </th>
                                <th className={`px-6 py-5 text-slate-400 font-bold text-xs uppercase tracking-widest leading-none ${isRtl ? 'text-right' : 'text-left'}`}>{t('batchNumber')}</th>
                                <th className={`px-6 py-5 text-slate-400 font-bold text-xs uppercase tracking-widest leading-none ${isRtl ? 'text-right' : 'text-left'}`}>{t('category')}</th>
                                <th className={`px-6 py-5 text-slate-400 font-bold text-xs uppercase tracking-widest leading-none ${isRtl ? 'text-right' : 'text-left'}`}>{t('stock')}</th>
                                <th className={`px-6 py-5 text-slate-400 font-bold text-xs uppercase tracking-widest leading-none ${isRtl ? 'text-right' : 'text-left'}`}>{t('salePrice')}</th>
                                <th className={`px-6 py-5 text-slate-400 font-bold text-xs uppercase tracking-widest leading-none ${isRtl ? 'text-right' : 'text-left'}`}>{t('status')}</th>
                                <th className={`px-8 py-5 text-slate-400 font-bold text-xs uppercase tracking-widest leading-none ${isRtl ? 'text-left' : 'text-right'}`}>{t('actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td colSpan="7" className="px-8 py-10">
                                            <div className="h-4 bg-slate-100 rounded w-full" />
                                        </td>
                                    </tr>
                                ))
                            ) : data?.medicines.map((med) => (
                                <tr key={med._id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="px-8 py-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center group-hover:bg-shifa-blue/10 transition-colors">
                                                <Pill className="text-slate-400 w-6 h-6 group-hover:text-shifa-blue" />
                                            </div>
                                            <div>
                                                <p className="font-black text-slate-900 transition-colors group-hover:text-shifa-blue">{med.name}</p>
                                                <p className="text-xs text-slate-400 font-bold flex items-center gap-1 mt-0.5">
                                                    <Calendar className="w-3 h-3" />
                                                    {t('expiry')}: {new Date(med.expiry).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-6 font-bold text-slate-600">#{med.batchNumber}</td>
                                    <td className="px-6 py-6">
                                        <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-lg text-xs font-black uppercase tracking-wider">{med.category}</span>
                                    </td>
                                    <td className="px-6 py-6">
                                        <div className="flex items-center gap-2">
                                            <span className={`font-black ${med.stock < 10 ? 'text-red-500' : 'text-slate-900'}`}>{med.stock}</span>
                                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                <div className={`h-full ${med.stock < 10 ? 'bg-red-500' : 'bg-shifa-green'}`} style={{ width: `${Math.min(med.stock, 100)}%` }} />
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-6 font-black text-slate-900">PKR {med.salePrice.toLocaleString()}</td>
                                    <td className="px-6 py-6">
                                        {med.stock > 10 ? (
                                            <div className="flex items-center gap-1.5 text-shifa-green">
                                                <CheckCircle2 className="w-4 h-4" />
                                                <span className="text-xs font-black uppercase">{t('inStock')}</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-1.5 text-red-500">
                                                <AlertTriangle className="w-4 h-4" />
                                                <span className="text-xs font-black uppercase">{t('lowStock')}</span>
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-8 py-6 text-right">
                                        <div className={`flex items-center ${isRtl ? 'justify-start' : 'justify-end'} gap-2 opacity-0 group-hover:opacity-100 transition-opacity`}>
                                            <button onClick={() => openModal(med)} className="p-2.5 rounded-xl hover:bg-slate-200/50 text-slate-600 transition-colors">
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => handleDelete(med._id)} className="p-2.5 rounded-xl hover:bg-red-50 text-red-500 transition-colors border border-transparent hover:border-red-100">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Section */}
                <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
                    <p className="text-sm font-bold text-slate-400">
                        {t('showingPage', { currentPage: data?.pagination.page || 1, totalPages: data?.pagination.totalPages || 1 })}
                    </p>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setPage(p => p - 1)}
                            disabled={!data?.pagination?.hasPrevPage}
                            className="p-2 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold transition-all hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {t('previous')}
                        </button>
                        <span className="p-2 px-4 rounded-xl bg-slate-900 border border-slate-900 text-white font-bold transition-all shadow-lg shadow-slate-900/10">
                            {data?.pagination.page || 1}
                        </span>
                        <button
                            onClick={() => setPage(p => p + 1)}
                            disabled={!data?.pagination?.hasNextPage}
                            className="p-2 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold transition-all hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {t('next')}
                        </button>
                    </div>
                </div>
            </div>
            {/* Add/Edit Medicine Modal */}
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
                                <h2 className="text-2xl font-black text-slate-800 tracking-tight">{editingMedicine ? t('editMedicine') : t('addMedicine')}</h2>
                                <button onClick={closeModal} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                                    <Plus className="w-6 h-6 rotate-45 text-slate-400" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto max-h-[70vh]">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className={`text-sm font-bold text-slate-700 ${isRtl ? 'mr-1' : 'ml-1'}`}>{t('medicineName')}</label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className={`text-sm font-bold text-slate-700 ${isRtl ? 'mr-1' : 'ml-1'}`}>{t('batchNumber')}</label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.batchNumber}
                                            onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className={`text-sm font-bold text-slate-700 ${isRtl ? 'mr-1' : 'ml-1'}`}>{t('category')}</label>
                                        <select
                                            value={formData.category}
                                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium appearance-none"
                                        >
                                            {validCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className={`text-sm font-bold text-slate-700 ${isRtl ? 'mr-1' : 'ml-1'}`}>{t('expiry')}</label>
                                        <input
                                            type="date"
                                            required
                                            value={formData.expiry}
                                            onChange={(e) => setFormData({ ...formData, expiry: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className={`text-sm font-bold text-slate-700 ${isRtl ? 'mr-1' : 'ml-1'}`}>{t('purchasePrice')}</label>
                                        <input
                                            type="number"
                                            required
                                            value={formData.purchasePrice}
                                            onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className={`text-sm font-bold text-slate-700 ${isRtl ? 'mr-1' : 'ml-1'}`}>{t('salePrice')}</label>
                                        <input
                                            type="number"
                                            required
                                            value={formData.salePrice}
                                            onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className={`text-sm font-bold text-slate-700 ${isRtl ? 'mr-1' : 'ml-1'}`}>{t('stock')}</label>
                                        <input
                                            type="number"
                                            required
                                            value={formData.stock}
                                            onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className={`text-sm font-bold text-slate-700 ${isRtl ? 'mr-1' : 'ml-1'}`}>{t('supplier')}</label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.supplier}
                                            onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:bg-white focus:border-shifa-blue/30 focus:outline-none transition-all font-medium"
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-4 pt-4">
                                    <button
                                        type="button"
                                        onClick={closeModal}
                                        className="flex-1 py-4 border border-slate-200 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-slate-50 transition-colors"
                                    >
                                        {t('cancel')}
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={addMutation.isPending || updateMutation.isPending}
                                        className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-slate-900/10 hover:opacity-90 transition-all flex items-center justify-center gap-2"
                                    >
                                        {(addMutation.isPending || updateMutation.isPending) ? (
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                            <CheckCircle2 className="w-5 h-5 text-shifa-green" />
                                        )}
                                        {editingMedicine ? t('update') : t('save')}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default MedicineList;
