import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useEffect } from 'react';
import {
    Search,
    User,
    ArrowLeft,
    Banknote,
    Calendar,
    FileText,
    Plus,
    X,
    CheckCircle2,
    TrendingUp,
    TrendingDown,
    AlertCircle,
    Printer,
    Download,
    Trash2,
    ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import api from '../../utils/axios';
import { useTranslation } from 'react-i18next';

const CustomerLedger = () => {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const [searchParams] = useSearchParams();
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCustomerId, setSelectedCustomerId] = useState(null);

    useEffect(() => {
        const id = searchParams.get('id');
        if (id) {
            setSelectedCustomerId(id);
        }
    }, [searchParams]);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [selectedSale, setSelectedSale] = useState(null);

    // Payment Form State
    const [paymentData, setPaymentData] = useState({
        amount: '',
        paymentMethod: 'cash',
        receivedBy: '',
        description: '',
        date: format(new Date(), 'yyyy-MM-dd')
    });

    // 1. Fetch Customers with Outstandings (for search)
    const { data: customerSearchData } = useQuery({
        queryKey: ['customers', searchTerm],
        queryFn: async () => {
            if (!searchTerm) return [];
            const response = await api.get(`/customer?q=${searchTerm}`);
            return response.data.customers;
        },
        enabled: searchTerm.length > 1
    });

    // 1.1 Fetch Customers with Due Balances (for the default view)
    const { data: dueCustomersData } = useQuery({
        queryKey: ['customers-due'],
        queryFn: async () => {
            const response = await api.get('/customer?hasBalance=true&limit=10');
            return response.data.customers;
        }
    });

    // 2. Fetch Selected Customer Ledger
    const { data: ledgerData, isLoading: isLedgerLoading } = useQuery({
        queryKey: ['ledger', selectedCustomerId],
        queryFn: async () => {
            const response = await api.get(`/ledger/customer/${selectedCustomerId}`);
            return response.data;
        },
        enabled: !!selectedCustomerId
    });

    // 3. Record Payment Mutation
    const paymentMutation = useMutation({
        mutationFn: (data) => api.post('/ledger/customer/payment', { ...data, customerId: selectedCustomerId }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['ledger', selectedCustomerId] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            setShowPaymentModal(false);
            setPaymentData({
                amount: '',
                paymentMethod: 'cash',
                receivedBy: '',
                description: '',
                date: format(new Date(), 'yyyy-MM-dd')
            });
        },
        onError: (error) => {
            alert(error.response?.data?.msg || 'Failed to record payment. Please try again.');
        }
    });

    // 4. Delete Entry Mutation
    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/ledger/customer/entry/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['ledger', selectedCustomerId] });
        }
    });

    const handleRowDelete = (id) => {
        if (window.confirm('Are you sure you want to revert this payment?')) {
            deleteMutation.mutate(id);
        }
    };

    return (
        <div className="p-4 lg:p-10 bg-slate-50 min-h-screen">
            {/* Header */}
            <div className="max-w-7xl mx-auto space-y-8">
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
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                        {/* Summary Column */}
                        <div className="lg:col-span-1 space-y-6">
                            <motion.div
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm relative overflow-hidden"
                            >
                                <div className="absolute top-0 right-0 w-32 h-32 bg-shifa-blue/5 rounded-full -mr-10 -mt-10 blur-3xl" />
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="w-14 h-14 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-slate-200">
                                        <User className="w-6 h-6" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h2 className="text-xl font-black text-slate-900 truncate leading-tight">{ledgerData?.customer?.name}</h2>
                                        <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-0.5">{ledgerData?.customer?.phone}</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="p-6 bg-rose-50 rounded-[2rem] border border-rose-100 relative overflow-hidden group">
                                        <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:scale-110 transition-transform">
                                            <AlertCircle className="w-12 h-12 text-rose-500" />
                                        </div>
                                        <p className="text-[9px] font-black text-rose-400 uppercase tracking-widest mb-1 relative z-10">Total Outstanding</p>
                                        <p className="text-3xl font-black text-rose-600 tracking-tight relative z-10">
                                            <span className="text-sm mr-1.5 opacity-60 font-bold uppercase">PKR</span>
                                            {ledgerData?.customer?.outstandingBalance?.toLocaleString()}
                                        </p>
                                    </div>

                                    <button
                                        onClick={() => setShowPaymentModal(true)}
                                        className="w-full bg-slate-900 hover:bg-slate-800 text-white py-4.5 rounded-[1.5rem] font-black transition-all flex items-center justify-center gap-3 shadow-xl shadow-slate-200 active:scale-[0.98]"
                                    >
                                        <Banknote className="w-5 h-5 text-emerald-400" />
                                        Record Payment
                                    </button>

                                    <button
                                        onClick={() => setSelectedCustomerId(null)}
                                        className="w-full bg-white border border-slate-200 text-slate-500 py-4 rounded-3xl font-black hover:bg-slate-50 transition-all text-xs uppercase tracking-widest"
                                    >
                                        Change Patient
                                    </button>
                                </div>
                            </motion.div>

                            {/* Short Stats */}
                            <div className="grid grid-cols-1 gap-4">
                                <div className="bg-emerald-50 p-6 rounded-[2rem] border border-emerald-100">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="w-8 h-8 bg-emerald-500 text-white rounded-xl flex items-center justify-center">
                                            <TrendingUp className="w-4 h-4" />
                                        </div>
                                        <span className="text-[10px] font-black uppercase text-emerald-600 tracking-widest">Total Receipts</span>
                                    </div>
                                    <p className="text-xl font-black text-emerald-700">PKR {ledgerData?.history?.reduce((acc, h) => acc + (h.paidAmount || 0), 0).toLocaleString()}</p>
                                </div>
                            </div>
                        </div>

                        {/* History Column - Pro Statement Layout */}
                        <div className="lg:col-span-3">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-white rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden print:shadow-none print:border-none"
                            >
                                <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between print:hidden">
                                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">Statement of Account</h3>
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => window.print()}
                                            className="p-4 bg-slate-50 hover:bg-shifa-blue hover:text-white rounded-2xl transition-all text-slate-500 shadow-sm border border-slate-100"
                                        >
                                            <Printer className="w-5 h-5" />
                                        </button>
                                        <button className="p-4 bg-slate-50 hover:bg-slate-100 rounded-2xl transition-all text-slate-500 border border-slate-100">
                                            <Download className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>

                                {/* Transaction List */}
                                <div className="overflow-x-auto custom-scrollbar">
                                    <div className="min-w-[700px]">
                                        {/* List Header */}
                                        <div className="grid grid-cols-12 gap-4 px-10 py-5 bg-slate-50/50 border-b border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-400">
                                            <div className="col-span-2">Date & Time</div>
                                            <div className="col-span-5">Description</div>
                                            <div className="col-span-1 text-center">Type</div>
                                            <div className="col-span-2 text-right">Amount</div>
                                            <div className="col-span-2 text-right pr-4">Balance</div>
                                        </div>

                                        <div className="divide-y divide-slate-50">
                                            {ledgerData?.history?.map((entry, idx) => (
                                                <motion.div
                                                    key={entry._id}
                                                    initial={{ opacity: 0, y: 5 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ delay: idx * 0.03 }}
                                                    className="grid grid-cols-12 gap-4 px-10 py-5 items-center hover:bg-slate-50/30 transition-colors group relative"
                                                >
                                                    {/* Date */}
                                                    <div className="col-span-2">
                                                        <p className="text-[11px] font-black text-slate-900 leading-tight">
                                                            {format(new Date(entry.date), 'MMM dd, yyyy')}
                                                        </p>
                                                        <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">
                                                            {format(new Date(entry.date), 'hh:mm a')}
                                                        </p>
                                                    </div>

                                                    {/* Description */}
                                                    <div className="col-span-5">
                                                        <p className="font-bold text-slate-800 text-sm leading-tight">{entry.description}</p>
                                                        {entry.saleId && (
                                                            <button
                                                                onClick={() => setSelectedSale(entry.saleId)}
                                                                className="text-[9px] font-black text-shifa-blue uppercase mt-1.5 hover:underline flex items-center gap-1 opacity-70 hover:opacity-100 transition-opacity"
                                                            >
                                                                INV: {entry.saleId.invoiceNumber}
                                                                <ExternalLink className="w-2.5 h-2.5" />
                                                            </button>
                                                        )}
                                                    </div>

                                                    {/* Type Badge */}
                                                    <div className="col-span-1 flex justify-center">
                                                        <span className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-tighter ${entry.type === 'Sale' ? 'bg-amber-100/50 text-amber-600' :
                                                            'bg-emerald-100/50 text-emerald-600'
                                                            }`}>
                                                            {entry.type}
                                                        </span>
                                                    </div>

                                                    {/* Amount */}
                                                    <div className="col-span-2 text-right">
                                                        <p className={`text-base font-black ${entry.balance > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                                                            {entry.balance > 0 ? '+' : '-'} {Math.abs(entry.balance).toLocaleString()}
                                                        </p>
                                                    </div>

                                                    {/* Balance */}
                                                    <div className="col-span-2 text-right flex items-center justify-end gap-3">
                                                        <p className="text-base font-black text-slate-900">
                                                            <span className="text-[9px] mr-1 font-bold text-slate-300">PKR</span>
                                                            {entry.runningBalance?.toLocaleString()}
                                                        </p>
                                                        <div className="w-8 flex justify-end">
                                                            {entry.type === 'Payment' && (
                                                                <button
                                                                    onClick={() => handleRowDelete(entry._id)}
                                                                    className="p-2 bg-white border border-slate-100 rounded-lg text-slate-300 hover:text-rose-500 hover:border-rose-200 transition-all opacity-0 group-hover:opacity-100 shadow-sm"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </div>

                                        {(!ledgerData?.history || ledgerData.history.length === 0) && (
                                            <div className="py-20 text-center space-y-4">
                                                <div className="w-20 h-20 bg-slate-50 rounded-[2rem] flex items-center justify-center mx-auto text-slate-200">
                                                    <Search className="w-8 h-8" />
                                                </div>
                                                <div>
                                                    <h4 className="text-xl font-black text-slate-800">Clear Transaction History</h4>
                                                    <p className="text-slate-400 font-bold">This patient has no credit or payment records yet.</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                )}
            </div>

            {/* Payment Modal */}
            <AnimatePresence>
                {showPaymentModal && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white rounded-[3rem] w-full max-w-lg shadow-2xl relative overflow-hidden"
                        >
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                                <h3 className="text-2xl font-black text-slate-900">Record Payment</h3>
                                <button onClick={() => setShowPaymentModal(false)} className="p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl">
                                    <X className="w-5 h-5 text-slate-400" />
                                </button>
                            </div>

                            <div className="p-8 space-y-6">
                                <div className="space-y-2 text-center pb-6 border-b border-slate-50">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Selected Customer</p>
                                    <p className="text-2xl font-black text-slate-800">{ledgerData?.customer?.name}</p>
                                    <div className="inline-block bg-red-50 text-red-500 px-4 py-1.5 rounded-2xl text-[10px] font-black uppercase tracking-wider">
                                        Total Balance: PKR {ledgerData?.customer?.outstandingBalance?.toLocaleString()}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Payment Amount</label>
                                        <div className="relative group">
                                            <Banknote className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-emerald-500 transition-colors" />
                                            <input
                                                type="number"
                                                value={paymentData.amount}
                                                onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                                                placeholder="0.00"
                                                className="w-full pl-14 pr-6 py-5 bg-slate-50 border border-slate-200 rounded-[1.5rem] focus:outline-none focus:ring-4 focus:ring-shifa-blue/5 focus:border-shifa-blue font-black text-2xl transition-all"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Recieved By</label>
                                        <div className="relative">
                                            <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                                            <input
                                                type="text"
                                                value={paymentData.receivedBy}
                                                onChange={(e) => setPaymentData({ ...paymentData, receivedBy: e.target.value })}
                                                placeholder="Operator name"
                                                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-shifa-blue font-bold"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Payment Method</label>
                                    <div className="grid grid-cols-3 gap-3">
                                        {['cash', 'card', 'online'].map(m => (
                                            <button
                                                key={m}
                                                onClick={() => setPaymentData({ ...paymentData, paymentMethod: m })}
                                                className={`py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${paymentData.paymentMethod === m ? 'bg-slate-900 text-white shadow-lg' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                                                    }`}
                                            >
                                                {m}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Description (Optional)</label>
                                    <textarea
                                        rows="2"
                                        value={paymentData.description}
                                        onChange={(e) => setPaymentData({ ...paymentData, description: e.target.value })}
                                        placeholder="Add accounting notes..."
                                        className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-shifa-blue font-bold text-sm resize-none"
                                    />
                                </div>

                                <button
                                    onClick={() => paymentMutation.mutate(paymentData)}
                                    disabled={!paymentData.amount || paymentMutation.isPending}
                                    className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 text-white py-5 rounded-[1.5rem] font-black text-lg shadow-2xl shadow-slate-200 transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
                                >
                                    {paymentMutation.isPending ? 'Recording...' : (
                                        <>
                                            Confirm Receipt
                                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Receipt View Modal */}
            <AnimatePresence>
                {selectedSale && (
                    <div className="fixed inset-0 z-[300] flex items-center justify-center px-4 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white w-full max-w-sm rounded-[3rem] shadow-2xl relative overflow-hidden"
                        >
                            <div className="p-8 text-center flex flex-col items-center max-h-[90vh] overflow-y-auto">
                                <div className="w-full flex justify-end absolute top-6 right-6">
                                    <button onClick={() => setSelectedSale(null)} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-xl">
                                        <X className="w-4 h-4 text-slate-400" />
                                    </button>
                                </div>
                                <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mb-6">
                                    <FileText className="text-shifa-blue w-10 h-10" />
                                </div>
                                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Sale Receipt</h2>
                                <p className="text-slate-500 font-bold mt-1">Transaction Breakdown</p>

                                <div className="w-full bg-slate-50 rounded-3xl p-6 my-8 border border-slate-100 text-left">
                                    <div className="flex justify-between mb-4 border-b border-slate-200 pb-4">
                                        <span className="text-slate-400 font-bold text-[10px] uppercase">Invoice</span>
                                        <span className="text-slate-900 font-black">#{selectedSale.invoiceNumber}</span>
                                    </div>

                                    <div className="space-y-3 mb-4 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                                        {selectedSale.items?.map((item, i) => (
                                            <div key={i} className="flex justify-between items-start gap-4">
                                                <div className="flex-1">
                                                    <p className="text-xs font-black text-slate-800 leading-tight">{item.name}</p>
                                                    <p className="text-[9px] text-slate-400 font-bold">Qty: {item.quantity} x {item.salePrice}</p>
                                                </div>
                                                <span className="text-xs font-black text-slate-900">PKR {item.total}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="flex justify-between border-t border-slate-200 pt-4 mt-2">
                                        <span className="text-slate-400 font-bold text-xs uppercase">Total Bill</span>
                                        <span className="text-slate-900 font-black text-lg">PKR {selectedSale.total?.toLocaleString()}</span>
                                    </div>

                                    <div className="flex justify-between mt-1">
                                        <span className="text-slate-400 font-bold text-[10px] uppercase">Amount Paid</span>
                                        <span className="text-emerald-600 font-black">PKR {selectedSale.paidAmount?.toLocaleString()}</span>
                                    </div>

                                    {selectedSale.total - selectedSale.paidAmount > 0 && (
                                        <div className="flex justify-between mt-1 pt-2 border-t border-slate-100">
                                            <span className="text-red-400 font-bold text-[10px] uppercase">Added to Debt</span>
                                            <span className="text-red-600 font-black">PKR {(selectedSale.total - selectedSale.paidAmount).toLocaleString()}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="w-full grid grid-cols-2 gap-3">
                                    <button
                                        onClick={() => window.print()}
                                        className="bg-slate-900 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-slate-800 transition-all text-sm"
                                    >
                                        <Printer className="w-4 h-4" />
                                        Print
                                    </button>
                                    <button
                                        onClick={() => setSelectedSale(null)}
                                        className="bg-slate-100 text-slate-500 font-black py-4 rounded-2xl hover:bg-slate-200 transition-all text-sm"
                                    >
                                        Close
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

export default CustomerLedger;
