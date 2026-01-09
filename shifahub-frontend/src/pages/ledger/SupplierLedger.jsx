import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
    Search,
    Truck,
    TrendingUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../utils/axios';
import { useTranslation } from 'react-i18next';
import SupplierLedgerTable from '../../components/ledger/SupplierLedgerTable';

const SupplierLedger = () => {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedSupplierId, setSelectedSupplierId] = useState(null);

    useEffect(() => {
        const id = searchParams.get('id');
        if (id) {
            setSelectedSupplierId(id);
        }
    }, [searchParams]);

    // 1. Fetch Suppliers
    const { data: supplierSearchData } = useQuery({
        queryKey: ['suppliers', searchTerm],
        queryFn: async () => {
            if (!searchTerm) return [];
            const response = await api.get(`/supplier/search?q=${searchTerm}`);
            return response.data.suppliers;
        },
        enabled: searchTerm.length > 1
    });

    // 2. Fetch Selected Supplier Data (for header)
    const { data: supplierData } = useQuery({
        queryKey: ['supplier', selectedSupplierId],
        queryFn: async () => {
            const response = await api.get(`/supplier/${selectedSupplierId}`);
            return response.data;
        },
        enabled: !!selectedSupplierId
    });

    return (
        <div className="p-4 lg:p-10 bg-slate-50 min-h-screen">
            {/* Header */}
            <div className="max-w-7xl mx-auto space-y-8">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div>
                        <h1 className="text-4xl font-black text-slate-900 tracking-tight">{t('supplierLedger', 'Supplier Ledger')}</h1>
                        <p className="text-slate-500 font-bold mt-2">Manage wholesale debts and supply payments</p>
                    </div>

                    <div className="relative group w-full lg:w-96">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors" />
                        <input
                            type="text"
                            placeholder="Search supplier or company..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-3xl focus:outline-none focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue transition-all font-bold shadow-sm"
                        />

                        <AnimatePresence>
                            {searchTerm && supplierSearchData?.length > 0 && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 10 }}
                                    className="absolute top-full left-0 right-0 mt-3 bg-white border border-slate-200 rounded-3xl shadow-2xl z-[100] overflow-hidden"
                                >
                                    {supplierSearchData.map(s => (
                                        <button
                                            key={s._id}
                                            onClick={() => {
                                                setSelectedSupplierId(s._id);
                                                setSearchTerm('');
                                            }}
                                            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 border-b border-slate-50 last:border-0 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                                                    <Truck className="w-5 h-5" />
                                                </div>
                                                <div className="text-left">
                                                    <p className="font-black text-slate-800">{s.company}</p>
                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{s.name}</p>
                                                </div>
                                            </div>
                                            {s.outstandingBalance > 0 && (
                                                <div className="bg-orange-50 text-orange-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter">
                                                    Owe: PKR {s.outstandingBalance.toLocaleString()}
                                                </div>
                                            )}
                                        </button>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {!selectedSupplierId ? (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white rounded-[3rem] p-20 border border-dashed border-slate-300 flex flex-col items-center justify-center text-center space-y-6"
                    >
                        <div className="w-24 h-24 bg-slate-100 rounded-[2.5rem] flex items-center justify-center text-slate-300">
                            <Truck className="w-10 h-10" />
                        </div>
                        <div>
                            <h3 className="text-2xl font-black text-slate-800">No Supplier Selected</h3>
                            <p className="text-slate-400 font-bold max-w-sm mt-2">Search for a company to manage procurement debts and payments.</p>
                        </div>
                    </motion.div>
                ) : (
                    <div className="space-y-6">
                        {/* Selected Supplier Header */}
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6"
                        >
                            <div className="flex items-center gap-6">
                                <div className="w-16 h-16 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
                                    <Truck className="w-8 h-8" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-slate-900 leading-tight">{supplierData?.company}</h2>
                                    <div className="flex items-center gap-4 mt-1">
                                        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest flex items-center gap-1">
                                            <TrendingUp className="w-3.5 h-3.5" />
                                            {supplierData?.name}
                                        </p>
                                        <span className="w-1 h-1 rounded-full bg-slate-300" />
                                        <p className={`font-black text-sm ${supplierData?.outstandingBalance > 0 ? 'text-orange-600' : 'text-emerald-500'}`}>
                                            Balance: PKR {supplierData?.outstandingBalance?.toLocaleString() || 0}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedSupplierId(null)}
                                className="px-6 py-3 bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 rounded-xl font-black text-xs uppercase tracking-widest transition-all"
                            >
                                Change Supplier
                            </button>
                        </motion.div>

                        {/* Ledger Table Component */}
                        <SupplierLedgerTable supplierId={selectedSupplierId} />
                    </div>
                )}
            </div>
        </div>
    );
};

export default SupplierLedger;
