import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Briefcase,
    Zap,
    Database,
    Globe,
    Plus,
    X,
    Filter,
    Search,
    MessageSquare,
    CheckCircle2,
    Clock,
    DollarSign,
    Rocket,
    PlusCircle,
    ArrowRight,
    ScanLine,
    Cloud,
    Server,
    Hammer,
    Shield,
    Monitor
} from 'lucide-react';

const ICONS = { ScanLine, Cloud, Server, Hammer, Zap, Shield, Monitor };
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const StoreAddons = () => {
    const queryClient = useQueryClient();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newRequest, setNewRequest] = useState({ title: '', description: '', priority: 'medium' });

    const { data: store } = useQuery({
        queryKey: ['my-store'],
        queryFn: async () => {
            const res = await api.get('/store/me');
            return res.data;
        }
    });

    const { data: requests, isLoading: requestsLoading } = useQuery({
        queryKey: ['my-custom-requests'],
        queryFn: async () => {
            const res = await api.get('/store/custom-requests');
            return res.data;
        }
    });

    const { data: marketplaceAddons, isLoading: addonsLoading } = useQuery({
        queryKey: ['marketplace-addons'],
        queryFn: async () => {
            const res = await api.get('/store/marketplace/addons');
            return res.data;
        }
    });

    const createRequestMutation = useMutation({
        mutationFn: (data) => api.post('/store/custom-requests', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['my-custom-requests']);
            toast.success('Feature request submitted successfully!');
            setIsModalOpen(false);
            setNewRequest({ title: '', description: '', priority: 'medium' });
        },
        onError: (err) => {
            toast.error(`Error: ${err.response?.data?.msg || err.message}`);
        }
    });

    const handleActivateAddon = (addon) => {
        createRequestMutation.mutate({
            title: `[ADDON] ${addon.key}`,
            description: `Auto-generated request for ${addon.title}. Please review and activate.`,
            priority: 'medium'
        });
    };



    const getStatusColor = (status) => {
        switch (status) {
            case 'pending': return 'bg-amber-100 text-amber-700 border-amber-200';
            case 'quoted': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'in-progress': return 'bg-shifa-blue text-white border-transparent';
            case 'completed': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
            case 'rejected': return 'bg-rose-100 text-rose-700 border-rose-200';
            default: return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    if (store && store.marketplaceEnabled === false) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-6">
                <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center text-slate-400">
                    <Zap className="w-10 h-10" />
                </div>
                <div>
                    <h2 className="text-2xl font-black text-slate-900">Marketplace Unavailable</h2>
                    <p className="text-slate-500 font-medium">The Marketplace & Add-ons feature has not been released yet or is currently under maintenance.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-12 pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Briefcase className="text-shifa-blue w-10 h-10" />
                        Marketplace & Add-ons
                    </h1>
                    <p className="text-slate-500 font-medium mt-2">Professional services and custom feature management.</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-sm flex items-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 active:scale-95"
                >
                    <PlusCircle className="w-5 h-5" /> Request Custom Feature
                </button>
            </div>

            {/* Optional Extras Section */}
            <div className="space-y-6">
                <div className="flex items-center gap-3 px-2">
                    <Zap className="w-6 h-6 text-shifa-blue" />
                    <h2 className="text-2xl font-black text-slate-800">Premium Add-ons</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {addonsLoading ? (
                        <div className="col-span-full py-10 text-center animate-pulse text-slate-300 font-black uppercase tracking-widest text-[10px]">Syncing Catalog...</div>
                    ) : marketplaceAddons?.map((addon) => {
                        const isActivated = store?.optionalExtras?.[addon.key];
                        return (
                            <div
                                key={addon._id}
                                className={`bg-white rounded-[3rem] border p-10 transition-all flex flex-col h-full group relative overflow-hidden ${isActivated ? 'border-indigo-600 shadow-2xl shadow-indigo-100' : 'border-slate-100 hover:border-indigo-100 hover:shadow-2xl hover:shadow-slate-200/50'
                                    }`}
                            >
                                <div className={`absolute top-0 right-0 p-8 font-black text-4xl opacity-[0.02] group-hover:opacity-[0.05] transition-opacity`}>#ADDON</div>
                                <div className={`w-16 h-16 rounded-[1.5rem] bg-${addon.color}-50 flex items-center justify-center text-${addon.color}-600 mb-8 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-lg shadow-${addon.color}-100/50`}>
                                    {React.createElement(ICONS[addon.icon] || Zap, { className: "w-8 h-8" })}
                                </div>
                                <h3 className="text-xl font-black text-slate-900 mb-2 leading-tight">{addon.title}</h3>
                                <p className="text-slate-500 text-sm font-medium mb-6 flex-1 italic">{addon.description}</p>

                                <div className="mt-auto space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pricing</span>
                                        <span className="font-black text-slate-900">{addon.price}</span>
                                    </div>
                                    {isActivated ? (
                                        <div className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-50 text-emerald-600 rounded-xl font-black text-xs uppercase tracking-widest border border-emerald-100">
                                            <CheckCircle2 className="w-4 h-4" /> Already Activated
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => handleActivateAddon(addon)}
                                            className="w-full py-4 bg-slate-900 text-white rounded-[1.5rem] font-black text-[10px] uppercase tracking-[0.2em] hover:bg-indigo-600 transition-all shadow-xl shadow-slate-200 active:scale-95"
                                        >
                                            Request Activation
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Custom Features Section */}
            <div className="space-y-6">
                <div className="flex items-center justify-between px-2">
                    <div className="flex items-center gap-3">
                        <MessageSquare className="w-6 h-6 text-shifa-blue" />
                        <h2 className="text-2xl font-black text-slate-800">Custom Feature Registry</h2>
                    </div>
                    {requests?.length > 0 && (
                        <span className="text-xs font-black text-slate-400 uppercase tracking-widest bg-slate-100 px-3 py-1 rounded-full">
                            {requests.length} Requests
                        </span>
                    )}
                </div>

                {requestsLoading ? (
                    <div className="p-20 text-center animate-pulse text-slate-300 font-black uppercase tracking-widest">Syncing with Tech Team...</div>
                ) : requests?.length > 0 ? (
                    <div className="grid gap-4">
                        {requests.map((req) => (
                            <div key={req._id} className="bg-white p-6 rounded-[2rem] border border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-6 hover:shadow-xl hover:border-shifa-blue/30 transition-all">
                                <div className="space-y-3 flex-1">
                                    <div className="flex items-center gap-3">
                                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter border ${getStatusColor(req.status)}`}>
                                            {req.status}
                                        </span>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                            <Clock className="w-3 h-3" /> {new Date(req.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <h4 className="text-lg font-black text-slate-900 leading-tight">{req.title}</h4>
                                    <p className="text-slate-500 text-sm font-medium line-clamp-1">{req.description}</p>
                                </div>
                                <div className="flex items-center gap-8 px-4 border-l border-slate-50">
                                    {req.quotedPrice > 0 && (
                                        <div className="text-right">
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Quote</p>
                                            <p className="text-xl font-black text-shifa-blue">PKR {req.quotedPrice.toLocaleString()}</p>
                                        </div>
                                    )}
                                    <button className="p-3 bg-slate-50 rounded-2xl text-slate-400 hover:text-shifa-blue hover:bg-shifa-blue/5 transition-all">
                                        <ArrowRight className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-slate-50 border-4 border-dashed border-slate-100 rounded-[3rem] p-20 text-center">
                        <Rocket className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                        <h3 className="text-xl font-black text-slate-400 uppercase tracking-widest">No Custom Requests Built Yet</h3>
                        <p className="text-slate-400 font-medium mt-2">Need something special? Our dev team is ready to build it for you.</p>
                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="mt-8 px-8 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl font-black text-sm uppercase tracking-widest hover:border-shifa-blue hover:text-shifa-blue transition-all active:scale-95"
                        >
                            Submit First Proposal
                        </button>
                    </div>
                )}
            </div>

            {/* Request Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsModalOpen(false)}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl relative z-10 overflow-hidden"
                        >
                            <div className="p-10 space-y-8">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Feature Proposal</h2>
                                    <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X /></button>
                                </div>

                                <div className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Feature Title</label>
                                        <input
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 focus:bg-white focus:border-shifa-blue outline-none transition-all font-bold"
                                            placeholder="e.g. WhatsApp Integration for Reports"
                                            value={newRequest.title}
                                            onChange={(e) => setNewRequest({ ...newRequest, title: e.target.value })}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Detailed Description</label>
                                        <textarea
                                            className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-[2rem] text-slate-800 focus:bg-white focus:border-shifa-blue outline-none transition-all font-bold min-h-[150px] resize-none"
                                            placeholder="Explain how this feature should work and why it's important for your pharmacy..."
                                            value={newRequest.description}
                                            onChange={(e) => setNewRequest({ ...newRequest, description: e.target.value })}
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Business Priority</label>
                                            <select
                                                className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 focus:bg-white focus:border-shifa-blue outline-none transition-all font-bold appearance-none"
                                                value={newRequest.priority}
                                                onChange={(e) => setNewRequest({ ...newRequest, priority: e.target.value })}
                                            >
                                                <option value="low">Standard Improvement</option>
                                                <option value="medium">Important Business Need</option>
                                                <option value="high">High Revenue Impact</option>
                                                <option value="urgent">Critical Blocker</option>
                                            </select>
                                        </div>
                                        <div className="flex flex-col justify-end">
                                            <p className="text-[10px] text-slate-400 font-medium italic mb-2">Our team will review this and provide a quote within 24-48 hours.</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-6 border-t border-slate-50 flex justify-end gap-4">
                                    <button
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs text-slate-400 hover:bg-slate-50"
                                    >
                                        Later
                                    </button>
                                    <button
                                        onClick={() => createRequestMutation.mutate(newRequest)}
                                        disabled={createRequestMutation.isPending || !newRequest.title || !newRequest.description}
                                        className="bg-shifa-blue text-white px-10 py-5 rounded-[2rem] font-black uppercase tracking-widest text-xs shadow-2xl shadow-shifa-blue/30 flex items-center gap-3 hover:scale-105 transition-all disabled:opacity-50 disabled:hover:scale-100"
                                    >
                                        {createRequestMutation.isPending ? 'Syncing Proposal...' : 'Submit to Tech Team'}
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

export default StoreAddons;
