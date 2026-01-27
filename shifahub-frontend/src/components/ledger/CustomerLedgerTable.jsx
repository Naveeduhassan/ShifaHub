import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Banknote,
    Calendar,
    FileText,
    CheckCircle2,
    Printer,
    Download,
    Trash2,
    ExternalLink,
    X,
    User,
    Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, isValid } from 'date-fns';
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import Button from '../ui/Button';
import Input from '../ui/Input';

const CustomerLedgerTable = ({ customerId }) => {
    const queryClient = useQueryClient();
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

    // Fetch Ledger Data
    const { data: ledgerData, isLoading } = useQuery({
        queryKey: ['ledger', customerId],
        queryFn: async () => {
            if (!customerId) return null;
            const response = await api.get(`/ledger/customer/${customerId}`);
            return response.data;
        },
        enabled: !!customerId
    });

    // Record Payment Mutation
    const paymentMutation = useMutation({
        mutationFn: (data) => api.post('/ledger/customer/payment', { ...data, customerId }),
        onSuccess: (response) => {
            queryClient.invalidateQueries({ queryKey: ['ledger', customerId] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            setShowPaymentModal(false);

            toast.success('Payment recorded successfully');

            // Pro Feature: Auto-show print option or just print
            if (window.confirm('Do you want to print the receipt now?')) {
                handlePrintReceipt(response.data.ledgerEntry);
            }

            setPaymentData({
                amount: '',
                paymentMethod: 'cash',
                receivedBy: '',
                description: '',
                date: format(new Date(), 'yyyy-MM-dd')
            });
        },
        onError: (error) => {
            toast.error(error.response?.data?.msg || 'Failed to record payment. Please try again.');
        }
    });

    // Delete Entry Mutation
    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/ledger/customer/entry/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['ledger', customerId] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            toast.success('Entry reverted successfully');
        }
    });

    const handlePrintReceipt = (receipt) => {
        const doc = new jsPDF({
            unit: 'mm',
            format: [80, 150] // POS Terminal Size
        });

        // Professional Styling
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text('SHIFAHUB', 40, 10, { align: 'center' });

        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text('Smart Pharmacy Management System', 40, 14, { align: 'center' });
        doc.line(5, 16, 75, 16);

        // Receipt Info
        doc.setFont('helvetica', 'bold');
        doc.text('PAYMENT RECEIPT', 5, 22);
        doc.setFont('helvetica', 'normal');
        doc.text(`Date: ${format(new Date(receipt.date), 'MMM dd, yyyy hh:mm a')}`, 5, 26);
        doc.text(`RID: ${receipt._id.toString().slice(-6).toUpperCase()}`, 5, 30);

        // Customer Info
        doc.line(5, 34, 75, 34);
        doc.text(`Patient/Customer:`, 5, 38);
        doc.setFont('helvetica', 'bold');
        doc.text(`${ledgerData?.customer?.name || 'Valued Customer'}`, 5, 42);
        doc.setFont('helvetica', 'normal');

        // Payment Details
        doc.setFillColor(245, 245, 245);
        doc.rect(5, 46, 70, 20, 'F');
        doc.setFontSize(10);
        doc.text('Amount Paid:', 10, 53);
        doc.setFont('helvetica', 'bold');
        doc.text(`PKR ${receipt.paidAmount.toLocaleString()}`, 70, 53, { align: 'right' });

        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text('Payment Method:', 10, 60);
        doc.text(`${receipt.paymentMethod.toUpperCase()}`, 70, 60, { align: 'right' });

        // Balance
        doc.line(5, 70, 75, 70);
        doc.text('Remaining Balance:', 5, 75);
        doc.setFont('helvetica', 'bold');
        doc.text(`PKR ${receipt.runningBalance.toLocaleString()}`, 70, 75, { align: 'right' });

        // Staff Info
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.text('Issued By:', 5, 85);
        doc.text(`${receipt.createdBy?.name || 'System Administrator'} (${receipt.createdBy?.employeeId || 'ID-000'})`, 5, 89);

        // Footer
        doc.setFontSize(7);
        doc.setFont('helvetica', 'italic');
        doc.text('Thank you for your payment!', 40, 105, { align: 'center' });
        doc.text('Verify logs at shifahub.com', 40, 109, { align: 'center' });

        doc.autoPrint();
        window.open(doc.output('bloburl'), '_blank');
    };

    const handleRowDelete = (id) => {
        if (window.confirm('Are you sure you want to revert this payment?')) {
            deleteMutation.mutate(id);
        }
    };

    if (!customerId) return null;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">Financial Ledger</h3>
                    <p className="text-slate-400 font-bold text-sm mt-1">
                        Balance: <span className={`${ledgerData?.customer?.outstandingBalance > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                            PKR {ledgerData?.customer?.outstandingBalance?.toLocaleString() || 0}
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
                        className="bg-slate-900 text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10 flex items-center gap-2"
                    >
                        <Banknote className="w-4 h-4" />
                        Record Payment
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50/50 border-b border-slate-100">
                            <tr className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                <th className="px-8 py-5">Date</th>
                                <th className="px-6 py-5">Description</th>
                                <th className="px-6 py-5 text-center">Type</th>
                                <th className="px-6 py-5 text-right">Amount</th>
                                <th className="px-8 py-5 text-right">Balance</th>
                                <th className="px-4 py-5"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {isLoading ? (
                                <tr><td colSpan="6" className="p-10 text-center animate-pulse text-slate-400 font-bold">Loading ledger...</td></tr>
                            ) : ledgerData?.history?.length === 0 ? (
                                <tr><td colSpan="6" className="p-10 text-center text-slate-400 font-bold">No history available</td></tr>
                            ) : (
                                ledgerData?.history?.map((entry) => (
                                    <tr key={entry._id} className="hover:bg-slate-50/50 transition-colors group">
                                        <td className="px-8 py-5">
                                            <p className="text-xs font-black text-slate-900">{format(new Date(entry.date), 'MMM dd, yyyy')}</p>
                                            <p className="text-[10px] text-slate-400 font-bold uppercase">{format(new Date(entry.date), 'hh:mm a')}</p>
                                        </td>
                                        <td className="px-6 py-5">
                                            <p className="text-sm font-bold text-slate-700">{entry.description}</p>
                                            {entry.saleId && (
                                                <button
                                                    onClick={() => setSelectedSale(entry.saleId)}
                                                    className="text-[10px] font-black text-shifa-blue uppercase mt-1 hover:underline flex items-center gap-1"
                                                >
                                                    View Invoice <ExternalLink className="w-2.5 h-2.5" />
                                                </button>
                                            )}
                                        </td>
                                        <td className="px-6 py-5 text-center">
                                            <span className={`px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-widest ${entry.type === 'Sale' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
                                                }`}>
                                                {entry.type}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5 text-right font-black text-sm">
                                            <span className={entry.balance > 0 ? 'text-rose-500' : 'text-emerald-500'}>
                                                {entry.balance > 0 ? '+' : '-'} {Math.abs(entry.balance).toLocaleString()}
                                            </span>
                                        </td>
                                        <td className="px-8 py-5 text-right font-black text-slate-900 text-sm">
                                            PKR {entry.runningBalance?.toLocaleString()}
                                        </td>
                                        <td className="px-4 py-5 text-right flex items-center justify-end gap-1">
                                            {entry.type === 'Payment' && (
                                                <>
                                                    <button
                                                        onClick={() => handlePrintReceipt(entry)}
                                                        className="p-2 text-slate-300 hover:text-shifa-blue hover:bg-blue-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                                        title="Print Receipt"
                                                    >
                                                        <Printer className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleRowDelete(entry._id)}
                                                        className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                                        title="Delete Entry"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </>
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
                                <h3 className="text-xl font-black text-slate-900">Record Payment</h3>
                                <button onClick={() => setShowPaymentModal(false)} className="p-2 hover:bg-slate-50 rounded-xl transition-all">
                                    <X className="w-5 h-5 text-slate-400" />
                                </button>
                            </div>
                            <div className="p-8 space-y-6">
                                <div className="text-center">
                                    <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mb-1">Current Balance</p>
                                    <p className={`text-3xl font-black ${ledgerData?.customer?.outstandingBalance > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                                        PKR {ledgerData?.customer?.outstandingBalance?.toLocaleString() || 0}
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div className="relative">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1 block">Amount</label>
                                        <input
                                            type="number"
                                            value={paymentData.amount}
                                            onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                                            className="w-full pl-4 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-slate-900 font-black text-lg"
                                            placeholder="0.00"
                                        />
                                    </div>
                                    <div className="relative">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1 block">Reference / Received By</label>
                                        <input
                                            type="text"
                                            value={paymentData.receivedBy}
                                            onChange={(e) => setPaymentData({ ...paymentData, receivedBy: e.target.value })}
                                            className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-slate-900 font-bold text-sm"
                                            placeholder="Optional note"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1 block">Method</label>
                                        <div className="flex gap-2">
                                            {['cash', 'card', 'online'].map(m => (
                                                <button
                                                    key={m}
                                                    onClick={() => setPaymentData({ ...paymentData, paymentMethod: m })}
                                                    className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${paymentData.paymentMethod === m ? 'bg-slate-900 text-white shadow-lg' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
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
                                    className="w-full bg-emerald-500 text-white font-black py-4 rounded-2xl hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {paymentMutation.isPending ? 'Processing...' : (
                                        <>
                                            Confirm Receipt <CheckCircle2 className="w-5 h-5" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Invoice Receipt Modal */}
            <AnimatePresence>
                {selectedSale && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center px-4 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl relative overflow-hidden"
                        >
                            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="text-lg font-black text-slate-900">Invoice Details</h3>
                                <button onClick={() => setSelectedSale(null)} className="p-2 bg-white hover:bg-slate-100 rounded-xl transition-all shadow-sm">
                                    <X className="w-4 h-4 text-slate-400" />
                                </button>
                            </div>
                            <div className="p-6 max-h-[60vh] overflow-y-auto">
                                <div className="text-center mb-6">
                                    <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-3 text-shifa-blue">
                                        <FileText className="w-8 h-8" />
                                    </div>
                                    <p className="text-2xl font-black text-slate-900">#{selectedSale.invoiceNumber}</p>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                                        {selectedSale.createdAt && isValid(new Date(selectedSale.createdAt))
                                            ? format(new Date(selectedSale.createdAt), 'MMM dd, yyyy - hh:mm a')
                                            : 'N/A'}
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    {selectedSale.items?.map((item, i) => (
                                        <div key={i} className="flex justify-between items-center py-2 border-b border-slate-50 last:border-0">
                                            <div>
                                                <p className="text-sm font-black text-slate-800">{item.name}</p>
                                                <p className="text-[10px] font-bold text-slate-400">{item.quantity} x {item.salePrice}</p>
                                            </div>
                                            <p className="text-sm font-black text-slate-900">PKR {item.total}</p>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-xs font-bold text-slate-400 uppercase">Subtotal</span>
                                        <span className="font-black text-slate-900">PKR {selectedSale.total}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-xs font-bold text-slate-400 uppercase">Paid</span>
                                        <span className="font-black text-emerald-600">PKR {selectedSale.paidAmount}</span>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CustomerLedgerTable;
