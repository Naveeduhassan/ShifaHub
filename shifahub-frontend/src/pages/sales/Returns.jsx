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
        return items.reduce((sum, item) => {
            const qty = Number(item.quantity) || 0;
            const price = Number(item.unitPrice) || 0;
            return sum + (qty * price);
        }, 0);
    }, [returnItems]);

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
        if (!data) {
            console.error('No return data available for printing');
            toast.error('No return data available');
            return;
        }
        console.log('Printing return data:', data);
        setReturnToPrint(data);
        // Use requestAnimationFrame to ensure state update completes before print
        requestAnimationFrame(() => {
            setTimeout(() => window.print(), 500);
        });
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
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Live Refund Calculator</p>
                                            <div className="flex items-end gap-2 mb-2">
                                                <span className="text-sm font-black text-red-400 mb-4 font-mono">PKR</span>
                                                <input
                                                    type="number"
                                                    className="text-6xl font-black tracking-tighter tabular-nums bg-transparent border-b-2 border-white/20 focus:border-white focus:outline-none w-full md:w-auto text-white placeholder-slate-600 appearance-none"
                                                    value={manualRefundAmount}
                                                    onChange={(e) => setManualRefundAmount(e.target.value)}
                                                    placeholder={liveRefundTotal || "0"}
                                                    style={{ MozAppearance: 'textfield' }}
                                                />
                                            </div>
                                            <div className="flex gap-4 items-center">
                                                <p className="text-xs font-bold text-slate-400">Total Refund Amount</p>
                                                {manualRefundAmount !== '' && (
                                                    <button onClick={() => setManualRefundAmount('')} className="text-[10px] text-red-400 hover:text-red-300 font-bold uppercase tracking-wider">Reset to Auto</button>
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

                                <div className="space-y-4">
                                    <h4 className="text-sm font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                        <PackageX className="w-4 h-4 text-red-500" /> Choose items to return
                                    </h4>
                                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                        {fetchedSale.items.map((item, idx) => {
                                            const itemKey = item._id || `${item.medicineId?._id || item.medicineId}-${item.batchNumber}`;
                                            const isBlocked = fetchedSale.returns?.length > 0;

                                            return (
                                                <div key={idx} className={`flex items-center justify-between p-5 rounded-3xl border transition-all ${isBlocked ? 'bg-slate-50 opacity-50 border-slate-100' : 'bg-white border-slate-100 hover:border-red-100'}`}>
                                                    <div className="flex-1">
                                                        <p className="font-black text-slate-900">{item.name}</p>
                                                        <p className="text-[10px] font-bold text-slate-400">Batch: {item.batchNumber} | Sold: {item.quantity}</p>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        {!isBlocked && (
                                                            <>
                                                                <select
                                                                    className="bg-slate-50 border-none rounded-xl px-4 py-2 text-xs font-black uppercase text-slate-600 focus:ring-0"
                                                                    value={returnItems[itemKey]?.condition || 'Resellable'}
                                                                    onChange={(e) => handleItemChange(item, 'condition', e.target.value)}
                                                                >
                                                                    <option value="Resellable">Resellable</option>
                                                                    <option value="Damaged">Damaged</option>
                                                                    <option value="Expired">Expired</option>
                                                                </select>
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
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Return Mode (Financial)</label>
                                        <select
                                            disabled={fetchedSale.returns?.length > 0}
                                            className="w-full p-4 bg-slate-50 rounded-2xl border-none font-bold text-slate-800 disabled:opacity-50"
                                            value={returnType}
                                            onChange={(e) => setReturnType(e.target.value)}
                                        >
                                            <option value="Cash Return">Cash Return (Refund)</option>
                                            <option value="Adjust in Next Purchase">Adjust in Next Purchase (Credit)</option>
                                            <option value="Store Credit">Store Credit (Udhar Adjust)</option>
                                        </select>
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
                                <Button onClick={() => handleThermalPrint()} className="w-full py-4 bg-shifa-green hover:bg-green-600 border-none">
                                    <Printer className="w-5 h-5 mr-1" /> Instant Thermal Receipt
                                </Button>
                                <Button onClick={() => downloadReturnReceipt()} className="w-full py-4 bg-slate-100 text-slate-600 hover:bg-slate-200 border-none">
                                    <Download className="w-5 h-5 mr-1" /> Download Credit Note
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

            <div id="thermal-credit-note" className={`${showPreview ? 'block' : 'hidden'} print:block`}>
                <div style={{ textAlign: 'center', marginBottom: '2mm' }}>
                    {store?.logoUrl && store?.receiptSettings?.showLogo && (
                        <div style={{ marginBottom: '2mm' }}>
                            <img
                                src={`${api.defaults.baseURL.replace('/api', '')}${store.logoUrl}`}
                                alt="logo"
                                loading="eager"
                                style={{ width: '25mm', height: 'auto', maxHeight: '15mm', objectFit: 'contain' }}
                            />
                        </div>
                    )}
                    <h2 style={{ fontSize: '12pt', fontWeight: 'bold', margin: '0 0 1pt 0' }}>{store?.name || 'SHIFA HUB PHARMACY'}</h2>
                    <p style={{ fontSize: '7.5pt', margin: '0' }}>{store?.address || 'Main Bazar Timergara'}</p>
                    <p style={{ fontSize: '7.5pt', margin: '0' }}>Phone: {store?.phone || '-'}</p>
                    <p style={{ fontSize: '7pt', margin: '0', opacity: 0.8 }}>DL: {store?.licenseNumber || 'Pending'} | NTN: {store?.ntn || '-'}</p>
                    <div style={{ borderBottom: '1px dashed black', margin: '2mm 0' }}></div>
                    <h3 style={{ fontSize: '9pt', fontWeight: 'bold', margin: '1mm 0' }}>*** RETURN INVOICE ***</h3>
                </div>

                <div style={{ fontSize: '8.5pt', marginBottom: '4mm' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Return Invoice No:</span>
                        <span>R-{returnToPrint?._id?.toString().slice(-6).toUpperCase()}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Original Sale Invoice:</span>
                        <span>S-{returnToPrint?.originalInvoiceNumber}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Date:</span>
                        <span>{new Date(returnToPrint?.createdAt || Date.now()).toLocaleDateString()}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Time:</span>
                        <span>{new Date(returnToPrint?.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div style={{ borderBottom: '1px solid #ddd', margin: '1mm 0' }}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Customer Name:</span>
                        <span>{returnToPrint?.customerName || 'Guest'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Phone:</span>
                        <span>{returnToPrint?.customerPhone || '03XX-XXXXXXX'}</span>
                    </div>
                    <div style={{ borderBottom: '1px solid #ddd', margin: '1mm 0' }}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Handled By:</span>
                        <span>{returnToPrint?.returnedByStaffName || 'Admin'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Staff ID:</span>
                        <span>{returnToPrint?.returnedByEmployeeId || 'OWNER'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Role:</span>
                        <span>{returnToPrint?.returnedByStaffRole || 'Manager'}</span>
                    </div>
                </div>

                <table style={{ width: '100%', fontSize: '8pt', borderCollapse: 'collapse', marginBottom: '4mm' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid black' }}>
                            <th style={{ textAlign: 'left', padding: '1mm 0' }}>Medicine</th>
                            <th style={{ textAlign: 'center' }}>Batch</th>
                            <th style={{ textAlign: 'center' }}>Qty</th>
                            <th style={{ textAlign: 'right' }}>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {returnToPrint?.items?.map((item, idx) => (
                            <tr key={idx}>
                                <td style={{ padding: '1mm 0' }}>
                                    {item.name}<br />
                                    <span style={{ fontSize: '7pt', color: '#666' }}>Exp: {item.expiryDate ? new Date(item.expiryDate).toLocaleDateString('en-GB', { month: '2-digit', year: 'numeric' }) : '-'}</span>
                                </td>
                                <td style={{ textAlign: 'center' }}>{item.batchNumber}</td>
                                <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                                <td style={{ textAlign: 'right' }}>{item.subtotal?.toLocaleString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div style={{ borderTop: '1px dashed black', paddingTop: '2mm' }}>
                    {/* Financial Summary (Exact User Request) */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9pt', marginBottom: '1mm' }}>
                        <span>Sub Total:</span>
                        <span>{returnToPrint?.items?.reduce((acc, i) => acc + i.subtotal, 0).toLocaleString()}</span>
                    </div>
                    {returnToPrint?.originalDiscount > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9pt', marginBottom: '1mm' }}>
                            <span>Discount ({returnToPrint?.originalDiscountPercentage?.toFixed(2) || '0.00'}%):</span>
                            <span>-{((returnToPrint?.items?.reduce((acc, i) => acc + i.subtotal, 0) || 0) * (returnToPrint?.originalDiscountPercentage || 0) / 100).toLocaleString()}</span>
                        </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9pt', marginBottom: '1mm' }}>
                        <span>Tax Returned:</span>
                        <span>0</span>
                    </div>
                    <div style={{ borderBottom: '1px solid black', margin: '1mm 0' }}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11pt', fontWeight: 'bold' }}>
                        <span>Total Return:</span>
                        <span>PKR {returnToPrint?.calculatedRefundAmount?.toLocaleString()}</span>
                    </div>

                    {/* New Balance Due calculation for Thermal */}
                    {(() => {
                        const prevBalance = Math.max(0, (returnToPrint?.originalTotal || 0) - (returnToPrint?.originalPaidAmount || 0));
                        const diff = (returnToPrint?.calculatedRefundAmount || 0) - (returnToPrint?.totalRefundAmount || 0);
                        const newBalance = Math.max(0, prevBalance - diff);
                        if (newBalance > 0) {
                            return (
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10pt', fontWeight: 'bold', color: 'red', marginTop: '2mm' }}>
                                    <span>New Balance Due:</span>
                                    <span>PKR {newBalance.toLocaleString()}</span>
                                </div>
                            );
                        }
                        return null;
                    })()}

                    {/* Return Mode (Step 8) */}
                    <div style={{ marginTop: '4mm', fontSize: '8.5pt' }}>
                        <p style={{ fontWeight: 'bold', marginBottom: '1mm' }}>Return Type:</p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1mm' }}>
                            <div>[{returnToPrint?.returnType === 'Cash Return' ? 'X' : ' '}] Cash Returned</div>
                            <div>[{returnToPrint?.returnType === 'Adjust in Next Purchase' ? 'X' : ' '}] Adjust in Next Purchase</div>
                            <div>[{returnToPrint?.returnType === 'Store Credit' ? 'X' : ' '}] Store Credit</div>
                        </div>
                    </div>

                    {/* Return Reason (Step 9) */}
                    <div style={{ marginTop: '4mm', fontSize: '8.5pt' }}>
                        <b>Return Reason:</b> {returnToPrint?.reason || 'Not Specified'}
                    </div>

                    {/* Footer */}
                    <div style={{ textAlign: 'center', marginTop: '4mm', fontSize: '7.5pt', borderTop: '0.2mm solid black', paddingTop: '1.5mm' }}>
                        {store?.receiptSettings?.showFooterMessage && store?.receiptSettings?.footerMessage ? (
                            <p style={{ margin: '0 0 1mm 0', fontWeight: 'bold', whiteSpace: 'pre-line' }}>{store.receiptSettings.footerMessage}</p>
                        ) : (
                            <p style={{ margin: '0 0 1mm 0', fontWeight: 'bold' }}>Thank You for Your Trust</p>
                        )}
                        <p style={{ margin: '0', fontSize: '6pt' }}>Powered by ShifaHub</p>
                    </div>
                </div>
            </div>
            {showScanner && (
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
            )}
        </div>
    );
};

export default Returns;

