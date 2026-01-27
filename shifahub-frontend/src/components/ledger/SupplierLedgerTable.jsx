import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Banknote,
    Calendar,
    CheckCircle2,
    Printer,
    Package,
    X,
    User,
    TrendingDown,
    Truck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, isValid } from 'date-fns';
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const SupplierLedgerTable = ({ supplierId }) => {
    const queryClient = useQueryClient();
    const [showPaymentModal, setShowPaymentModal] = useState(false);

    // Payment Form State
    const [paymentData, setPaymentData] = useState({
        amount: '',
        paymentMethod: 'cash',
        paidTo: '',
        description: '',
        date: format(new Date(), 'yyyy-MM-dd')
    });

    // Fetch Ledger Data
    const { data: ledgerData, isLoading } = useQuery({
        queryKey: ['supplierLedger', supplierId],
        queryFn: async () => {
            if (!supplierId) return null;
            const response = await api.get(`/ledger/supplier/${supplierId}`);
            return response.data;
        },
        enabled: !!supplierId
    });

    // Record Payment Mutation
    const paymentMutation = useMutation({
        mutationFn: (data) => api.post('/ledger/supplier/payment', { ...data, supplierId }),
        onSuccess: (response) => {
            queryClient.invalidateQueries({ queryKey: ['supplierLedger', supplierId] });
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
            setShowPaymentModal(false);

            toast.success('Payment recorded successfully');

            if (window.confirm('Do you want to print the receipt?')) {
                handlePrintReceipt(response.data.ledgerEntry);
            }

            setPaymentData({
                amount: '',
                paymentMethod: 'cash',
                paidTo: '',
                description: '',
                date: format(new Date(), 'yyyy-MM-dd')
            });
        },
        onError: (error) => {
            toast.error(error.response?.data?.msg || 'Failed to record payment');
        }
    });

    const handlePrintReceipt = (receipt) => {
        const doc = new jsPDF({
            unit: 'mm',
            format: [80, 150]
        });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text('SHIFAHUB', 40, 10, { align: 'center' });

        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text('Pharmacy Supply Management', 40, 14, { align: 'center' });
        doc.line(5, 16, 75, 16);

        doc.setFont('helvetica', 'bold');
        doc.text('SUPPLIER PAYMENT ADVICE', 5, 22);
        doc.setFont('helvetica', 'normal');
        doc.text(`Date: ${format(new Date(receipt.date), 'MMM dd, yyyy hh:mm a')}`, 5, 26);
        doc.text(`RID: ${receipt._id.toString().slice(-6).toUpperCase()}`, 5, 30);

        doc.line(5, 34, 75, 34);
        doc.text(`Supplier:`, 5, 38);
        doc.setFont('helvetica', 'bold');
        doc.text(`${ledgerData?.supplier?.name || 'Authorized Supplier'}`, 5, 42);

        doc.setFillColor(245, 245, 245);
        doc.rect(5, 46, 70, 20, 'F');
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text('Amount Paid:', 10, 53);
        doc.setFont('helvetica', 'bold');
        doc.text(`PKR ${receipt.paidAmount.toLocaleString()}`, 70, 53, { align: 'right' });

        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text('Method:', 10, 60);
        doc.text(`${receipt.paymentMethod.toUpperCase()}`, 70, 60, { align: 'right' });

        doc.line(5, 70, 75, 70);
        doc.text('Current Outstanding:', 5, 75);
        doc.setFont('helvetica', 'bold');
        doc.text(`PKR ${receipt.runningBalance.toLocaleString()}`, 70, 75, { align: 'right' });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.text('Processed By:', 5, 85);
        doc.text(`${receipt.createdBy?.name || 'Manager'} (${receipt.createdBy?.employeeId || 'SYS'})`, 5, 89);
        doc.text('Paid To:', 5, 93);
        doc.text(`${receipt.paidTo || 'N/A'}`, 25, 93);

        doc.setFontSize(7);
        doc.setFont('helvetica', 'italic');
        doc.text('Computer Generated Payment Advice', 40, 105, { align: 'center' });

        doc.autoPrint();
        window.open(doc.output('bloburl'), '_blank');
    };

    if (!supplierId) return null;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">Ledger & Payments</h3>
                    <p className="text-slate-400 font-bold text-sm mt-1">
                        Payable: <span className="text-orange-600">
                            PKR {ledgerData?.supplier?.outstandingBalance?.toLocaleString() || 0}
                        </span>
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => window.print()}
                        className="p-3 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors text-slate-500 border border-slate-200"
                    >
                        <Printer className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => setShowPaymentModal(true)}
                        className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2"
                    >
                        <Banknote className="w-4 h-4" />
                        Pay Supplier
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50/50 border-b border-slate-100">
                            <tr className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                <th className="px-8 py-5">Date</th>
                                <th className="px-6 py-5">Details</th>
                                <th className="px-6 py-5 text-center">Type</th>
                                <th className="px-6 py-5 text-right">Debit (Paid)</th>
                                <th className="px-6 py-5 text-right">Credit (Purchased)</th>
                                <th className="px-8 py-5 text-right">Balance</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {isLoading ? (
                                <tr><td colSpan="6" className="p-10 text-center animate-pulse text-slate-400 font-bold">Loading ledger...</td></tr>
                            ) : ledgerData?.history?.length === 0 ? (
                                <tr><td colSpan="6" className="p-10 text-center text-slate-400 font-bold">No history available</td></tr>
                            ) : (
                                ledgerData?.history?.map((entry) => (
                                    <tr key={entry._id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-8 py-5">
                                            <p className="text-xs font-black text-slate-900">
                                                {isValid(new Date(entry.date)) ? format(new Date(entry.date), 'MMM dd, yyyy') : 'N/A'}
                                            </p>
                                        </td>
                                        <td className="px-6 py-5 text-xs font-bold text-slate-700">
                                            {entry.description}
                                        </td>
                                        <td className="px-6 py-5 text-center">
                                            <div className="flex items-center justify-center gap-1.5">
                                                {entry.type === 'Purchase' ? <Package className="w-3.5 h-3.5 text-indigo-500" /> : <Banknote className="w-3.5 h-3.5 text-emerald-500" />}
                                                <span className={`text-[9px] font-black uppercase tracking-widest ${entry.type === 'Purchase' ? 'text-indigo-500' : 'text-emerald-500'
                                                    }`}>
                                                    {entry.type}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 text-right font-black text-xs text-emerald-600">
                                            {entry.paidAmount > 0 ? `PKR ${entry.paidAmount.toLocaleString()}` : '-'}
                                        </td>
                                        <td className="px-6 py-5 text-right font-black text-xs text-indigo-600">
                                            {entry.type === 'Purchase' ? `PKR ${entry.totalAmount.toLocaleString()}` : '-'}
                                        </td>
                                        <td className="px-8 py-5 text-right font-black text-sm text-slate-900 flex items-center justify-end gap-2">
                                            <span>PKR {entry.runningBalance?.toLocaleString()}</span>
                                            {entry.type === 'Payment' && (
                                                <button
                                                    onClick={() => handlePrintReceipt(entry)}
                                                    className="p-2 text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                                    title="Print Receipt"
                                                >
                                                    <Printer className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Payment Modal */}
            <AnimatePresence>
                {showPaymentModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden"
                        >
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                                <h3 className="text-xl font-black text-slate-900">Make Payment</h3>
                                <button onClick={() => setShowPaymentModal(false)} className="p-2 hover:bg-slate-50 rounded-xl transition-all">
                                    <X className="w-5 h-5 text-slate-400" />
                                </button>
                            </div>
                            <div className="p-8 space-y-6">
                                <div className="text-center">
                                    <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mb-1">Total Payable Due</p>
                                    <p className="text-3xl font-black text-orange-600">
                                        PKR {ledgerData?.supplier?.outstandingBalance?.toLocaleString() || 0}
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div className="relative">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1 block">Payment Amount</label>
                                        <input
                                            type="number"
                                            value={paymentData.amount}
                                            onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                                            className="w-full pl-4 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-600 font-black text-lg"
                                            placeholder="0.00"
                                        />
                                    </div>
                                    <div className="relative">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1 block">Paid To (Agent Name)</label>
                                        <input
                                            type="text"
                                            value={paymentData.paidTo}
                                            onChange={(e) => setPaymentData({ ...paymentData, paidTo: e.target.value })}
                                            className="w-full pl-4 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-600 font-bold text-sm"
                                            placeholder="Optional"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1 block">Method</label>
                                        <div className="flex gap-2 overflow-x-auto pb-1">
                                            {['cash', 'card', 'bank', 'check'].map(m => (
                                                <button
                                                    key={m}
                                                    onClick={() => setPaymentData({ ...paymentData, paymentMethod: m })}
                                                    className={`flex-1 py-3 px-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${paymentData.paymentMethod === m ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                                                        }`}
                                                >
                                                    {m}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <button
                                    onClick={() => paymentMutation.mutate(paymentData)}
                                    disabled={!paymentData.amount || paymentMutation.isPending}
                                    className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {paymentMutation.isPending ? 'Processing...' : (
                                        <>
                                            Complete Payment <CheckCircle2 className="w-5 h-5" />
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

export default SupplierLedgerTable;
