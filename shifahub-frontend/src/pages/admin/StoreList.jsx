// src/pages/admin/StoreList.jsx
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import {
    Edit,
    Trash2,
    Search,
    Shield,
    AlertCircle,
    Calendar,
    Plus,
    Building2,
    Check,
    X
} from 'lucide-react';
import { motion } from 'framer-motion';

const StoreList = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const queryClient = useQueryClient();
    const [filterStatus, setFilterStatus] = useState(location.state?.filter || 'all'); // all, paid, unpaid, pending, blocked
    const [searchTerm, setSearchTerm] = useState('');

    const [page, setPage] = useState(1);
    const { isLoading, error, data } = useQuery({
        queryKey: ['stores', page, searchTerm, filterStatus],
        queryFn: async () => {
            const res = await api.get(`/super-admin/stores?page=${page}&limit=10&search=${searchTerm}&status=${filterStatus === 'pending' ? 'pending' : ''}`);
            return res.data;
        }
    });

    const stores = data?.stores || [];
    const totalPages = data?.totalPages || 1;

    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/super-admin/stores/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['stores'] });
            toast.success('Store deactivated successfully');
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Failed to delete store');
        }
    });

    const handleDelete = (id) => {
        if (window.confirm('Are you sure you want to deactivate/soft-delete this store?')) {
            deleteMutation.mutate(id);
        }
    };

    const hardDelete = async (id) => {
        if (!window.confirm('Permanently delete this store and all related data? This cannot be undone.')) return;
        try {
            await api.delete(`/super-admin/stores/${id}?hard=true`);
            queryClient.invalidateQueries({ queryKey: ['stores'] });
            toast.success('Store permanently deleted');
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Hard delete failed');
        }
    };

    const toggleBlock = async (id, block) => {
        try {
            await api.patch(`/super-admin/stores/${id}/block`, { isBlocked: block });
            queryClient.invalidateQueries({ queryKey: ['stores'] });
            toast.success(`Store ${block ? 'blocked' : 'unblocked'} successfully`);
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Failed to update block state');
        }
    };

    const handleApprove = async (id, status) => {
        try {
            await api.patch(`/super-admin/stores/${id}/approve`, { status });
            queryClient.invalidateQueries({ queryKey: ['stores'] });
            toast.success(`Store ${status} successfully`);
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Failed to update approval status');
        }
    };

    const filteredStores = stores.filter(store => {
        const matchesSearch = store.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            store.ownerId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            store.ownerId?.email?.toLowerCase().includes(searchTerm.toLowerCase());

        if (filterStatus === 'all') return matchesSearch;
        if (filterStatus === 'paid') return matchesSearch && store.subscriptionStatus === 'active' && !store.isBlocked;
        if (filterStatus === 'unpaid') return matchesSearch && (store.subscriptionStatus === 'expired' || store.subscriptionStatus === 'trial') && !store.isBlocked;
        if (filterStatus === 'pending') return matchesSearch && store.approvalStatus === 'pending';
        if (filterStatus === 'blocked') return matchesSearch && store.isBlocked;
        return matchesSearch;
    });

    if (isLoading) return (
        <div className="flex items-center justify-center h-[calc(100vh-200px)]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-shifa-blue"></div>
        </div>
    );

    if (error) return (
        <div className="p-20 text-center">
            <div className="bg-rose-50 text-rose-600 p-8 rounded-[3rem] border border-rose-100 inline-block">
                <AlertCircle className="w-12 h-12 mx-auto mb-4" />
                <p className="font-black text-xl">Connectivity Issue</p>
                <p className="font-bold opacity-70">Technical details: {error.message}</p>
                <button
                    onClick={() => window.location.reload()}
                    className="mt-6 px-8 py-3 bg-rose-600 text-white rounded-2xl font-black hover:bg-rose-700 transition-all"
                >
                    Retry Connection
                </button>
            </div>
        </div>
    );

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 p-1"
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Pharmacy Network</h1>
                    <p className="text-slate-500 font-medium mt-1">Manage all registered medical stores and their subscriptions.</p>
                </div>
                <button
                    onClick={() => navigate('/admin/stores/create')}
                    className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-2"
                >
                    <Plus className="w-5 h-5" />
                    New Pharmacy
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="md:col-span-2 relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search pharmacy, owner or email..."
                        className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-shifa-blue/5 focus:border-shifa-blue outline-none transition-all font-medium"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="md:col-span-2 flex items-center gap-2 bg-white p-2 border border-slate-200 rounded-2xl overflow-x-auto">
                    {['all', 'paid', 'unpaid', 'pending', 'blocked'].map((status) => (
                        <button
                            key={status}
                            onClick={() => {
                                setFilterStatus(status);
                                setPage(1);
                            }}
                            className={`flex-1 min-w-[70px] py-3 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filterStatus === status ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            <div className="bg-white shadow-2xl shadow-slate-200/50 border border-slate-100 rounded-[2.5rem] overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100">
                        <thead>
                            <tr className="bg-slate-50/50 text-left">
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Pharmacy Identity</th>
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Subscription</th>
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Contact</th>
                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Status</th>
                                <th className="px-8 py-5 text-right text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filteredStores.map(store => (
                                <tr key={store._id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="px-8 py-6">
                                        <div className="flex items-center gap-4 text-left">
                                            <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100 font-black text-xl">
                                                {store.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="font-black text-slate-900 group-hover:text-shifa-blue transition-colors">{store.name}</p>
                                                <p className="text-xs text-slate-400 font-bold flex items-center gap-1">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                                                    {store.ownerId?.name || 'No Owner'}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="flex flex-col gap-1 text-left">
                                            <div className="flex items-center gap-2">
                                                <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${store.subscriptionStatus === 'trial' ? 'bg-blue-100 text-blue-700' :
                                                    store.subscriptionStatus === 'active' ? 'bg-emerald-100 text-emerald-700' :
                                                        'bg-slate-100 text-slate-600'
                                                    }`}>
                                                    {store.subscriptionStatus}
                                                </span>
                                            </div>
                                            {store.subscriptionExpiryDate && (
                                                <p className="text-xs text-slate-500 font-bold flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {new Date(store.subscriptionExpiryDate).toLocaleDateString()}
                                                </p>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-8 py-6 whitespace-nowrap text-left">
                                        <div className="flex flex-col">
                                            <p className="text-sm font-black text-slate-700">{store.phone}</p>
                                            <p className="text-xs text-slate-400 font-bold">{store.ownerId?.email}</p>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6 text-left">
                                        {store.approvalStatus === 'pending' ? (
                                            <span className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-600 text-[10px] font-black uppercase tracking-widest rounded-full border border-amber-100 animate-pulse">
                                                <AlertCircle className="w-3 h-3" />
                                                Pending Review
                                            </span>
                                        ) : store.isBlocked ? (
                                            <span className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-600 text-[10px] font-black uppercase tracking-widest rounded-full border border-rose-100">
                                                <AlertCircle className="w-3 h-3" />
                                                Blocked
                                            </span>
                                        ) : store.subscriptionStatus === 'active' ? (
                                            <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest rounded-full border border-emerald-100">
                                                <Shield className="w-3 h-3" />
                                                Paid Member
                                            </span>
                                        ) : (
                                            <span className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-500 text-[10px] font-black uppercase tracking-widest rounded-full border border-slate-200">
                                                <X className="w-3 h-3" />
                                                Unpaid / Trial
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-8 py-6 text-right">
                                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                                            {store.approvalStatus === 'pending' && (
                                                <>
                                                    <button
                                                        onClick={() => handleApprove(store._id, 'approved')}
                                                        className="p-3 bg-white shadow-lg shadow-emerald-200/50 text-emerald-500 hover:scale-110 rounded-2xl transition-all border border-emerald-100"
                                                        title="Approve Store"
                                                    >
                                                        <Check className="w-5 h-5" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleApprove(store._id, 'rejected')}
                                                        className="p-3 bg-white shadow-lg shadow-rose-200/50 text-rose-500 hover:scale-110 rounded-2xl transition-all border border-rose-100"
                                                        title="Reject Store"
                                                    >
                                                        <X className="w-5 h-5" />
                                                    </button>
                                                </>
                                            )}

                                            <button
                                                onClick={() => navigate(`/admin/stores/edit/${store._id}`)}
                                                className="p-3 bg-white shadow-lg shadow-slate-200/50 text-slate-400 hover:text-shifa-blue hover:scale-110 rounded-2xl transition-all border border-slate-100"
                                                title="Edit Store Settings"
                                            >
                                                <Edit className="w-5 h-5" />
                                            </button>

                                            {store.isBlocked ? (
                                                <button
                                                    onClick={() => toggleBlock(store._id, false)}
                                                    className="p-3 bg-white shadow-lg shadow-rose-200/50 text-rose-600 hover:text-rose-700 hover:scale-110 rounded-2xl transition-all border border-slate-100"
                                                    title="Unblock Store"
                                                >
                                                    <Shield className="w-5 h-5" />
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => toggleBlock(store._id, true)}
                                                    className="p-3 bg-white shadow-lg shadow-slate-200/50 text-slate-400 hover:text-rose-600 hover:scale-110 rounded-2xl transition-all border border-slate-100"
                                                    title="Block Store"
                                                >
                                                    <Shield className="w-5 h-5" />
                                                </button>
                                            )}

                                            <button
                                                onClick={() => handleDelete(store._id)}
                                                className="p-3 bg-white shadow-lg shadow-slate-200/50 text-slate-400 hover:text-rose-600 hover:scale-110 rounded-2xl transition-all border border-slate-100"
                                                title="Deactivate Store"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>

                                            <button
                                                onClick={() => hardDelete(store._id)}
                                                className="p-3 bg-white shadow-lg shadow-rose-200/50 text-rose-600 hover:text-rose-800 hover:scale-110 rounded-2xl transition-all border border-rose-100"
                                                title="Hard Delete Store"
                                            >
                                                <Building2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredStores.length === 0 && (
                                <tr>
                                    <td colSpan="5" className="px-8 py-20 text-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
                                                <Search className="w-8 h-8 text-slate-400" />
                                            </div>
                                            <p className="text-slate-400 font-bold">No pharmacies found.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination UI */}
            {totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-8 pb-10">
                    <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-6 py-3 bg-white border border-slate-200 rounded-2xl font-black text-xs disabled:opacity-50 hover:bg-slate-50 transition-all"
                    >
                        Previous
                    </button>
                    <span className="font-black text-slate-400 text-xs uppercase tracking-widest">
                        Page {page} of {totalPages}
                    </span>
                    <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="px-6 py-3 bg-white border border-slate-200 rounded-2xl font-black text-xs disabled:opacity-50 hover:bg-slate-50 transition-all"
                    >
                        Next
                    </button>
                </div>
            )}
        </motion.div>
    );
};

export default StoreList;