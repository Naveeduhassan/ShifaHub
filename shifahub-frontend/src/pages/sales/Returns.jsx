// src/pages/sales/Returns.jsx
import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Search,
    RotateCcw,
    PackageX,
    AlertTriangle,
    CheckCircle2,
    ArrowRight,
    History,
    FileText,
    Download,
    User,
    Calendar,
    RefreshCw,
    Printer,
    Zap,
    X
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import toast from 'react-hot-toast';
import BarcodeScanner from '../../components/shared/BarcodeScanner';
import { printRecord } from '../../utils/receiptGenerator';
import { printStandardInvoice } from '../../utils/standardInvoiceGenerator';


const Returns = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const queryClient = useQueryClient();

    const [invoiceNumber, setInvoiceNumber] = useState('');
    const [fetchedSale, setFetchedSale] = useState(null);
    const [returnItems, setReturnItems] = useState({}); // { itemKey: { ... } }
    const [returnReason, setReturnReason] = useState('General Return');
    const [showReturnSuccess, setShowReturnSuccess] = useState(false);
    const [lastReturnId, setLastReturnId] = useState(null);
    const [returnToPrint, setReturnToPrint] = useState(null);
    const [manualRefundAmount, setManualRefundAmount] = useState(''); // Allow overriding refund
    const [returnType, setReturnType] = useState('Cash Return'); // ✅ Added state to fix ReferenceError
    const [showPreview, setShowPreview] = useState(false); // Debugging preview
    const [showScanner, setShowScanner] = useState(false);
    const [itemFilter, setItemFilter] = useState('');


    // Fetch store info for receipt header
    const { data: store } = useQuery({
        queryKey: ['my-store'],
        queryFn: async () => {
            const res = await api.get('/store/me');
            return res.data;
        }
    });

    // Fetch Recent Returns for Audit Log
    const { data: recentReturnsData, isLoading: returnsLoading } = useQuery({
        queryKey: ['recent-returns'],
        queryFn: async () => {
            const res = await api.get('/return');
            return res.data.returns || [];
        }
    });

    // 1. Live Refund Calculation
    const liveRefundTotal = useMemo(() => {
        const items = Object.values(returnItems);
        if (items.length === 0) return 0;

        let subtotal = 0;
        let taxTotal = 0;

        items.forEach(item => {
            const qty = Number(item.quantity) || 0;
            const price = Number(item.unitPrice) || 0;
            const itemGross = qty * price;
            subtotal += itemGross;

            // Pro-rated tax calculation for UI
            const originalTaxRatio = (fetchedSale?.taxAmount || 0) / (fetchedSale?.subtotal || 1);
            taxTotal += itemGross * originalTaxRatio;
        });

        const grossWithTax = subtotal + taxTotal;
        const discountPercent = fetchedSale?.discountPercentage || 0;
        return grossWithTax - (grossWithTax * discountPercent / 100);
    }, [returnItems, fetchedSale]);

    const itemsCount = useMemo(() => Object.keys(returnItems).length, [returnItems]);

    // 2. Search Invoice
    const handleSearch = async (e) => {
        e.preventDefault();
        try {
            const res = await api.get('/sale', { params: { search: invoiceNumber.trim() } });
            const found = res.data.sales?.find(s => s.invoiceNumber === invoiceNumber.trim());

            if (found) {
                setFetchedSale(found);
                setReturnItems({});
                toast.success('Invoice Verified');
                // Auto-focus first quantity input
                setTimeout(() => {
                    const firstInput = document.querySelector('input[placeholder="0"]');
                    firstInput?.focus();
                }, 300);
            } else {
                toast.error('Invoice not found');
                setFetchedSale(null);
            }
        } catch (err) {
            toast.error('Error searching invoice');
        }
    };

    // 3. Handle Item Selection
    const handleItemChange = (item, field, value) => {
        const itemKey = item._id || `${item.medicineId?._id || item.medicineId}-${item.batchNumber}`;

        setReturnItems(prev => {
            const current = prev[itemKey] || {
                medicineId: item.medicineId?._id || item.medicineId,
                name: item.name,
                batchNumber: item.batchNumber,
                quantity: '',
                unitPrice: item.salePrice || 0,
                condition: 'Resellable'
            };

            const updated = { ...current, [field]: value };

            if (field === 'quantity') {
                const numVal = parseInt(value) || 0;
                if (numVal > item.quantity) updated.quantity = item.quantity;
                if (numVal < 0) updated.quantity = 0;
            }

            if (field === 'quantity' && (value === '' || value === 0)) {
                const copy = { ...prev };
                delete copy[itemKey];
                return copy;
            }

            return { ...prev, [itemKey]: updated };
        });
    };

    // 4. Process Return Mutation
    const returnMutation = useMutation({
        mutationFn: (payload) => api.post('/return', payload),
        onSuccess: (data) => {
            setLastReturnId(data.data.returnId);
            setReturnToPrint(data.data.return); // Backend returns the full record
            setShowReturnSuccess(true);
            setFetchedSale(null);
            setInvoiceNumber('');
            setReturnItems({});
            queryClient.invalidateQueries(['medicines']);
            queryClient.invalidateQueries(['recent-returns']);
            toast.success('Return Record Created');
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Return Failed');
        }
    });

    const handleSubmit = () => {
        if (itemsCount === 0) return toast.error('Please select items to return');

        const payload = {
            invoiceNumber: fetchedSale.invoiceNumber,
            items: Object.values(returnItems).map(i => ({
                ...i,
                quantity: parseInt(i.quantity) || 0
            })),
            manualRefundAmount: manualRefundAmount,
            reason: returnReason,
            returnType: returnType, // ✅ Pass Pro Type
            refundMethod: 'Cash'
        };

        returnMutation.mutate(payload);
    };

    const downloadReturnReceipt = async (id) => {
        const targetId = id || lastReturnId;
        if (!targetId) return;
        try {
            const response = await api.get(`/return/${targetId}/pdf`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `credit-note-${targetId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
        } catch (err) {
            toast.error('Download Failed');
        }
    };

    const handleThermalPrint = (ret = null) => {
        const data = ret || returnToPrint;
        if (!data) return toast.error('No data to print');
        printRecord(store, data, 'return');
    };

    const handleStandardPrint = (ret = null) => {
        const data = ret || returnToPrint;
        if (!data) return toast.error('No data to print');
        printStandardInvoice(store, data, 'return');
    };

    return (
        <div className={`space-y-8 ${isRtl ? 'font-urdu' : ''} print:hidden`} dir={isRtl ? 'rtl' : 'ltr'}>
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <RotateCcw className="text-red-500 w-10 h-10" />
                        {isRtl ? 'واپسی آڈٹ' : 'Returns Audit'}
                    </h1>
                    <p className="text-slate-500 font-bold mt-1 ml-1 flex items-center gap-2">
                        <History className="w-4 h-4 text-shifa-blue" />
                        {isRtl ? 'انوائس کی واپسی کا محفوظ نظام' : 'Secure Invoice Return Verification'}
                    </p>
                </div>
            </div>


            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left: Input & Form */}
                <div className="lg:col-span-2 space-y-6">
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100"
                    >
                        <form onSubmit={handleSearch} className="flex gap-4 items-end">
                            <div className="flex-1 relative">
                                <Input
                                    label={isRtl ? 'انوائس نمبر درج کریں' : 'Verify Invoice Number'}
                                    value={invoiceNumber}
                                    onChange={(e) => setInvoiceNumber(e.target.value)}
                                    placeholder="INV-XXXXXX"
                                    required
                                />
                                {store?.receiptSettings?.enableCameraScanner && (
                                    <button
                                        type="button"
                                        onClick={() => setShowScanner(true)}
                                        className={`absolute ${isRtl ? 'left-4' : 'right-4'} top-[50px] p-2 bg-slate-100 text-slate-500 hover:text-shifa-blue rounded-xl transition-all`}
                                        title="Scan QR Code"
                                    >
                                        <Zap className="w-5 h-5" />
                                    </button>
                                )}
                            </div>
                            <Button type="submit" className="mb-2 h-14 px-8 shadow-lg shadow-blue-50">
                                <Search className="w-5 h-5 mr-2" /> {isRtl ? 'چیک کریں' : 'Search'}
                            </Button>

                        </form>
                    </motion.div>

                    <AnimatePresence mode="wait">
                        {fetchedSale ? (
                            <motion.div
                                key="form"
                                initial={{ opacity: 0, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.98 }}
                                className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 space-y-8"
                            >
                                {/* BLOCK RULE: Strict one return session per invoice */}
                                {fetchedSale.returns && fetchedSale.returns.length > 0 && (
                                    <div className="bg-orange-50 border border-orange-100 p-6 rounded-3xl flex items-center gap-4 text-orange-700">
                                        <AlertTriangle className="w-8 h-8 flex-shrink-0" />
                                        <div>
                                            <p className="font-black uppercase text-xs tracking-widest">Duplicate Prevention Active</p>
                                            <p className="text-sm font-bold">This invoice already has return history. Further returns are blocked to prevent systemic errors.</p>
                                        </div>
                                    </div>
                                )}

                                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <p className="text-[10px] font-black text-slate-400 mb-1 uppercase tracking-widest">Customer</p>
                                            <h3 className="text-xl font-black text-slate-900">{fetchedSale.customerName}</h3>
                                            <p className="text-xs text-slate-500 mt-1 font-bold">Inv #: {fetchedSale.invoiceNumber || fetchedSale._id?.slice(-6).toUpperCase()}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black text-slate-400 mb-1 uppercase tracking-widest">Date</p>
                                            <p className="text-sm font-bold text-slate-700">{new Date(fetchedSale.createdAt).toLocaleDateString()}</p>
                                        </div>
                                    </div>

                                    <div className="border-t border-slate-200 pt-4 space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500 font-bold">Subtotal</span>
                                            <span className="font-bold text-slate-700">PKR {fetchedSale.subtotal?.toLocaleString()}</span>
                                        </div>
                                        {fetchedSale.discountAmount > 0 && (
                                            <div className="flex justify-between text-sm text-red-500">
                                                <span className="font-bold">Discount {fetchedSale.discountPercentage > 0 ? `(${fetchedSale.discountPercentage}%)` : ''}</span>
                                                <span className="font-bold">-PKR {fetchedSale.discountAmount?.toLocaleString()}</span>
                                            </div>
                                        )}
                                        <div className="flex justify-between text-lg border-t border-slate-200 pt-2 mt-2">
                                            <span className="font-black text-shifa-blue">PKR {fetchedSale.total?.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between text-lg pt-2 mt-2">
                                            <span className="font-bold text-green-600">Paid</span>
                                            <span className="font-bold text-green-600">PKR {fetchedSale.paidAmount?.toLocaleString()}</span>
                                        </div>

                                        {/* Notes Section - Highlighted if Exists */}
                                        {fetchedSale.notes && (
                                            <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-xl p-3">
                                                <p className="text-[10px] font-black text-yellow-600 uppercase tracking-widest mb-1">Invoice Notes</p>
                                                <p className="text-sm text-yellow-800 font-medium italic">"{fetchedSale.notes}"</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Live Refund Calculator (Moved Inside) */}
                                <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -mr-20 -mt-20 group-hover:scale-110 transition-transform"></div>
                                    <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
                                        <div>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Refund Calculation (Automatic)</p>
                                            <div className="flex items-end gap-2 mb-2">
                                                <span className="text-sm font-black text-red-400 mb-4 font-mono">PKR</span>
                                                <span className="text-6xl font-black tracking-tighter tabular-nums text-white">
                                                    {(manualRefundAmount !== '' ? Number(manualRefundAmount) : liveRefundTotal).toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="flex gap-4 items-center">
                                                <p className="text-xs font-bold text-slate-400">Total Credit/Refund to Customer</p>
                                                {fetchedSale?.discountPercentage > 0 && (
                                                    <span className="text-[10px] text-red-400 font-bold uppercase tracking-tight">Includes {fetchedSale.discountPercentage}% Discount Adjustment</span>
                                                )}
                                                {fetchedSale?.taxAmount > 0 && (
                                                    <span className="text-[10px] text-emerald-500 font-bold uppercase tracking-tight ml-auto">Includes GST Refund</span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex gap-8 border-t md:border-t-0 md:border-l border-white/10 pt-6 md:pt-0 md:pl-8 w-full md:w-auto justify-around md:justify-start">
                                            <div className="text-center md:text-left">
                                                <span className="text-[10px] font-black text-slate-500 uppercase block mb-1">Selected Lines</span>
                                                <span className="font-black bg-white/10 px-3 py-1 rounded-full text-xs">{itemsCount} Items</span>
                                            </div>
                                            <div className="text-center md:text-left">
                                                <span className="text-[10px] font-black text-slate-500 uppercase block mb-1">Audit Status</span>
                                                <span className={`text-[10px] font-black uppercase tracking-widest flex items-center justify-center md:justify-start gap-2 ${itemsCount > 0 ? 'text-green-400' : 'text-amber-400'}`}>
                                                    <div className={`w-2 h-2 rounded-full ${itemsCount > 0 ? 'bg-green-400 animate-pulse' : 'bg-amber-400'}`}></div>
                                                    {itemsCount > 0 ? 'Passed' : 'Pending'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <div className="flex flex-col md:flex-row justify-between items-end gap-4">
                                        <h4 className="text-sm font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                            <PackageX className="w-4 h-4 text-red-500" /> Choose items to return
                                        </h4>
                                        <div className="relative w-full md:w-64">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                                            <input
                                                type="text"
                                                placeholder="Filter medicine..."
                                                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold focus:outline-none focus:ring-1 focus:ring-red-500"
                                                value={itemFilter}
                                                onChange={(e) => setItemFilter(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                        {fetchedSale.items
                                            .filter(item => item.name.toLowerCase().includes(itemFilter.toLowerCase()) || item.batchNumber.toLowerCase().includes(itemFilter.toLowerCase()))
                                            .map((item, idx) => {
                                                const itemKey = item._id || `${item.medicineId?._id || item.medicineId}-${item.batchNumber}`;
                                                const isBlocked = false; // Allowing multiple returns now

                                                return (
                                                    <div key={idx} className={`flex items-center justify-between p-5 rounded-3xl border transition-all ${isBlocked ? 'bg-slate-50 opacity-50 border-slate-100' : 'bg-white border-slate-100 hover:border-red-100'}`}>
                                                        <div className="flex-1">
                                                            <p className="font-black text-slate-900">{item.name}</p>
                                                            <p className="text-[10px] font-bold text-slate-400">Batch: {item.batchNumber} | Sold: {item.quantity}</p>
                                                        </div>
                                                        <div className="flex items-center gap-4">
                                                            {!isBlocked && (
                                                                <>
                                                                    <div className="text-[10px] font-black uppercase text-slate-400 bg-slate-100 px-3 py-1 rounded-lg">
                                                                        Resellable
                                                                    </div>
                                                                    <div className="flex items-center gap-2 bg-slate-100 p-2 rounded-xl border border-slate-200">
                                                                        <span className="text-[9px] font-black text-slate-400 ml-1">QTY</span>
                                                                        <input
                                                                            type="number"
                                                                            className="w-16 bg-white border-none rounded-lg text-center font-black text-slate-900 text-sm py-1 focus:ring-2 focus:ring-red-500"
                                                                            value={returnItems[itemKey]?.quantity ?? ''}
                                                                            onChange={(e) => handleItemChange(item, 'quantity', e.target.value)}
                                                                            placeholder="0"
                                                                        />
                                                                    </div>
                                                                </>
                                                            )}
                                                            {isBlocked && <span className="text-xs font-black text-slate-400">BLOCKED</span>}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-50">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Reason (Optional)</label>
                                            <select
                                                disabled={fetchedSale.returns?.length > 0}
                                                className="w-full p-4 bg-slate-50 rounded-2xl border-none font-bold text-slate-800 disabled:opacity-50"
                                                value={returnReason}
                                                onChange={(e) => setReturnReason(e.target.value)}
                                            >
                                                <option>General Return</option>
                                                <option>Customer Request</option>
                                                <option>Wrong Prescription/Medicine</option>
                                                <option>Damaged Packaging</option>
                                                <option>Short Expiry Concern</option>
                                                <option>Side Effect Reported</option>
                                                <option>Other</option>
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Return Mode</label>
                                            <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
                                                {['Cash Return', 'Store Credit'].map(type => (
                                                    <button
                                                        key={type}
                                                        type="button"
                                                        onClick={() => setReturnType(type)}
                                                        className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${returnType === type ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
                                                    >
                                                        {type}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-end">
                                        <button
                                            onClick={handleSubmit}
                                            disabled={returnMutation.isPending || itemsCount === 0 || fetchedSale.returns?.length > 0}
                                            className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl transition-all transform active:scale-95 ${itemsCount > 0 && !returnMutation.isPending ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
                                        >
                                            {returnMutation.isPending ? <RefreshCw className="w-5 h-5 animate-spin mx-auto" /> : (isRtl ? 'واپسی مکمل کریں' : 'Process Official Return')}
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        ) : (
                            <div className="bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-[2.5rem] p-20 text-center flex flex-col items-center">
                                <FileText className="w-12 h-12 text-slate-300 mb-4" />
                                <h3 className="text-xl font-black text-slate-400 tracking-tighter uppercase">Audit Engine Ready</h3>
                                <p className="text-slate-400 text-sm mt-1">Please enter an invoice ID above to begin auditing line items.</p>
                            </div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Right: History */}
                <div className="space-y-6">

                    <div className="bg-white rounded-[2.5rem] p-8 shadow-xl border border-slate-100 min-h-[400px]">
                        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2 mb-8">
                            <History className="w-4 h-4 text-shifa-blue" /> Store History
                        </h3>
                        <div className="space-y-4 overflow-y-auto max-h-[500px] pr-2 custom-scrollbar">
                            {returnsLoading ? (
                                Array(3).fill(0).map((_, i) => <div key={i} className="h-20 bg-slate-50 rounded-2xl animate-pulse"></div>)
                            ) : (recentReturnsData || []).length === 0 ? (
                                <p className="text-xs font-bold text-slate-400 text-center py-10 italic">No recent returns found.</p>
                            ) : (
                                recentReturnsData.slice(0, 10).map((ret, idx) => (
                                    <div key={idx} className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100 group">
                                        <div className="flex justify-between items-start mb-2">
                                            <span className="text-[11px] font-black text-slate-900">#{ret.originalInvoiceNumber}</span>
                                            <span className="text-[11px] font-black text-red-500">-{(ret.totalRefundAmount || 0).toLocaleString()}</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">By: {ret.returnedByEmployeeId || 'Admin'}</span>
                                            <div className="flex gap-1">
                                                <button
                                                    onClick={() => handleThermalPrint(ret)}
                                                    className="p-2 hover:bg-slate-900 hover:text-white rounded-lg transition-all text-slate-400"
                                                    title="Thermal Print"
                                                >
                                                    <Printer className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleStandardPrint(ret)}
                                                    className="p-2 hover:bg-blue-600 hover:text-white rounded-lg transition-all text-blue-500 font-black text-[9px]"
                                                    title="Mall Style Credit Note"
                                                >
                                                    MALL
                                                </button>
                                                <button
                                                    onClick={() => downloadReturnReceipt(ret._id)}
                                                    className="p-2 hover:bg-slate-900 hover:text-white rounded-lg transition-all text-slate-400"
                                                    title="Download PDF"
                                                >
                                                    <Download className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <AnimatePresence>
                {showReturnSuccess && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md print:hidden">
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white w-full max-w-sm rounded-[3rem] shadow-2xl p-10 text-center">
                            <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6"><CheckCircle2 className="text-green-500 w-10 h-10" /></div>
                            <h2 className="text-3xl font-black text-slate-900 mb-2">Audit Success</h2>
                            <p className="text-slate-500 font-bold mb-8 italic text-sm">Refund recorded for audit reference.</p>
                            <div className="space-y-4">
                                <Button onClick={() => handleThermalPrint()} className="w-full py-4 bg-slate-900 hover:bg-black border-none text-xs font-black">
                                    <Printer className="w-5 h-5 mr-1" /> PRINT THERMAL RECEIPT
                                </Button>
                                <Button onClick={() => handleStandardPrint()} className="w-full py-4 bg-blue-600 hover:bg-blue-700 border-none text-xs font-black">
                                    <FileText className="w-5 h-5 mr-1" /> PRINT MALL CREDIT NOTE
                                </Button>
                                <Button onClick={() => downloadReturnReceipt()} className="w-full py-4 bg-slate-100 text-slate-600 hover:bg-slate-200 border-none text-xs font-bold">
                                    <Download className="w-5 h-5 mr-1" /> DOWNLOAD PDF
                                </Button>
                                <Button onClick={() => setShowPreview(!showPreview)} className="w-full py-4 bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600 border-none text-xs">
                                    {showPreview ? 'Hide Preview' : 'Preview Receipt (Debug)'}
                                </Button>
                                <Button onClick={() => setShowReturnSuccess(false)} variant="secondary" className="w-full py-4 text-xs font-black uppercase tracking-widest border-none">Dismiss</Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Hidden UI sections no longer needed for thermal-print due to iframe usage */}
            {
                showScanner && (
                    <BarcodeScanner
                        onScan={(text) => {
                            setInvoiceNumber(text.replace('INV-', ''));
                            // Automatically trigger search
                            setTimeout(() => {
                                const btn = document.querySelector('button[type="submit"]');
                                btn?.click();
                            }, 100);
                        }}
                        onClose={() => setShowScanner(false)}
                        isRtl={isRtl}
                    />
                )
            }
        </div >
    );
};

export default Returns;

