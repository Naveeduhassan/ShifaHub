import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, RotateCcw, PackageX, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import toast from 'react-hot-toast';

const Returns = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const queryClient = useQueryClient();

    const [invoiceNumber, setInvoiceNumber] = useState('');
    const [fetchedSale, setFetchedSale] = useState(null);
    const [returnItems, setReturnItems] = useState({}); // { itemId: { quantity, condition } }
    const [returnReason, setReturnReason] = useState('Customer Request');
    const [showReturnSuccess, setShowReturnSuccess] = useState(false);
    const [lastReturnId, setLastReturnId] = useState(null);

    // Decode token to get current staff ID
    let currentStaffId = 'OWNER';
    try {
        const token = localStorage.getItem('token');
        if (token) {
            const decoded = JSON.parse(atob(token.split('.')[1]));
            currentStaffId = decoded.employeeId || decoded.name || 'OWNER';
        }
    } catch (e) {
        console.error('Token decode error', e);
    }

    // 1. Search Invoice
    const handleSearch = async (e) => {
        e.preventDefault();
        try {
            // Updated to use search query param as per backend fix
            const res = await api.get('/sale', { params: { search: invoiceNumber } });
            const found = res.data.sales?.find(s => s.invoiceNumber === invoiceNumber);

            if (found) {
                setFetchedSale(found);
                setReturnItems({});
            } else {
                toast.error('Invoice not found');
                setFetchedSale(null);
            }
        } catch (err) {
            toast.error('Error searching invoice');
        }
    };

    // 2. Handle Item Selection
    const handleItemChange = (item, field, value) => {
        setReturnItems(prev => {
            const current = prev[item._id] || {
                medicineId: item.medicineId._id || item.medicineId, // handle populating issues
                name: item.name,
                batchNumber: item.batchNumber,
                quantity: 0,
                condition: 'Resellable'
            };

            const updated = { ...current, [field]: value };

            // Validation
            if (field === 'quantity' && value > item.quantity) {
                updated.quantity = item.quantity; // Cap at sold qty
            }

            if (updated.quantity <= 0) {
                const copy = { ...prev };
                delete copy[item._id];
                return copy;
            }

            return { ...prev, [item._id]: updated };
        });
    };

    // 3. Process Return Mutation
    const returnMutation = useMutation({
        mutationFn: (payload) => api.post('/return', payload),
        onSuccess: (data) => {
            setLastReturnId(data.data.returnId);
            setShowReturnSuccess(true);
            setFetchedSale(null);
            setInvoiceNumber('');
            setReturnItems({});
            queryClient.invalidateQueries(['medicines']);
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Failed to process return');
        }
    });

    const handleSubmit = () => {
        const itemsToReturn = Object.values(returnItems);
        if (itemsToReturn.length === 0) return toast.error('No items selected for return');

        const payload = {
            invoiceNumber: fetchedSale.invoiceNumber,
            items: itemsToReturn,
            reason: returnReason,
            refundMethod: 'Cash' // Defaulting for simplicity
        };

        returnMutation.mutate(payload);
    };

    const downloadReturnReceipt = async () => {
        if (!lastReturnId) return;
        try {
            const response = await api.get(`/return/${lastReturnId}/pdf`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `credit-note-${lastReturnId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
        } catch (err) {
            console.error(err);
            toast.error('Failed to download receipt');
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-6 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <RotateCcw className="text-shifa-blue w-10 h-10" />
                        {isRtl ? 'واپسی کا انتظام' : 'Returns Management'}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1 ml-1">
                        {isRtl ? 'انوائس تلاش کریں اور واپسی پروسیس کریں' : 'Search invoice and process returns'}
                    </p>
                </div>
            </div>

            {/* Search Section */}
            <div className="bg-white p-8 rounded-[2rem] shadow-xl border border-slate-100">
                <form onSubmit={handleSearch} className="flex gap-4 items-end">
                    <div className="flex-1">
                        <Input
                            label={isRtl ? 'انوائس نمبر' : 'Invoice Number'}
                            value={invoiceNumber}
                            onChange={(e) => setInvoiceNumber(e.target.value)}
                            placeholder="INV-123456-78"
                            required
                        />
                    </div>
                    <Button type="submit" className="mb-2">
                        <Search className="w-5 h-5 mr-2" />
                        {isRtl ? 'تلاش کریں' : 'Find Invoice'}
                    </Button>
                </form>
            </div>

            {/* Invoice Details & Return Form */}
            {fetchedSale && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white p-8 rounded-[2rem] shadow-xl border border-slate-100 space-y-6"
                >

                    <div className="flex justify-between border-b border-slate-100 pb-4">
                        <div>
                            <p className="text-slate-500 text-sm">Customer</p>
                            <h3 className="font-bold text-lg">{fetchedSale.customerName}</h3>
                        </div>
                        <div className="text-right">
                            <p className="text-slate-500 text-sm">Sold By</p>
                            <span className="font-mono text-sm bg-slate-100 px-2 py-0.5 rounded">
                                {fetchedSale.salesmanEmployeeId || 'Unknown'}
                            </span>
                        </div>
                    </div>

                    <div className="flex justify-between items-center bg-blue-50 p-3 rounded-xl border border-blue-100 text-blue-800 text-sm">
                        <span className="font-bold">Return Processed By:</span>
                        <span className="font-mono bg-white px-2 py-0.5 rounded border border-blue-200">
                            {/* We display the ID of the current logged in user */}
                            You ({currentStaffId})
                        </span>
                    </div>

                    <div className="space-y-4">
                        <h4 className="font-black text-slate-800">Select Items to Return</h4>
                        {fetchedSale.items.map(item => (
                            <div key={item._id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <div>
                                    <p className="font-bold text-slate-900">{item.name}</p>
                                    <p className="text-xs text-slate-500">Batch: {item.batchNumber} | Sold Qty: {item.quantity}</p>
                                </div>

                                <div className="flex items-center gap-4">
                                    {/* Condition */}
                                    <select
                                        className="bg-white border text-sm rounded-lg p-2"
                                        onChange={(e) => handleItemChange(item, 'condition', e.target.value)}
                                        value={returnItems[item._id]?.condition || 'Resellable'}
                                    >
                                        <option value="Resellable">Resellable (Stock +)</option>
                                        <option value="Damaged">Damaged (Loss)</option>
                                        <option value="Expired">Expired (Loss)</option>
                                    </select>

                                    {/* Quantity Input */}
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold text-slate-400">Return Qty:</span>
                                        <input
                                            type="number"
                                            min="0"
                                            max={item.quantity}
                                            className="w-16 p-2 rounded-lg border text-center font-bold"
                                            value={returnItems[item._id]?.quantity || 0}
                                            onChange={(e) => handleItemChange(item, 'quantity', parseInt(e.target.value))}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="pt-4 border-t border-slate-100">
                        <div className="mb-4">
                            <label className="block text-sm font-bold text-slate-700 mb-1">Return Reason</label>
                            <select
                                className="w-full p-3 bg-slate-50 rounded-xl border-none"
                                value={returnReason}
                                onChange={(e) => setReturnReason(e.target.value)}
                            >
                                <option>Customer Request</option>
                                <option>Wrong Item</option>
                                <option>Expired</option>
                                <option>Side Effect</option>
                                <option>Other</option>
                            </select>
                        </div>

                        <div className="flex justify-end">
                            <Button
                                onClick={handleSubmit}
                                loading={returnMutation.isPending}
                                className="bg-red-500 hover:bg-red-600 text-white"
                            >
                                <RotateCcw className="w-5 h-5 mr-2" />
                                Process Return
                            </Button>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* Return Success Modal */}
            <AnimatePresence>
                {showReturnSuccess && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white w-full max-w-sm rounded-[2rem] shadow-2xl p-8 text-center"
                        >
                            <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                <CheckCircle2 className="text-green-500 w-10 h-10" />
                            </div>
                            <h2 className="text-2xl font-black text-slate-900 mb-2">Return Processed!</h2>
                            <p className="text-slate-500 font-medium mb-8">
                                Returns have been recorded and inventory updated.
                            </p>

                            <div className="space-y-3">
                                <button
                                    onClick={downloadReturnReceipt}
                                    className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
                                >
                                    <ArrowRight className="w-5 h-5" /> Download Receipt
                                </button>
                                <button
                                    onClick={() => setShowReturnSuccess(false)}
                                    className="w-full py-4 bg-slate-100 text-slate-600 rounded-xl font-bold uppercase tracking-widest hover:bg-slate-200 transition-colors"
                                >
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default Returns;
