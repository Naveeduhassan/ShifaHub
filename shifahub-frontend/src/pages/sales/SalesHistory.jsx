import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    Search,
    RotateCcw,
    FileText,
    CheckCircle2,
    AlertCircle,
    Calendar,
    ChevronDown,
    ChevronUp,
    Download,
    Printer
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import PermissionGuard from '../../components/shared/PermissionGuard';
import { PERMISSIONS } from '../../constants/permissions';
import { printRecord } from '../../utils/receiptGenerator';
import { printStandardInvoice } from '../../utils/standardInvoiceGenerator';

const SalesHistory = ({ isRtl, onPrint }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [page, setPage] = useState(1);
    const [expandedSaleId, setExpandedSaleId] = useState(null);
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
    const [selectedSale, setSelectedSale] = useState(null);
    const [returnItems, setReturnItems] = useState({}); // { batchNumber: quantity }
    const [returnReason, setReturnReason] = useState('');
    const [returnToPrint, setReturnToPrint] = useState(null);

    // Fetch store info for receipt header
    const { data: store } = useQuery({
        queryKey: ['my-store'],
        queryFn: async () => {
            const res = await api.get('/store/me');
            return res.data;
        }
    });

    const { data, isLoading, refetch } = useQuery({
        queryKey: ['sales-history', page, searchTerm],
        queryFn: async () => {
            const res = await api.get('/sale', { params: { page, limit: 10, search: searchTerm } });
            return res.data;
        }
    });

    const sales = data?.sales || [];
    const totalPages = data?.pagination?.pages || 1;

    const handleReturnClick = (sale) => {
        setSelectedSale(sale);
        setReturnItems({});
        setReturnReason('');
        setIsReturnModalOpen(true);
    };

    const handleReturnQtyChange = (medicineId, batchNumber, maxQty, newQty) => {
        const qty = Math.max(0, Math.min(maxQty, parseInt(newQty) || 0));
        setReturnItems(prev => ({
            ...prev,
            [`${medicineId}-${batchNumber}`]: qty
        }));
    };

    const submitReturn = async () => {
        if (!selectedSale) return;

        // Prepare payload
        const itemsToReturn = Object.entries(returnItems)
            .filter(([key, qty]) => qty > 0)
            .map(([key, qty]) => {
                const separatorIndex = key.indexOf('-');
                const medicineId = key.substring(0, separatorIndex);
                const batchNumber = key.substring(separatorIndex + 1);
                return { medicineId, batchNumber, quantity: qty };
            });

        if (itemsToReturn.length === 0) {
            toast.error('Please select items to return');
            return;
        }

        try {
            const res = await api.post('/return', {
                invoiceNumber: selectedSale.invoiceNumber,
                items: itemsToReturn.map(i => ({
                    ...i,
                    unitPrice: selectedSale.items.find(si => si.medicineId === i.medicineId && si.batchNumber === i.batchNumber)?.salePrice || 0
                })),
                reason: returnReason,
                returnType: 'Cash Return' // Default for history modal
            });
            toast.success('Return Processed Successfully');
            setIsReturnModalOpen(false);
            refetch();
        } catch (err) {
            toast.error(`Return Failed: ${err.response?.data?.msg || err.message}`);
        }
    };

    const toggleExpand = (id) => {
        setExpandedSaleId(expandedSaleId === id ? null : id);
    };

    const handleDownloadInvoice = async (saleId) => {
        try {
            const response = await api.get(`/sale/${saleId}/pdf`, {
                responseType: 'blob',
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `invoice-${saleId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            toast.error('Could not download the invoice. Please try again.');
        }
    };

    const handleDownloadReturnPDF = async (returnId) => {
        if (!returnId) return toast.error('Return ID missing for PDF');
        try {
            const response = await api.get(`/return/${returnId}/pdf`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `return-${returnId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
        } catch (error) {
            toast.error('Could not download return record.');
        }
    };

    const handlePrintReturnThermal = (ret) => {
        if (!ret) return toast.error('No return data');
        const printData = {
            ...ret,
            _id: ret.returnId,
            originalInvoiceNumber: selectedSale?.invoiceNumber || 'N/A',
            calculatedRefundAmount: ret.totalRefund,
            returnedByStaffName: 'Staff'
        };
        printRecord(store, printData, 'return');
    };

    return (
        <div className="space-y-6">
            {/* Search Bar */}
            <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
                <Search className="text-slate-400 w-5 h-5" />
                <input
                    type="text"
                    placeholder="Search invoice ID or customer name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1 bg-transparent focus:outline-none font-medium text-slate-700 placeholder:text-slate-400"
                />
            </div>

            {/* Sales List */}
            <div className="space-y-4">
                {isLoading ? (
                    <div className="text-center py-10 text-slate-400">Loading sales history...</div>
                ) : sales.length === 0 ? (
                    <div className="text-center py-10 text-slate-400">No sales found.</div>
                ) : (
                    sales.map(sale => (
                        <div key={sale._id} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                            <div className="p-6 cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => toggleExpand(sale._id)}>
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <div className="flex items-center gap-4">
                                        <div className="p-3 bg-indigo-50 text-indigo-500 rounded-2xl">
                                            <FileText className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-black text-slate-900">#{sale._id.slice(-6).toUpperCase()}</span>
                                                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${sale.paymentStatus === 'Paid' ? 'bg-green-100 text-green-600' :
                                                    sale.paymentStatus === 'Refunded' ? 'bg-red-100 text-red-600' :
                                                        sale.paymentStatus === 'Partially Returned' ? 'bg-orange-100 text-orange-600' :
                                                            'bg-slate-100 text-slate-500'
                                                    }`}>
                                                    {sale.paymentStatus}
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-500 font-bold mt-1 flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                {new Date(sale.createdAt).toLocaleString()} • {sale.customerName}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-6">
                                        {/* Sold By Display */}
                                        <div className="text-right hidden sm:block">
                                            <p className="text-xs text-slate-400 font-bold uppercase">Sold By</p>
                                            <p className="font-black text-slate-700 font-mono text-sm">{sale.salesmanEmployeeId || 'OWNER'}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs text-slate-400 font-bold uppercase">Total</p>
                                            <p className="font-black text-slate-900">PKR {sale.total.toLocaleString()}</p>
                                        </div>
                                        <button className={`p-2 rounded-full transition-transform ${expandedSaleId === sale._id ? 'rotate-180' : ''}`}>
                                            <ChevronDown className="w-5 h-5 text-slate-400" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <AnimatePresence>
                                {expandedSaleId === sale._id && (
                                    <motion.div
                                        initial={{ height: 0 }}
                                        animate={{ height: 'auto' }}
                                        exit={{ height: 0 }}
                                        className="overflow-hidden border-t border-slate-50 bg-slate-50/50"
                                    >
                                        <div className="p-6 space-y-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div>
                                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Items</h4>
                                                    <div className="space-y-2">
                                                        {sale.items.map((item, idx) => (
                                                            <div key={idx} className="flex justify-between items-center text-sm bg-white p-3 rounded-xl border border-slate-100">
                                                                <div>
                                                                    <p className="font-bold text-slate-800">{item.name}</p>
                                                                    <p className="text-[10px] text-slate-400">Qty: {item.quantity} • Batch: {item.batchNumber}</p>
                                                                </div>
                                                                <p className="font-black text-slate-900">PKR {(item.salePrice * item.quantity).toLocaleString()}</p>
                                                            </div>
                                                        ))}
                                                    </div>

                                                    {/* Returns History */}
                                                    {sale.returns && sale.returns.length > 0 && (
                                                        <div className="mt-6">
                                                            <h4 className="text-xs font-bold text-red-400 uppercase tracking-widest mb-3 flex items-center gap-1">
                                                                <RotateCcw className="w-3 h-3" /> Returns History
                                                            </h4>
                                                            <div className="space-y-2">
                                                                {sale.returns.map((ret, rIdx) => (
                                                                    <div key={rIdx} className="bg-red-50 p-3 rounded-xl border border-red-100 text-sm">
                                                                        <div className="flex justify-between items-center mb-2 border-b border-red-100 pb-2">
                                                                            <span className="font-bold text-red-800">{new Date(ret.date).toLocaleDateString()}</span>
                                                                            <span className="text-[10px] font-black uppercase bg-white px-2 py-0.5 rounded text-red-500 border border-red-100">
                                                                                Staff: {ret.returnedByEmployeeId || 'N/A'}
                                                                            </span>
                                                                        </div>
                                                                        {ret.items.map((ri, riIdx) => (
                                                                            <div key={riIdx} className="flex justify-between text-xs text-red-700 mb-1">
                                                                                <span>{ri.quantity}x {ri.name || sale.items.find(i => i.medicineId === ri.medicineId)?.name || 'Item'}</span>
                                                                                <span className="font-bold">- PKR {ri.refundAmount?.toLocaleString() || ri.amount?.toLocaleString()}</span>
                                                                            </div>
                                                                        ))}
                                                                        <div className="flex justify-end gap-2 mt-3 pt-2 border-t border-red-100">
                                                                            <button
                                                                                onClick={() => handlePrintReturnThermal(ret)}
                                                                                className="p-1 px-2 bg-white text-red-500 rounded-lg text-[10px] font-black uppercase flex items-center gap-1 hover:bg-red-500 hover:text-white transition-all"
                                                                            >
                                                                                <Printer className="w-3 h-3" /> Receipt
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleDownloadReturnPDF(ret.returnId)}
                                                                                className="p-1 px-2 bg-white text-red-500 rounded-lg text-[10px] font-black uppercase flex items-center gap-1 hover:bg-red-500 hover:text-white transition-all"
                                                                            >
                                                                                <Download className="w-3 h-3" /> PDF
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex flex-col justify-between">
                                                    <div>
                                                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Payment Details</h4>
                                                        <div className="space-y-1 text-sm bg-white p-4 rounded-xl border border-slate-100">
                                                            <div className="flex justify-between">
                                                                <span className="text-slate-500">Method</span>
                                                                <span className="font-bold capitalize text-slate-900">{sale.paymentMethod}</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span className="text-slate-500">Subtotal</span>
                                                                <span className="font-bold text-slate-900">PKR {sale.subtotal.toLocaleString()}</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span className="text-slate-500">Discount</span>
                                                                <span className="font-bold text-slate-900">PKR {sale.discountAmount.toLocaleString()}</span>
                                                            </div>
                                                            {sale.refundedAmount > 0 && (
                                                                <div className="flex justify-between text-red-500">
                                                                    <span>Refunded</span>
                                                                    <span className="font-bold">- PKR {sale.refundedAmount.toLocaleString()}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Professional Details Display */}
                                                    {(sale.doctorName || sale.notes || sale.paymentReference || (sale.patientDetails && (sale.patientDetails.age || sale.patientDetails.gender))) && (
                                                        <div className="mt-4 bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                                                            <h4 className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2">Professional Details</h4>
                                                            <div className="space-y-1 text-sm font-medium text-slate-700">
                                                                {sale.doctorName && (
                                                                    <div className="flex gap-2"><span className="text-slate-500 w-20">Prescriber:</span> <span className="text-slate-900 font-bold">{sale.doctorName}</span></div>
                                                                )}
                                                                {sale.patientDetails && (sale.patientDetails.age || sale.patientDetails.gender) && (
                                                                    <div className="flex gap-2">
                                                                        <span className="text-slate-500 w-20">Patient:</span>
                                                                        <span className="text-slate-900">{sale.patientDetails.age ? `${sale.patientDetails.age} Y/O` : ''} {sale.patientDetails.gender ? `(${sale.patientDetails.gender})` : ''}</span>
                                                                    </div>
                                                                )}
                                                                {sale.paymentReference && (
                                                                    <div className="flex gap-2"><span className="text-slate-500 w-20">Ref/Cheque:</span> <span className="font-mono text-slate-900">{sale.paymentReference}</span></div>
                                                                )}
                                                                {sale.notes && (
                                                                    <div className="flex gap-2 items-start mt-2 pt-2 border-t border-blue-200/50">
                                                                        <span className="text-slate-500 w-20">Notes:</span>
                                                                        <p className="text-slate-800 italic flex-1">{sale.notes}</p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {/* Actions */}
                                                    <div className="flex gap-3 mt-4">
                                                        <PermissionGuard permission={PERMISSIONS.MANAGE_RETURNS}>
                                                            <button
                                                                onClick={() => handleReturnClick(sale)}
                                                                className="flex-1 bg-white hover:bg-red-50 text-slate-700 hover:text-red-500 border border-slate-200 hover:border-red-200 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all"
                                                            >
                                                                <RotateCcw className="w-4 h-4" /> Return Items
                                                            </button>
                                                        </PermissionGuard>

                                                        <div className="flex gap-2">
                                                            {/* Thermal Print Button */}
                                                            <button
                                                                onClick={() => onPrint?.(sale)}
                                                                className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl transition-all"
                                                                title="Thermal Print"
                                                            >
                                                                <Printer className="w-5 h-5" />
                                                            </button>

                                                            {/* Mall Style Print Button */}
                                                            <button
                                                                onClick={() => printStandardInvoice(store, sale, 'sale')}
                                                                className="px-4 bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white rounded-2xl transition-all font-black text-[11px] flex items-center gap-2 border border-blue-100"
                                                                title="Download/Print Mall Style A4 Invoice"
                                                            >
                                                                <FileText className="w-4 h-4" /> MALL INVOICE
                                                            </button>
                                                        </div>

                                                        <button
                                                            onClick={() => handleDownloadInvoice(sale._id)}
                                                            className="flex-1 bg-shifa-blue hover:bg-blue-600 text-white py-3 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-200"
                                                        >
                                                            <Download className="w-4 h-4" /> Invoice
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    ))
                )}
            </div>

            {/* Pagination Controls */}
            {
                totalPages > 1 && (
                    <div className="flex justify-center gap-2 mt-6">
                        <button
                            disabled={page === 1}
                            onClick={() => setPage(p => p - 1)}
                            className="px-4 py-2 bg-white border border-slate-200 rounded-xl disabled:opacity-50 font-bold text-slate-600"
                        >
                            Prev
                        </button>
                        <span className="px-4 py-2 text-slate-400 font-bold">Page {page} of {totalPages}</span>
                        <button
                            disabled={page === totalPages}
                            onClick={() => setPage(p => p + 1)}
                            className="px-4 py-2 bg-white border border-slate-200 rounded-xl disabled:opacity-50 font-bold text-slate-600"
                        >
                            Next
                        </button>
                    </div>
                )
            }

            {/* Return Modal */}
            <AnimatePresence>
                {isReturnModalOpen && selectedSale && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
                            dir={isRtl ? 'rtl' : 'ltr'}
                        >
                            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-red-50/50">
                                <div>
                                    <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                                        <RotateCcw className="w-5 h-5 text-red-500" />
                                        Process Return
                                    </h2>
                                    <p className="text-slate-500 text-xs font-bold mt-1">Invoice #{selectedSale._id.slice(-6)}</p>
                                </div>
                                <button onClick={() => setIsReturnModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                                    <div className="w-5 h-5 text-slate-500">✕</div>
                                </button>
                            </div>

                            <div className="p-6 overflow-y-auto flex-1">
                                <p className="text-slate-500 text-sm mb-4">Select items and enter quantity to return:</p>
                                <div className="space-y-3">
                                    {selectedSale.items.map((item, idx) => {
                                        // Calculate already returned qty
                                        const returned = selectedSale.returns?.reduce((acc, r) => {
                                            const rItem = r.items.find(ri => ri.batchNumber === item.batchNumber && ri.medicineId === item.medicineId);
                                            return acc + (rItem ? rItem.quantity : 0);
                                        }, 0) || 0;
                                        const maxReturn = item.quantity - returned;

                                        if (maxReturn <= 0) return null; // Fully returned

                                        return (
                                            <div key={idx} className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                                <div className="flex-1">
                                                    <p className="font-bold text-slate-800">{item.name}</p>
                                                    <p className="text-[10px] text-slate-400">Batch: {item.batchNumber} • Sold: {item.quantity}</p>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs text-slate-400">Max: {maxReturn}</span>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max={maxReturn}
                                                        placeholder="0"
                                                        className="w-16 p-2 rounded-xl border border-slate-200 text-center font-bold focus:border-red-400 outline-none"
                                                        value={returnItems[`${item.medicineId}-${item.batchNumber}`] || ''}
                                                        onChange={(e) => handleReturnQtyChange(item.medicineId, item.batchNumber, maxReturn, e.target.value)}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="mt-6 space-y-2">
                                    <label className="text-sm font-bold text-slate-700 ml-1">Reason for Return</label>
                                    <textarea
                                        rows="2"
                                        value={returnReason}
                                        onChange={(e) => setReturnReason(e.target.value)}
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none transition-all font-medium resize-none text-sm"
                                        placeholder="e.g., Damaged, Expired, Customer changed mind..."
                                    />
                                </div>
                            </div>

                            <div className="p-6 border-t border-slate-100 bg-slate-50/50">
                                <button
                                    onClick={submitReturn}
                                    className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-red-200 transition-all active:scale-95 flex items-center justify-center gap-2"
                                >
                                    Confirm Return
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Hidden thermal UI sections removed in favor of iframe printing */}
        </div>
    );
};

export default SalesHistory;
