import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    CheckCircle,
    XCircle,
    CreditCard,
    Calendar,
    Search,
    Filter,
    Eye,
    Trash2,
    Download,
    AlertTriangle
} from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';

const AdminPayments = () => {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const [filterStatus, setFilterStatus] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedImage, setSelectedImage] = useState(null);
    const [selectedIds, setSelectedIds] = useState([]);

    // Fetch payments
    const { data: payments = [], isLoading } = useQuery({
        queryKey: ['admin-payments'],
        queryFn: async () => {
            const res = await api.get('/super-admin/payments');
            return res.data;
        }
    });

    // Verify payment mutation
    const verifyMutation = useMutation({
        mutationFn: ({ paymentId, status }) =>
            api.patch(`/super-admin/payments/${paymentId}/approve`, { status }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
            toast.success('Payment status updated');
        }
    });

    // Delete payment mutation (Keep current placeholder or update if backend exists)
    const deleteMutation = useMutation({
        mutationFn: (paymentId) => api.delete(`/super-admin/payments/${paymentId}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
            toast.success('Payment record deleted');
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Failed to delete payment');
        }
    });

    const filteredPayments = payments?.filter(payment => {
        const matchesStatus = filterStatus === 'all' || payment.status === filterStatus;
        const matchesSearch =
            payment.transactionId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            payment.storeId?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            payment.planId?.name?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesStatus && matchesSearch;
    });

    const toggleSelect = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    };

    const bulkDelete = async () => {
        if (!selectedIds.length) return;
        if (!window.confirm(`Delete ${selectedIds.length} payments?`)) return;
        try {
            await api.post('/super-admin/payments/bulk-delete', { ids: selectedIds });
            setSelectedIds([]);
            queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
            toast.success('Payments deleted successfully');
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Bulk delete failed');
        }
    };

    const bulkVerify = async (status) => {
        if (!selectedIds.length) return;
        if (!window.confirm(`${status === 'completed' ? 'Approve' : 'Reject'} ${selectedIds.length} payments?`)) return;
        try {
            await Promise.all(selectedIds.map(id => api.patch(`/super-admin/payments/${id}/approve`, { status })));
            setSelectedIds([]);
            queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
            toast.success(`Payments ${status === 'completed' ? 'approved' : 'rejected'}`);
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Bulk update failed');
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'completed': return 'bg-green-100 text-green-700 border-green-200';
            case 'pending': return 'bg-orange-100 text-orange-700 border-orange-200';
            case 'failed': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                    <CreditCard className="text-shifa-blue w-10 h-10" />
                    Payment Verification
                </h1>
                <p className="text-slate-500 font-medium mt-1 ml-1">
                    Manage and verify subscription payment requests
                </p>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-wrap gap-4 items-center justify-between">
                <div className="flex items-center gap-2 bg-slate-50 px-4 py-2.5 rounded-2xl border border-slate-200 flex-1 max-w-md">
                    <Search className="w-5 h-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by Transaction ID or Store..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 w-full placeholder:text-slate-400"
                    />
                </div>
                <div className="flex gap-2 items-center">
                    {['all', 'pending', 'completed', 'failed'].map((status) => (
                        <button
                            key={status}
                            onClick={() => setFilterStatus(status)}
                            className={`px-4 py-2 rounded-xl text-sm font-bold capitalize transition-colors ${filterStatus === status
                                ? 'bg-shifa-blue text-white shadow-lg shadow-blue-200'
                                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                                }`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-2">
                    {selectedIds.length > 0 && (
                        <div className="flex items-center gap-2">
                            <Button size="sm" className="bg-green-600 text-white" onClick={() => bulkVerify('completed')}>Approve ({selectedIds.length})</Button>
                            <Button size="sm" variant="outline" className="text-red-600 border-red-200" onClick={() => bulkVerify('failed')}>Reject ({selectedIds.length})</Button>
                            <Button size="sm" variant="ghost" className="text-red-600" onClick={bulkDelete}>Delete ({selectedIds.length})</Button>
                        </div>
                    )}
                </div>
            </div>

            {/* Payments List */}
            {isLoading ? (
                <div className="space-y-4">
                    {[1, 2, 3].map(i => <div key={i} className="h-24 bg-slate-100 rounded-3xl animate-pulse" />)}
                </div>
            ) : (
                <div className="grid gap-4">
                    {filteredPayments?.map((payment) => (
                        <motion.div
                            key={payment._id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-shadow"
                        >
                            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                                <div className="flex items-start gap-4">
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${getStatusColor(payment.status)}`}>
                                        <CreditCard className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className="text-lg font-black text-slate-900">{payment.storeId?.name}</h3>
                                            <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-full border ${getStatusColor(payment.status)}`}>
                                                {payment.status}
                                            </span>
                                        </div>
                                        <p className="text-sm text-slate-500 font-bold mb-1">
                                            {payment.planId?.name} Plan • PKR {payment.amount?.toLocaleString()}
                                        </p>
                                        <div className="flex flex-wrap gap-4 text-xs text-slate-400 font-bold">
                                            <span className="flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                {new Date(payment.createdAt).toLocaleDateString()}
                                            </span>
                                            <span>TRX: {payment.transactionId}</span>
                                            {payment.senderPhone && <span>Phone: {payment.senderPhone}</span>}
                                            {payment.senderEmail && <span>Email: {payment.senderEmail}</span>}
                                        </div>

                                        {payment.isHighRisk && (
                                            <div className="mt-3 flex items-center gap-2 text-rose-600 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-100 w-fit animate-pulse">
                                                <AlertTriangle className="w-4 h-4 fill-rose-600/10" />
                                                <span className="text-[10px] font-black uppercase tracking-wider">Fraud Warning: {payment.riskReason}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 self-end lg:self-center">
                                    <input type="checkbox" className="h-4 w-4" checked={selectedIds.includes(payment._id)} onChange={() => toggleSelect(payment._id)} />
                                    {payment.receiptUrl && (
                                        <div
                                            className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 cursor-pointer hover:opacity-80 transition-opacity"
                                            onClick={() => {
                                                const url = payment.receiptUrl.startsWith('http')
                                                    ? payment.receiptUrl
                                                    : `http://localhost:5000/${payment.receiptUrl}`;
                                                setSelectedImage(url);
                                            }}
                                        >
                                            <img
                                                src={payment.receiptUrl.startsWith('http') ? payment.receiptUrl : `http://localhost:5000/${payment.receiptUrl}`}
                                                alt="Proof"
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    )}
                                    {payment.receiptUrl && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                const url = payment.receiptUrl.startsWith('http')
                                                    ? payment.receiptUrl
                                                    : `http://localhost:5000/${payment.receiptUrl}`;
                                                setSelectedImage(url);
                                            }}
                                            className="flex items-center gap-2"
                                        >
                                            <Eye className="w-4 h-4" />
                                            Proof
                                        </Button>
                                    )}

                                    {payment.status === 'pending' && (
                                        <>
                                            <Button
                                                size="sm"
                                                className="bg-green-600 hover:bg-green-700 text-white"
                                                onClick={() => verifyMutation.mutate({ paymentId: payment._id, status: 'completed' })}
                                                loading={verifyMutation.isPending}
                                            >
                                                <CheckCircle className="w-4 h-4 mr-2" />
                                                Approve
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="text-red-600 border-red-200 hover:bg-red-50"
                                                onClick={() => verifyMutation.mutate({ paymentId: payment._id, status: 'failed' })}
                                                loading={verifyMutation.isPending}
                                            >
                                                <XCircle className="w-4 h-4 mr-2" />
                                                Reject
                                            </Button>
                                        </>
                                    )}
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                                        onClick={() => {
                                            if (window.confirm('Delete this payment request?')) {
                                                deleteMutation.mutate(payment._id);
                                            }
                                        }}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                    {filteredPayments?.length === 0 && (
                        <div className="text-center py-10 bg-slate-50 rounded-[3rem]">
                            <p className="text-slate-400 font-bold">No payments found</p>
                        </div>
                    )}
                </div>
            )}

            {/* Image Modal */}
            <AnimatePresence>
                {selectedImage && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSelectedImage(null)}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4"
                    >
                        <motion.img
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.9 }}
                            src={selectedImage}
                            alt="Payment Proof"
                            className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl"
                        />
                        <button
                            onClick={() => setSelectedImage(null)}
                            className="absolute top-4 right-4 text-white hover:text-slate-300"
                        >
                            <XCircle className="w-8 h-8" />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default AdminPayments;
