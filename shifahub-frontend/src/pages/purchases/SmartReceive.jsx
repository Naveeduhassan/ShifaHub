// src/pages/purchases/SmartReceive.jsx
import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Truck, FileText, Calendar, AlertTriangle, X, Save, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import InvoiceGrid from '../../components/purchases/InvoiceGrid';

const SmartReceive = () => {
    const { t, i18n } = useTranslation();
    const queryClient = useQueryClient();
    const isRtl = i18n.language === 'ur';

    // Invoice Header State
    const [supplierId, setSupplierId] = useState('');
    const [supplierName, setSupplierName] = useState('');
    const [invoiceNumber, setInvoiceNumber] = useState('');
    const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
    const [gridEnabled, setGridEnabled] = useState(false);
    const [duplicateWarning, setDuplicateWarning] = useState(null);
    const [showDuplicateConfirm, setShowDuplicateConfirm] = useState(false);
    const [invoiceItems, setInvoiceItems] = useState([]);
    const [totalAmount, setTotalAmount] = useState(0);

    // Fetch suppliers
    const { data: suppliers = [] } = useQuery({
        queryKey: ['suppliers'],
        queryFn: async () => {
            const res = await api.get('/supplier');
            return res.data.suppliers || [];
        }
    });

    // Finalize invoice mutation
    const finalizeMutation = useMutation({
        mutationFn: async (invoiceData) => {
            const res = await api.post('/medicine/finalize-invoice', invoiceData);
            return res.data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries(['medicines']);
            toast.success(`Invoice finalized! ${data.summary.newMedicinesCreated} new medicines, ${data.summary.batchesInjected} batches added`);
            // Reset form
            setSupplierId('');
            setSupplierName('');
            setInvoiceNumber('');
            setInvoiceDate(new Date().toISOString().split('T')[0]);
            setInvoiceItems([]);
            setTotalAmount(0);
            setGridEnabled(false);
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Failed to finalize invoice');
        }
    });

    // Handle finalize invoice
    const handleFinalizeInvoice = () => {
        if (invoiceItems.length === 0) {
            toast.error('Please add at least one item');
            return;
        }

        finalizeMutation.mutate({
            supplierId,
            supplierName,
            invoiceNumber,
            invoiceDate,
            items: invoiceItems
        });
    };

    // Check for duplicate invoice
    const checkDuplicateInvoice = async (suppId, invNum) => {
        if (!suppId || !invNum) return;
        
        try {
            const res = await api.get('/medicine/check-duplicate-invoice', {
                params: { supplierId: suppId, invoiceNumber: invNum }
            });
            
            if (res.data.exists) {
                setDuplicateWarning({
                    exists: true,
                    date: res.data.date,
                    invoiceNumber: invNum
                });
                setShowDuplicateConfirm(true);
                setGridEnabled(false);
            } else {
                setDuplicateWarning(null);
                setShowDuplicateConfirm(false);
            }
        } catch (err) {
            console.error('Error checking duplicate invoice:', err);
        }
    };

    // Enable grid when supplier and invoice number are provided
    useEffect(() => {
        if (supplierId && invoiceNumber) {
            checkDuplicateInvoice(supplierId, invoiceNumber);
        }
        setGridEnabled(!!supplierId && !!invoiceNumber && !showDuplicateConfirm);
    }, [supplierId, invoiceNumber, showDuplicateConfirm]);

    // Handle supplier selection
    const handleSupplierChange = (e) => {
        const selectedId = e.target.value;
        setSupplierId(selectedId);
        const supplier = suppliers.find(s => s._id === selectedId);
        setSupplierName(supplier?.company || '');
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-8 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Truck className="text-shifa-blue w-10 h-10" />
                        Smart Receive
                    </h1>
                    <p className="text-slate-500 font-medium mt-1 ml-1">
                        Process purchase invoices with intelligent item lookup
                    </p>
                </div>
            </div>

            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm shadow-slate-200/50 p-8">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-6">
                    <div className="p-2 bg-shifa-blue/10 rounded-xl text-shifa-blue">
                        <FileText className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-black text-slate-900 tracking-tight">Invoice Header</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
                            Supplier *
                        </label>
                        <select
                            value={supplierId}
                            onChange={handleSupplierChange}
                            required
                            className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 focus:ring-4 focus:ring-shifa-blue/5 transition-all font-bold appearance-none"
                        >
                            <option value="">Select Supplier</option>
                            {suppliers.map(supplier => (
                                <option key={supplier._id} value={supplier._id}>
                                    {supplier.company}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
                            Invoice Number *
                        </label>
                        <input
                            type="text"
                            value={invoiceNumber}
                            onChange={(e) => setInvoiceNumber(e.target.value)}
                            placeholder="INV-2024-001"
                            maxLength={50}
                            required
                            className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 focus:ring-4 focus:ring-shifa-blue/5 transition-all font-bold"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
                            Invoice Date
                        </label>
                        <div className="relative">
                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input
                                type="date"
                                value={invoiceDate}
                                onChange={(e) => setInvoiceDate(e.target.value)}
                                className="w-full pl-12 pr-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 focus:ring-4 focus:ring-shifa-blue/5 transition-all font-bold"
                            />
                        </div>
                    </div>
                </div>

                {supplierName && invoiceNumber && !duplicateWarning && (
                    <div className="mt-6 p-4 bg-shifa-green/10 border border-shifa-green/20 rounded-2xl">
                        <p className="text-sm font-bold text-slate-700">
                            Invoice: <span className="text-shifa-green">{invoiceNumber}</span> from{' '}
                            <span className="text-shifa-green">{supplierName}</span>
                        </p>
                    </div>
                )}
            </div>

            {/* Duplicate Invoice Warning */}
            <AnimatePresence>
                {showDuplicateConfirm && duplicateWarning && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="bg-amber-50 border-2 border-amber-200 rounded-[2.5rem] p-8"
                    >
                        <div className="flex items-start gap-4">
                            <div className="p-3 bg-amber-100 rounded-2xl">
                                <AlertTriangle className="w-6 h-6 text-amber-600" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-lg font-black text-amber-900 mb-2">Duplicate Invoice Detected</h3>
                                <p className="text-amber-800 font-medium mb-4">
                                    Invoice <span className="font-bold">{duplicateWarning.invoiceNumber}</span> already exists 
                                    for this supplier on <span className="font-bold">{new Date(duplicateWarning.date).toLocaleDateString()}</span>.
                                </p>
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => {
                                            setShowDuplicateConfirm(false);
                                            setGridEnabled(true);
                                            toast.success('Proceeding with duplicate invoice');
                                        }}
                                        className="px-6 py-3 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 transition-colors"
                                    >
                                        Process Anyway
                                    </button>
                                    <button
                                        onClick={() => {
                                            setInvoiceNumber('');
                                            setShowDuplicateConfirm(false);
                                            setDuplicateWarning(null);
                                        }}
                                        className="px-6 py-3 bg-white border-2 border-amber-200 text-amber-900 rounded-xl font-bold hover:bg-amber-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {!gridEnabled && !showDuplicateConfirm && (
                <div className="bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-200 p-12 text-center">
                    <p className="text-slate-400 font-bold text-lg">
                        Please select a supplier and enter an invoice number to continue
                    </p>
                </div>
            )}

            {gridEnabled && (
                <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm shadow-slate-200/50 p-8">
                    <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-6">
                        <div className="p-2 bg-shifa-blue/10 rounded-xl text-shifa-blue">
                            <FileText className="w-5 h-5" />
                        </div>
                        <h3 className="text-lg font-black text-slate-900 tracking-tight">Invoice Items</h3>
                    </div>

                    <InvoiceGrid
                        onItemsChange={setInvoiceItems}
                        onTotalChange={setTotalAmount}
                    />

                    {/* Action Buttons */}
                    <div className="mt-8 flex gap-4 justify-end">
                        <button
                            type="button"
                            className="px-8 py-4 bg-slate-100 text-slate-700 rounded-2xl font-bold hover:bg-slate-200 transition-colors flex items-center gap-2"
                        >
                            <Save className="w-5 h-5" />
                            Save as Draft
                        </button>
                        <button
                            type="button"
                            onClick={handleFinalizeInvoice}
                            disabled={invoiceItems.length === 0 || finalizeMutation.isLoading}
                            className="px-8 py-4 bg-shifa-green text-white rounded-2xl font-bold hover:bg-shifa-green/90 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-shifa-green/20"
                        >
                            {finalizeMutation.isLoading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="w-5 h-5" />
                                    Finalize Invoice
                                </>
                            )}
                        </button>
                    </div>
                </div>
            )}
        </motion.div>
    );
};

export default SmartReceive;
