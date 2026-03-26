import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    Plus,
    Check,
    X,
    TrendingUp,
    Users,
    Package,
    ArrowUpRight,
    ArrowDownRight,
    Search,
    Filter,
    CreditCard,
    DollarSign,
    Calendar,
    AlertCircle,
    Store
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import Skeleton from '../../components/ui/Skeleton';

const AdminSubscriptions = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const [page, setPage] = useState(1);

    const { data: stats, isLoading: statsLoading } = useQuery({
        queryKey: ['admin-subscription-stats'],
        queryFn: async () => {
            const res = await api.get('/super-admin/stats');
            return res.data;
        }
    });

    const { data, isLoading: storesLoading } = useQuery({
        queryKey: ['admin-stores-list', page, searchTerm, statusFilter],
        queryFn: async () => {
            const res = await api.get(`/super-admin/stores?page=${page}&limit=10&search=${searchTerm}&status=${statusFilter === 'all' ? '' : statusFilter}`);
            return res.data;
        }
    });

    const stores = data?.stores || [];
    const totalPages = data?.totalPages || 1;

    // Server-side filtering is now handled by the API call, but we keep this as a safety fallback
    const filteredStores = stores;

    const statCards = [
        {
            label: 'Estimated MRR',
            value: `PKR ${stats?.mrr?.toLocaleString() || 0}`,
            icon: DollarSign,
            color: 'text-emerald-500',
            bg: 'bg-emerald-50',
            detail: 'Monthly Recurring Revenue'
        },
        {
            label: 'Active Stores',
            value: stats?.activeStores || 0,
            icon: Store,
            color: 'text-shifa-blue',
            bg: 'bg-blue-50',
            detail: `${stats?.totalStores || 0} Total Registered`
        },
        {
            label: 'Expired / Grace',
            value: stats?.expiredStores || 0,
            icon: AlertCircle,
            color: 'text-rose-500',
            bg: 'bg-rose-50',
            detail: 'Action required'
        },
        {
            label: 'Pending Approvals',
            value: stats?.pendingApproval || 0,
            icon: Calendar,
            color: 'text-amber-500',
            bg: 'bg-amber-50',
            detail: 'New registrations'
        }
    ];

    if (statsLoading || storesLoading) {
        return (
            <div className="space-y-8 animate-pulse">
                <div className="h-20 bg-slate-100 rounded-[2rem] w-1/3" />
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {[1, 2, 3, 4].map(i => <div key={i} className="h-40 bg-slate-50 rounded-[2.5rem]" />)}
                </div>
                <div className="h-96 bg-slate-50 rounded-[3rem]" />
            </div>
        );
    }

    return (
        <div className="space-y-10 p-1">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Subscription Stats</h1>
                    <p className="text-slate-500 font-medium mt-1">Real-time platform performance and customer lifecycle monitoring.</p>
                </div>
                <div className="bg-white px-6 py-3 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className="text-right">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Total GTV</p>
                        <p className="text-lg font-black text-slate-900 leading-none">PKR {stats?.totalRevenue?.toLocaleString() || 0}</p>
                    </div>
                    <div className="w-10 h-10 bg-shifa-blue text-white rounded-xl flex items-center justify-center shadow-lg shadow-shifa-blue/20">
                        <TrendingUp className="w-5 h-5" />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {statCards.map((stat, i) => (
                    <motion.div
                        key={i}
                        whileHover={{ y: -5 }}
                        className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 relative overflow-hidden group"
                    >
                        <div className={`w-14 h-14 ${stat.bg} rounded-3xl flex items-center justify-center mb-6 shadow-sm`}>
                            <stat.icon className={`w-7 h-7 ${stat.color}`} />
                        </div>
                        <p className="text-slate-400 font-black text-[10px] uppercase tracking-[0.2em] mb-1">{stat.label}</p>
                        <h3 className="text-3xl font-black text-slate-900 tracking-tight mb-2">{stat.value}</h3>
                        <p className="text-xs text-slate-400 font-bold">{stat.detail}</p>
                    </motion.div>
                ))}
            </div>

            <div className="bg-white rounded-[3rem] border border-slate-100 shadow-2xl shadow-slate-200/40 overflow-hidden">
                <div className="p-10 border-b border-slate-50 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">Customer Lifecycle Root</h3>

                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="relative group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search pharmacy..."
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value);
                                    setPage(1);
                                }}
                                className="pl-12 pr-6 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:bg-white focus:border-shifa-blue/30 outline-none transition-all font-bold text-sm min-w-[300px]"
                            />
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            className="px-6 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none font-black text-xs uppercase tracking-widest cursor-pointer"
                        >
                            <option value="all">All Status</option>
                            <option value="active">Active</option>
                            <option value="trial">Trial</option>
                            <option value="expired">Expired</option>
                            <option value="blocked">Blocked</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/50">
                                <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Pharmacy</th>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Owner</th>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Expiry</th>
                                <th className="px-10 py-6 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Growth</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filteredStores?.map((store) => (
                                <tr key={store._id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="px-10 py-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center font-black text-slate-400 group-hover:bg-shifa-blue group-hover:text-white transition-all">
                                                {store.name[0]}
                                            </div>
                                            <div>
                                                <p className="font-black text-slate-900 leading-none mb-1">{store.name}</p>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{store.address?.slice(0, 20)}...</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <p className="text-sm font-bold text-slate-700 leading-none mb-1">{store.ownerId?.name || 'Unknown'}</p>
                                        <p className="text-[10px] text-slate-400 font-bold">{store.ownerId?.email}</p>
                                    </td>
                                    <td className="px-8 py-6">
                                        <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${store.subscriptionStatus === 'active' ? 'bg-emerald-50 text-emerald-600' :
                                            store.subscriptionStatus === 'expired' ? 'bg-rose-50 text-rose-600' :
                                                'bg-amber-50 text-amber-600'
                                            }`}>
                                            <div className={`w-1.5 h-1.5 rounded-full ${store.subscriptionStatus === 'active' ? 'bg-emerald-500' :
                                                store.subscriptionStatus === 'expired' ? 'bg-rose-500' :
                                                    'bg-amber-500'
                                                }`} />
                                            {store.subscriptionStatus}
                                        </span>
                                    </td>
                                    <td className="px-8 py-6">
                                        <p className="text-sm font-black text-slate-900">{store.subscriptionExpiryDate ? new Date(store.subscriptionExpiryDate).toLocaleDateString() : 'N/A'}</p>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Auto-Renewal: Off</p>
                                    </td>
                                    <td className="px-10 py-6 text-right">
                                        <button
                                            onClick={() => window.location.href = `/admin/stores/edit/${store._id}`}
                                            className="bg-slate-900 text-white px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-slate-900/10"
                                        >
                                            Inspect Store
                                        </button>
                                    </td>
                                </tr>
                            ))}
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
        </div>
    );
};

export default AdminSubscriptions;
