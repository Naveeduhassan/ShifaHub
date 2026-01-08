import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Search,
    Truck,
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
    Package
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import api from '../../utils/axios';
import { useTranslation } from 'react-i18next';

const SupplierLedger = () => {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedSupplierId, setSelectedSupplierId] = useState(null);
    const [showPaymentModal, setShowPaymentModal] = useState(false);

    // Payment Form State
    const [paymentData, setPaymentData] = useState({
        amount: '',
        paymentMethod: 'cash',
        paidTo: '',
        description: '',
        date: format(new Date(), 'yyyy-MM-dd')
    });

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

    // 2. Fetch Selected Supplier Ledger
    const { data: ledgerData, isLoading: isLedgerLoading } = useQuery({
        queryKey: ['supplierLedger', selectedSupplierId],
        queryFn: async () => {
            const response = await api.get(`/ledger/supplier/${selectedSupplierId}`);
            return response.data;
        },
        enabled: !!selectedSupplierId
    });

    // 3. Record Payment Mutation
    const paymentMutation = useMutation({
        mutationFn: (data) => api.post('/ledger/supplier/payment', { ...data, supplierId: selectedSupplierId }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['supplierLedger', selectedSupplierId] });
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
            setShowPaymentModal(false);
            setPaymentData({
                amount: '',
                paymentMethod: 'cash',
                paidTo: '',
                description: '',
                date: format(new Date(), 'yyyy-MM-dd')
            });
        }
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
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                        {/* Summary Column */}
                        <div className="lg:col-span-1 space-y-6">
                            <motion.div
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm relative overflow-hidden"
                            >
                                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/5 rounded-full -mr-10 -mt-10 blur-3xl" />
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-600/20">
                                        <Truck className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-black text-slate-900">{ledgerData?.supplier?.company}</h2>
                                        <p className="text-slate-400 font-bold text-xs">{ledgerData?.supplier?.name}</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="p-5 bg-slate-50 rounded-3xl border border-slate-100">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Payable</p>
                                        <p className="text-3xl font-black text-orange-600 tracking-tight">PKR {ledgerData?.supplier?.outstandingBalance?.toLocaleString()}</p>
                                    </div>

                                    <button
                                        onClick={() => setShowPaymentModal(true)}
                                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-5 rounded-3xl font-black transition-all flex items-center justify-center gap-3 shadow-xl shadow-indigo-100"
                                    >
                                        <Banknote className="w-5 h-5" />
                                        Pay Supplier
                                    </button>

                                    <button
                                        onClick={() => setSelectedSupplierId(null)}
                                        className="w-full bg-white border border-slate-200 text-slate-500 py-4 rounded-3xl font-black hover:bg-slate-50 transition-all text-xs uppercase tracking-widest"
                                    >
                                        Change Supplier
                                    </button>
                                </div>
                            </motion.div>
                        </div>

                        {/* History Column */}
                        <div className="lg:col-span-3">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-white rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden"
                            >
                                <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between font-black text-slate-900">
                                    <h3 className="text-2xl tracking-tighter uppercase whitespace-nowrap overflow-hidden text-ellipsis mr-4">Ledger: {ledgerData?.supplier?.company}</h3>
                                    <div className="flex items-center gap-3">
                                        <button className="p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl transition-colors text-slate-500">
                                            <Printer className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-slate-50/50">
                                            <tr className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                                                <th className="px-10 py-6">Date</th>
                                                <th className="px-6 py-6">Details</th>
                                                <th className="px-6 py-6">Purchased</th>
                                                <th className="px-6 py-6">Paid</th>
                                                <th className="px-6 py-6 text-indigo-600">Balance</th>
                                                <th className="px-6 py-6 text-right pr-10">Running Ledger</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {ledgerData?.history?.map(entry => (
                                                <tr key={entry._id} className="group hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-10 py-6">
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-2 bg-slate-100 rounded-xl text-slate-400">
                                                                <Calendar className="w-4 h-4" />
                                                            </div>
                                                            <span className="font-bold text-slate-600 text-xs">
                                                                {format(new Date(entry.date), 'MMM dd, yyyy')}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-6 font-bold text-slate-800 text-sm">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            {entry.type === 'Purchase' ? <Package className="w-3.5 h-3.5 text-indigo-600" /> : <Banknote className="w-3.5 h-3.5 text-emerald-500" />}
                                                            <span className={`text-[10px] font-black uppercase tracking-widest ${entry.type === 'Purchase' ? 'text-indigo-600' : 'text-emerald-500'}`}>
                                                                {entry.type}
                                                            </span>
                                                        </div>
                                                        {entry.description}
                                                    </td>
                                                    <td className="px-6 py-6 font-black text-slate-800 text-sm">
                                                        {entry.type === 'Purchase' ? `PKR ${entry.totalAmount.toLocaleString()}` : '-'}
                                                    </td>
                                                    <td className="px-6 py-6 font-black text-emerald-600 text-sm">
                                                        {entry.paidAmount > 0 ? `PKR ${entry.paidAmount.toLocaleString()}` : '-'}
                                                    </td>
                                                    <td className="px-6 py-6">
                                                        <span className={`font-black text-sm ${entry.balance > 0 ? 'text-orange-600' : 'text-emerald-600'}`}>
                                                            {entry.balance > 0 ? '+' : ''} PKR {entry.balance.toLocaleString()}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-6 text-right pr-10">
                                                        <span className="font-black text-slate-900">PKR {entry.runningBalance?.toLocaleString()}</span>
                                                    </td>
                                                </tr>
                                            ))}
                                            {(!ledgerData?.history || ledgerData.history.length === 0) && (
                                                <tr>
                                                    <td colSpan="6" className="px-10 py-20 text-center text-slate-400 font-bold">
                                                        No transaction history found for this supplier.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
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
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Make Payment</h3>
                                <button onClick={() => setShowPaymentModal(false)} className="p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl">
                                    <X className="w-5 h-5 text-slate-400" />
                                </button>
                            </div>

                            <div className="p-8 space-y-6">
                                <div className="space-y-1 text-center pb-6 border-b border-slate-50">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Paying To</p>
                                    <p className="text-2xl font-black text-slate-800">{ledgerData?.supplier?.company}</p>
                                    <div className="mt-2 inline-block bg-orange-50 text-orange-600 px-4 py-1.5 rounded-2xl text-[10px] font-black uppercase tracking-wider">
                                        Due Balance: PKR {ledgerData?.supplier?.outstandingBalance?.toLocaleString()}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Payment Amount</label>
                                        <div className="relative">
                                            <Banknote className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                                            <input
                                                type="number"
                                                value={paymentData.amount}
                                                onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                                                placeholder="0.00"
                                                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-600 font-black text-lg"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Paid To (Agent)</label>
                                        <div className="relative">
                                            <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                                            <input
                                                type="text"
                                                value={paymentData.paidTo}
                                                onChange={(e) => setPaymentData({ ...paymentData, paidTo: e.target.value })}
                                                placeholder="Person name"
                                                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-600 font-bold"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2 text-xs font-black text-slate-500 uppercase flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                                    {['cash', 'card', 'bank', 'check'].map(m => (
                                        <button
                                            key={m}
                                            onClick={() => setPaymentData({ ...paymentData, paymentMethod: m })}
                                            className={`px-6 py-3 rounded-2xl whitespace-nowrap transition-all ${paymentData.paymentMethod === m ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-50 text-slate-400'
                                                }`}
                                        >
                                            {m}
                                        </button>
                                    ))}
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Accounting Notes</label>
                                    <textarea
                                        rows="2"
                                        value={paymentData.description}
                                        onChange={(e) => setPaymentData({ ...paymentData, description: e.target.value })}
                                        placeholder="Add transaction details..."
                                        className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-600 font-bold text-sm resize-none"
                                    />
                                </div>

                                <button
                                    onClick={() => paymentMutation.mutate(paymentData)}
                                    disabled={!paymentData.amount || paymentMutation.isPending}
                                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-5 rounded-[2rem] font-black text-xl shadow-2xl shadow-indigo-100 transition-all flex items-center justify-center gap-3"
                                >
                                    {paymentMutation.isPending ? 'Processing...' : (
                                        <>
                                            Complete Payment
                                            <CheckCircle2 className="w-6 h-6" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default SupplierLedger;
