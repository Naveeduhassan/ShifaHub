import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
    Search,
    User,
    FileText,
    TrendingUp,
    AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../utils/axios';
import { useTranslation } from 'react-i18next';
import CustomerLedgerTable from '../../components/ledger/CustomerLedgerTable';

const CustomerLedger = () => {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCustomerId, setSelectedCustomerId] = useState(null);

    useEffect(() => {
        const id = searchParams.get('id');
        if (id) {
            setSelectedCustomerId(id);
        }
    }, [searchParams]);

    // 1. Fetch Customers for search
    const { data: customerSearchData } = useQuery({
        queryKey: ['customers', searchTerm],
        queryFn: async () => {
            if (!searchTerm) return [];
            const response = await api.get(`/customer?q=${searchTerm}`);
            return response.data.customers;
        },
        enabled: searchTerm.length > 1
    });

    // 2. Fetch Customers with Due Balances
    const { data: dueCustomersData } = useQuery({
        queryKey: ['customers-due'],
        queryFn: async () => {
            const response = await api.get('/customer?hasBalance=true&limit=10');
            return response.data.customers;
        }
    });

    // 3. Fetch Selected Customer Data (for header)
    const { data: customerData } = useQuery({
        queryKey: ['customer', selectedCustomerId],
        queryFn: async () => {
            const response = await api.get(`/customer/${selectedCustomerId}`);
            return response.data;
        },
        enabled: !!selectedCustomerId
    });

    return (
        <div className="p-4 lg:p-10 bg-slate-50 min-h-screen">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div>
                        <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none">{t('customerLedger', 'Customer Ledger')}</h1>
                        <p className="text-slate-400 font-bold text-sm mt-1.5 leading-relaxed">Financial history & debt management</p>
                    </div>

                    <div className="relative group w-full lg:w-96">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors" />
                        <input
                            type="text"
                            placeholder="Search by name or phone..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue transition-all font-bold shadow-sm text-sm"
                        />

                        <AnimatePresence>
                            {searchTerm && customerSearchData?.length > 0 && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 10 }}
                                    className="absolute top-full left-0 right-0 mt-3 bg-white border border-slate-200 rounded-3xl shadow-2xl z-[100] overflow-hidden"
                                >
                                    {customerSearchData.map(c => (
                                        <button
                                            key={c._id}
                                            onClick={() => {
                                                setSelectedCustomerId(c._id);
                                                setSearchTerm('');
                                            }}
                                            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 border-b border-slate-50 last:border-0 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-blue-50 rounded-2xl flex items-center justify-center text-shifa-blue">
                                                    <User className="w-5 h-5" />
                                                </div>
                                                <div className="text-left">
                                                    <p className="font-black text-slate-800">{c.name}</p>
                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{c.phone}</p>
                                                </div>
                                            </div>
                                            {c.outstandingBalance > 0 && (
                                                <div className="bg-red-50 text-red-500 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter">
                                                    Due: PKR {c.outstandingBalance.toLocaleString()}
                                                </div>
                                            )}
                                        </button>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {!selectedCustomerId ? (
                    <div className="space-y-8">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-white rounded-[3rem] p-10 border border-dashed border-slate-300 flex flex-col items-center justify-center text-center space-y-6"
                        >
                            <div className="w-24 h-24 bg-slate-100 rounded-[2.5rem] flex items-center justify-center text-slate-300">
                                <FileText className="w-10 h-10" />
                            </div>
                            <div>
                                <h3 className="text-2xl font-black text-slate-800">No Patient Selected</h3>
                                <p className="text-slate-400 font-bold max-w-sm mt-2">Search for a patient to view their complete transaction history and manage their outstanding balance.</p>
                            </div>
                        </motion.div>

                        {dueCustomersData?.length > 0 && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
                                        <AlertCircle className="w-5 h-5 text-rose-500" />
                                        Accounts with Due Balances
                                    </h2>
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{dueCustomersData.length} Recent Cases</span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {dueCustomersData.map(cust => (
                                        <motion.button
                                            key={cust._id}
                                            whileHover={{ scale: 1.02, y: -5 }}
                                            onClick={() => setSelectedCustomerId(cust._id)}
                                            className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm text-left group transition-all hover:border-shifa-blue/30"
                                        >
                                            <div className="flex items-center gap-4 mb-4">
                                                <div className="w-12 h-12 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center group-hover:bg-shifa-blue group-hover:text-white transition-colors">
                                                    <User className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <p className="font-black text-slate-900 leading-tight">{cust.name}</p>
                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{cust.phone}</p>
                                                </div>
                                            </div>
                                            <div className="pt-4 border-t border-slate-50 flex items-center justify-between">
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pending</span>
                                                <span className="font-black text-rose-600">PKR {cust.outstandingBalance?.toLocaleString()}</span>
                                            </div>
                                        </motion.button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* Selected Customer Header */}
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6"
                        >
                            <div className="flex items-center gap-6">
                                <div className="w-16 h-16 bg-shifa-blue text-white rounded-2xl flex items-center justify-center shadow-lg shadow-shifa-blue/20">
                                    <User className="w-8 h-8" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-slate-900 leading-tight">{customerData?.name}</h2>
                                    <div className="flex items-center gap-4 mt-1">
                                        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest flex items-center gap-1">
                                            <TrendingUp className="w-3.5 h-3.5" />
                                            {customerData?.phone}
                                        </p>
                                        <span className="w-1 h-1 rounded-full bg-slate-300" />
                                        <p className={`font-black text-sm ${customerData?.outstandingBalance > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                                            Balance: PKR {customerData?.outstandingBalance?.toLocaleString() || 0}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedCustomerId(null)}
                                className="px-6 py-3 bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 rounded-xl font-black text-xs uppercase tracking-widest transition-all"
                            >
                                Change Patient
                            </button>
                        </motion.div>

                        {/* Ledger Table Component */}
                        <CustomerLedgerTable customerId={selectedCustomerId} />
                    </div>
                )}
            </div>
        </div>
    );
};

export default CustomerLedger;
