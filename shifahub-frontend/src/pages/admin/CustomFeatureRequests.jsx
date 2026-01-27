import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Paintbrush, Clock, CheckCircle, XCircle,
    MessageSquare, DollarSign, Search, Filter,
    Eye, Edit3, Trash2, Zap, ArrowRight, User
} from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const CustomFeatureRequests = () => {
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [selectedRequest, setSelectedRequest] = useState(null);

    const { data: requests, isLoading } = useQuery({
        queryKey: ['admin-custom-requests'],
        queryFn: async () => {
            const res = await api.get('/super-admin/custom-requests');
            return res.data;
        }
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }) => api.patch(`/super-admin/custom-requests/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-custom-requests']);
            toast.success('Request updated');
            setSelectedRequest(null);
        }
    });

    const getStatusColor = (status) => {
        switch (status) {
            case 'pending': return 'bg-amber-100 text-amber-700 border-amber-200';
            case 'reviewed': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'quoted': return 'bg-purple-100 text-purple-700 border-purple-200';
            case 'in-progress': return 'bg-shifa-blue text-white border-transparent';
            case 'completed': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
            case 'rejected': return 'bg-rose-100 text-rose-700 border-rose-200';
            default: return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    const filteredRequests = requests?.filter(req => {
        const matchesSearch =
            req.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            req.storeId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            req.description.toLowerCase().includes(searchTerm.toLowerCase());

        if (filterStatus === 'all') return matchesSearch;
        return matchesSearch && req.status === filterStatus;
    });

    if (isLoading) return <div className="p-10 text-center font-bold animate-pulse text-slate-400 uppercase tracking-widest">Opening Marketplace Ledger...</div>;

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Paintbrush className="text-shifa-blue w-10 h-10" />
                        Custom Features
                    </h1>
                    <p className="text-slate-500 font-medium whitespace-nowrap">Manage bespoke development requests from your pharmacy ecosystem.</p>
                </div>
            </div>

            <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-wrap gap-4 items-center justify-between">
                <div className="flex items-center gap-3 bg-slate-50 px-6 py-3 rounded-2xl border border-slate-100 flex-1 max-w-xl">
                    <Search className="w-5 h-5 text-slate-400" />
                    <input
                        className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 w-full placeholder:text-slate-300"
                        placeholder="Search by request or store..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex gap-2">
                    {['all', 'pending', 'quoted', 'in-progress', 'completed'].map(status => (
                        <button
                            key={status}
                            onClick={() => setFilterStatus(status)}
                            className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filterStatus === status
                                    ? 'bg-slate-900 text-white shadow-lg'
                                    : 'bg-slate-50 text-slate-400 hover:bg-slate-100 border border-transparent'
                                }`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid gap-6">
                <AnimatePresence>
                    {filteredRequests?.length > 0 ? filteredRequests.map((req, idx) => (
                        <motion.div
                            key={req._id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all group"
                        >
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10">
                                <div className="flex-1 space-y-4">
                                    <div className="flex items-center gap-3">
                                        <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusColor(req.status)}`}>
                                            {req.status}
                                        </span>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                            <Clock className="w-3 h-3" /> {new Date(req.requestedDate).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">{req.title}</h3>
                                    <p className="text-slate-500 font-medium line-clamp-2 leading-relaxed">{req.description}</p>
                                    <div className="flex items-center gap-6">
                                        <div className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest">
                                            <Zap className="w-4 h-4 text-amber-500" /> {req.storeId?.name}
                                        </div>
                                        {req.quotedPrice > 0 && (
                                            <div className="flex items-center gap-2 text-xs font-black text-emerald-600 uppercase tracking-widest">
                                                <DollarSign className="w-4 h-4" /> PKR {req.quotedPrice.toLocaleString()}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => setSelectedRequest(req)}
                                        className="bg-slate-50 p-6 rounded-3xl text-slate-400 hover:text-shifa-blue hover:bg-shifa-blue/5 transition-all group/btn"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-black uppercase tracking-widest group-hover/btn:translate-x-1 transition-transform">Edit Proposal</span>
                                            <ArrowRight className="w-5 h-5" />
                                        </div>
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )) : (
                        <div className="text-center py-20 bg-slate-50 rounded-[4rem] border-4 border-dashed border-slate-100">
                            <Paintbrush className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                            <p className="text-slate-400 font-black uppercase tracking-widest">No custom requests in the pipeline.</p>
                        </div>
                    )}
                </AnimatePresence>
            </div>

            {/* Proposal Modal */}
            <AnimatePresence>
                {selectedRequest && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedRequest(null)}
                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white w-full max-w-3xl rounded-[3rem] shadow-2xl relative z-10 overflow-hidden"
                        >
                            <div className="p-10 space-y-10">
                                <div>
                                    <p className="text-[10px] font-black text-shifa-blue uppercase tracking-[0.3em] mb-2">{selectedRequest.storeId?.name}</p>
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">{selectedRequest.title}</h2>
                                    <p className="text-slate-500 font-medium mt-4 bg-slate-50 p-6 rounded-3xl border border-slate-100">{selectedRequest.description}</p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Pipeline Status</label>
                                        <select
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 outline-none"
                                            value={selectedRequest.status}
                                            onChange={e => setSelectedRequest({ ...selectedRequest, status: e.target.value })}
                                        >
                                            <option value="pending">Received (Pending)</option>
                                            <option value="reviewed">Under Tech Review</option>
                                            <option value="quoted">Proposal Quoted</option>
                                            <option value="in-progress">Building...</option>
                                            <option value="completed">Live on Platform</option>
                                            <option value="rejected">Declined</option>
                                        </select>
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Quoted Price (PKR)</label>
                                        <div className="relative">
                                            <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-slate-300">Rs.</span>
                                            <input
                                                className="w-full pl-16 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 outline-none"
                                                type="number"
                                                value={selectedRequest.quotedPrice}
                                                onChange={e => setSelectedRequest({ ...selectedRequest, quotedPrice: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Internal Tech Notes</label>
                                    <textarea
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-3xl text-sm font-bold text-slate-700 outline-none h-32"
                                        placeholder="Add development constraints, estimated hours, etc..."
                                        value={selectedRequest.adminNotes}
                                        onChange={e => setSelectedRequest({ ...selectedRequest, adminNotes: e.target.value })}
                                    />
                                </div>

                                <div className="flex justify-end gap-4">
                                    <button onClick={() => setSelectedRequest(null)} className="px-8 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">Discard</button>
                                    <button
                                        onClick={() => updateMutation.mutate({ id: selectedRequest._id, data: selectedRequest })}
                                        className="bg-shifa-blue text-white px-10 py-5 rounded-[2rem] font-black uppercase tracking-widest text-xs shadow-2xl shadow-shifa-blue/30 flex items-center gap-3 hover:scale-105 transition-all"
                                    >
                                        <CheckCircle className="w-5 h-5" /> Submit Proposal
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CustomFeatureRequests;
