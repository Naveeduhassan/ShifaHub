// src/pages/admin/GlobalCatalog.jsx
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    Search,
    Download,
    Pill,
    Factory,
    Globe,
    Filter,
    ArrowUpDown,
    CheckCircle2,
    X,
    ChevronRight,
    Loader2,
    Tag,
    Trash2,
    Briefcase,
    Building2,
    Monitor
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const GlobalCatalog = () => {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const [view, setView] = useState('companies'); // 'companies' or 'medicines'
    const [searchTerm, setSearchTerm] = useState('');
    const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
    const [isMedicineModalOpen, setIsMedicineModalOpen] = useState(false);

    // Form States
    const [companyForm, setCompanyForm] = useState({ name: '', code: '', country: 'Pakistan' });
    const [medicineForm, setMedicineForm] = useState({
        name: '',
        medicineCode: '',
        genericName: '',
        manufacturerId: '',
        category: 'Tablet',
        defaultGST: 17,
        defaultAdvanceTax: 0,
        defaultSaleTax: 0
    });

    // Fetch Companies
    const { data: companies = [], isLoading: loadingCompanies } = useQuery({
        queryKey: ['globalCompaniesEnriched'],
        queryFn: async () => {
            const res = await api.get('/super-admin/catalog/companies');
            return res.data;
        }
    });

    // Fetch Medicines
    const { data: medicines = [], isLoading: loadingMedicines } = useQuery({
        queryKey: ['globalMedicines'],
        queryFn: async () => {
            const res = await api.get('/super-admin/catalog/medicines');
            return res.data;
        }
    });

    // Mutations
    const addCompanyMutation = useMutation({
        mutationFn: (newCompany) => api.post('/super-admin/catalog/companies', newCompany),
        onSuccess: () => {
            queryClient.invalidateQueries(['globalCompaniesEnriched']);
            setIsCompanyModalOpen(false);
            setCompanyForm({ name: '', code: '', country: 'Pakistan' });
            toast.success('Company added to global catalog!');
        },
        onError: (err) => toast.error(err.response?.data?.msg || 'Failed to add company')
    });

    const addMedicineMutation = useMutation({
        mutationFn: (newMed) => api.post('/super-admin/catalog/medicines', newMed),
        onSuccess: () => {
            queryClient.invalidateQueries(['globalMedicines']);
            setIsMedicineModalOpen(false);
            setMedicineForm({
                name: '',
                medicineCode: '',
                genericName: '',
                manufacturerId: '',
                category: 'Tablet',
                defaultGST: 17,
                defaultAdvanceTax: 0,
                defaultSaleTax: 0
            });
            toast.success('Medicine added to global catalog!');
        },
        onError: (err) => toast.error(err.response?.data?.msg || 'Failed to add medicine')
    });

    const filteredCompanies = companies.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.code.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredMedicines = medicines.filter(m =>
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.medicineCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.genericName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.manufacturer?.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-8 p-1">
            {/* Header Area */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Global Product Catalog</h1>
                    <p className="text-slate-500 font-medium mt-1">Manage the master directory for all pharmaceutical brands and generics.</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setIsCompanyModalOpen(true)}
                        className="bg-white border border-slate-200 text-slate-900 px-6 py-4 rounded-2xl font-black hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
                    >
                        <Building2 className="w-5 h-5" />
                        Add Company
                    </button>
                    <button
                        onClick={() => setIsMedicineModalOpen(true)}
                        className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-2"
                    >
                        <Plus className="w-5 h-5 text-shifa-green" />
                        Add Medicine
                    </button>
                </div>
            </motion.div>

            {/* View Switcher & Search */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-2 border border-slate-100 rounded-3xl flex gap-2 shadow-sm h-[72px]">
                    <button
                        onClick={() => { setView('companies'); setSearchTerm(''); }}
                        className={`flex-1 flex items-center justify-center gap-2 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${view === 'companies' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}
                    >
                        <Factory className="w-4 h-4" />
                        Companies ({companies.length})
                    </button>
                    <button
                        onClick={() => { setView('medicines'); setSearchTerm(''); }}
                        className={`flex-1 flex items-center justify-center gap-2 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${view === 'medicines' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}
                    >
                        <Pill className="w-4 h-4" />
                        Medicines ({medicines.length})
                    </button>
                </div>
                <div className="md:col-span-2 relative">
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder={`Search ${view === 'companies' ? 'by company name or code' : 'by name, code, generic or brand'}...`}
                        className="w-full pl-14 pr-6 py-[22px] bg-white border border-slate-100 rounded-3xl shadow-sm focus:ring-4 focus:ring-slate-900/5 focus:border-slate-900 outline-none transition-all font-bold text-slate-700"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {/* List Components */}
            <div className="bg-white rounded-[3rem] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden">
                <div className="overflow-x-auto">
                    {view === 'companies' ? (
                        <table className="w-full text-left">
                            <thead className="bg-slate-50/50">
                                <tr className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                                    <th className="px-10 py-6">Company Identity</th>
                                    <th className="px-8 py-6">Catalog Coverage</th>
                                    <th className="px-8 py-6">Origin</th>
                                    <th className="px-10 py-6 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {loadingCompanies ? (
                                    <tr><td colSpan="4" className="p-20 text-center animate-pulse font-black text-slate-300">Synchronizing company data...</td></tr>
                                ) : filteredCompanies.map(company => (
                                    <tr key={company._id} className="hover:bg-slate-50/50 transition-colors group">
                                        <td className="px-10 py-6">
                                            <div className="flex items-center gap-4 text-left">
                                                <div className="w-14 h-14 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-center text-slate-900 font-black text-xl group-hover:scale-110 transition-transform">
                                                    {company.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <p className="font-black text-lg text-slate-900">{company.name}</p>
                                                    <p className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md inline-block font-black mt-1">{company.code}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-2">
                                                <div className="w-10 h-10 bg-shifa-blue/5 rounded-full flex items-center justify-center text-shifa-blue">
                                                    <Pill className="w-5 h-5" />
                                                </div>
                                                <p className="font-black text-slate-700">{company.medicineCount || 0} Medicines</p>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-2">
                                                <Globe className="w-4 h-4 text-slate-400" />
                                                <p className="font-bold text-slate-600">{company.country}</p>
                                            </div>
                                        </td>
                                        <td className="px-10 py-6 text-right">
                                            <button className="p-3 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-2xl transition-all opacity-0 group-hover:opacity-100">
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <table className="w-full text-left text-left">
                            <thead className="bg-slate-50/50">
                                <tr className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                                    <th className="px-10 py-6">Medicine Details</th>
                                    <th className="px-8 py-6">Generic Name</th>
                                    <th className="px-8 py-6">Manufacturer</th>
                                    <th className="px-8 py-6 text-center">Taxes (GST)</th>
                                    <th className="px-10 py-6 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {loadingMedicines ? (
                                    <tr><td colSpan="5" className="p-20 text-center animate-pulse font-black text-slate-300">Mapping global medicine database...</td></tr>
                                ) : filteredMedicines.map(med => (
                                    <tr key={med._id} className="hover:bg-slate-50/50 transition-colors group">
                                        <td className="px-10 py-6">
                                            <div className="flex items-center gap-4 text-left text-left">
                                                <div className="w-12 h-12 bg-white shadow-sm border border-slate-100 rounded-xl flex items-center justify-center text-slate-900 group-hover:bg-slate-900 group-hover:text-white transition-all">
                                                    <Pill className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <p className="font-black text-slate-900">{med.name}</p>
                                                    <div className="flex gap-2 mt-1">
                                                        <span className="text-[9px] font-black uppercase bg-slate-100 px-2 py-0.5 rounded text-slate-500">{med.medicineCode}</span>
                                                        <span className="text-[9px] font-black uppercase bg-blue-50 px-2 py-0.5 rounded text-blue-500">{med.category}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 font-bold text-slate-600 italic">
                                            {med.genericName || 'Not specified'}
                                        </td>
                                        <td className="px-8 py-6">
                                            <p className="font-black text-slate-700">{med.manufacturer?.name || 'Unknown'}</p>
                                            <p className="text-[10px] text-slate-400 font-bold uppercase">{med.manufacturer?.code}</p>
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            <span className="text-sm font-black text-slate-900 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                                                {med.defaultGST}%
                                            </span>
                                        </td>
                                        <td className="px-10 py-6 text-right">
                                            <button className="p-3 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-2xl transition-all opacity-0 group-hover:opacity-100">
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Modals */}
            <AnimatePresence>
                {/* Company Modal */}
                {isCompanyModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-lg">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden"
                        >
                            <div className="p-10 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h3 className="text-2xl font-black text-slate-900">Add Global Company</h3>
                                    <p className="text-slate-500 font-medium text-sm">Register a new pharmaceutical manufacturer.</p>
                                </div>
                                <button onClick={() => setIsCompanyModalOpen(false)} className="p-3 hover:bg-white rounded-2xl transition-all">
                                    <X className="w-6 h-6 text-slate-400" />
                                </button>
                            </div>
                            <div className="p-10 space-y-6">
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Company Name</label>
                                        <input
                                            type="text"
                                            value={companyForm.name}
                                            onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                                            className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:bg-white focus:border-slate-900 transition-all font-bold"
                                            placeholder="e.g. Getz Pharma"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Company Code</label>
                                            <input
                                                type="text"
                                                value={companyForm.code}
                                                onChange={(e) => setCompanyForm({ ...companyForm, code: e.target.value })}
                                                className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:bg-white focus:border-slate-900 transition-all font-bold uppercase"
                                                placeholder="e.g. GETZ"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Country</label>
                                            <input
                                                type="text"
                                                value={companyForm.country}
                                                onChange={(e) => setCompanyForm({ ...companyForm, country: e.target.value })}
                                                className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:bg-white focus:border-slate-900 transition-all font-bold"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="flex gap-4 pt-6">
                                    <button
                                        onClick={() => setIsCompanyModalOpen(false)}
                                        className="flex-1 py-4 text-slate-500 font-black uppercase text-xs tracking-widest hover:bg-slate-50 rounded-2xl transition-all"
                                    > Cancel </button>
                                    <button
                                        onClick={() => addCompanyMutation.mutate(companyForm)}
                                        disabled={!companyForm.name || !companyForm.code || addCompanyMutation.isPending}
                                        className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-slate-900/10 disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
                                    >
                                        {addCompanyMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Register Company'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}

                {/* Medicine Modal */}
                {isMedicineModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-lg">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden"
                        >
                            <div className="p-10 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h3 className="text-2xl font-black text-slate-900">Add Global Medicine</h3>
                                    <p className="text-slate-500 font-medium text-sm">Register a new product in the master database.</p>
                                </div>
                                <button onClick={() => setIsMedicineModalOpen(false)} className="p-3 hover:bg-white rounded-2xl transition-all">
                                    <X className="w-6 h-6 text-slate-400" />
                                </button>
                            </div>
                            <div className="p-10 max-h-[70vh] overflow-y-auto space-y-8">
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Brand Name</label>
                                        <input
                                            type="text"
                                            value={medicineForm.name}
                                            onChange={(e) => setMedicineForm({ ...medicineForm, name: e.target.value })}
                                            className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold"
                                            placeholder="e.g. Panadol"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Product Code</label>
                                        <input
                                            type="text"
                                            value={medicineForm.medicineCode}
                                            onChange={(e) => setMedicineForm({ ...medicineForm, medicineCode: e.target.value })}
                                            className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold uppercase"
                                            placeholder="e.g. PANA-01"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Generic Name</label>
                                        <input
                                            type="text"
                                            value={medicineForm.genericName}
                                            onChange={(e) => setMedicineForm({ ...medicineForm, genericName: e.target.value })}
                                            className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold"
                                            placeholder="e.g. Paracetamol"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Pharmaceutical Company</label>
                                        <select
                                            value={medicineForm.manufacturerId}
                                            onChange={(e) => setMedicineForm({ ...medicineForm, manufacturerId: e.target.value })}
                                            className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold"
                                        >
                                            <option value="">Select Company...</option>
                                            {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-4 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Category</label>
                                        <select
                                            value={medicineForm.category}
                                            onChange={(e) => setMedicineForm({ ...medicineForm, category: e.target.value })}
                                            className="w-full px-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold"
                                        >
                                            {['Tablet', 'Syrup', 'Injection', 'Cream', 'Others'].map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-2 text-center text-center">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">GST (%)</label>
                                        <input
                                            type="number"
                                            value={medicineForm.defaultGST}
                                            onChange={(e) => setMedicineForm({ ...medicineForm, defaultGST: e.target.value })}
                                            className="w-full px-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-center"
                                        />
                                    </div>
                                    <div className="space-y-2 text-center text-center">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Adv. Tax (%)</label>
                                        <input
                                            type="number"
                                            value={medicineForm.defaultAdvanceTax}
                                            onChange={(e) => setMedicineForm({ ...medicineForm, defaultAdvanceTax: e.target.value })}
                                            className="w-full px-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-center"
                                        />
                                    </div>
                                    <div className="space-y-2 text-center text-center">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sale Tax (%)</label>
                                        <input
                                            type="number"
                                            value={medicineForm.defaultSaleTax}
                                            onChange={(e) => setMedicineForm({ ...medicineForm, defaultSaleTax: e.target.value })}
                                            className="w-full px-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-center"
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-4 pt-4 pb-4">
                                    <button
                                        onClick={() => setIsMedicineModalOpen(false)}
                                        className="flex-1 py-4 text-slate-500 font-black uppercase text-xs tracking-widest hover:bg-slate-50 rounded-2xl transition-all"
                                    > Cancel </button>
                                    <button
                                        onClick={() => addMedicineMutation.mutate(medicineForm)}
                                        disabled={!medicineForm.name || !medicineForm.manufacturerId || addMedicineMutation.isPending}
                                        className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-slate-900/10 disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
                                    >
                                        {addMedicineMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Register Medicine'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default GlobalCatalog;
