import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Store, TrendingUp, ShoppingBag, DollarSign, ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../../utils/axios';

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [statsRes, activityRes] = await Promise.all([
                    api.get('/super-admin/stats'),
                    api.get('/super-admin/recent-activity')
                ]);
                setStats(statsRes.data);
                setActivities(activityRes.data);
            } catch (err) {
                console.error('Error fetching dashboard data:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const statCards = [
        {
            title: 'Total Stores',
            value: stats?.totalStores || 0,
            icon: Store,
            color: 'text-blue-600',
            bg: 'bg-blue-100',
            subtitle: `${stats?.activeStores || 0} Active / ${stats?.expiredStores || 0} Expired`,
            filter: 'all'
        },
        {
            title: 'Monthly Revenue (MRR)',
            value: `Rs. ${stats?.mrr?.toLocaleString() || 0}`,
            icon: TrendingUp,
            color: 'text-emerald-600',
            bg: 'bg-emerald-100',
            subtitle: 'Projected monthly income',
            filter: 'paid'
        },
        {
            title: 'Total Revenue (GTV)',
            value: `Rs. ${stats?.totalRevenue?.toLocaleString() || 0}`,
            icon: DollarSign,
            color: 'text-green-600',
            bg: 'bg-green-100',
            subtitle: 'Global Transaction Volume'
        },
        {
            title: 'Pending Payments',
            value: stats?.pendingPayments || 0,
            icon: DollarSign,
            color: 'text-rose-600',
            bg: 'bg-rose-100',
            subtitle: 'Awaiting verification',
            action: () => navigate('/admin/payments')
        },
        {
            title: 'Pending Approvals',
            value: stats?.pendingApproval || 0,
            icon: ShieldAlert,
            color: 'text-amber-600',
            bg: 'bg-amber-100',
            subtitle: 'New store requests',
            filter: 'pending'
        },
    ];

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[calc(100vh-200px)]">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-shifa-blue border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-slate-500 font-bold animate-pulse">Loading Platform Data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8 p-1">
            <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Platform Overview</h1>
                    <p className="text-slate-500 font-medium mt-1">Real-time statistics for ShifaHub Medical Store Network</p>
                </div>
                <div className="bg-white px-6 py-3 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-shifa-green animate-pulse" />
                    <span className="text-sm font-black text-slate-800 uppercase tracking-widest">Network Live</span>
                </div>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {statCards.map((card, index) => (
                    <motion.div
                        key={card.title}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        onClick={() => {
                            if (card.action) card.action();
                            else if (card.filter) navigate('/admin/stores', { state: { filter: card.filter } });
                        }}
                        className={`bg-white p-8 rounded-4xl shadow-xl shadow-slate-200/40 border border-slate-50 hover:shadow-2xl hover:shadow-slate-300/40 transition-all group overflow-hidden relative ${card.filter || card.action ? 'cursor-pointer animate-in' : ''}`}
                    >
                        <div className={`absolute top-0 right-0 w-24 h-24 ${card.bg} rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity`} />
                        <div className="flex flex-col gap-4 relative z-10">
                            <div className={`${card.bg} w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg shadow-black/5`}>
                                <card.icon className={`w-7 h-7 ${card.color}`} />
                            </div>
                            <div>
                                <p className="text-sm font-black text-slate-400 uppercase tracking-widest mb-1">{card.title}</p>
                                <h3 className="text-3xl font-black text-slate-900">{card.value}</h3>
                                {card.subtitle && (
                                    <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-wider">{card.subtitle}</p>
                                )}
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-50">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Recent Activity</h3>
                            <p className="text-slate-400 text-sm font-bold mt-1">Latest platform events and registrations</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {activities.length > 0 ? activities.map((activity, index) => (
                            <motion.div
                                key={activity.id}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.05 }}
                                className="flex items-center justify-between p-5 bg-slate-50/50 rounded-2xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100 group"
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${activity.type === 'store' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'}`}>
                                        {activity.type === 'store' ? <Store className="w-6 h-6" /> : <Users className="w-6 h-6" />}
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-slate-800 group-hover:text-shifa-blue transition-colors">{activity.title}</p>
                                        <p className="text-xs text-slate-500 font-bold">{activity.subtitle}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">{new Date(activity.time).toLocaleDateString()}</p>
                                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">{new Date(activity.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                </div>
                            </motion.div>
                        )) : (
                            <div className="text-center py-10">
                                <p className="text-slate-400 font-bold">No recent activity detected.</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-8">
                    <div className="bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl shadow-slate-900/20 text-white relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-shifa-green/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                        <div className="relative z-10">
                            <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mb-6 border border-white/10">
                                <TrendingUp className="w-7 h-7 text-shifa-green" />
                            </div>
                            <h3 className="text-2xl font-black tracking-tight mb-2">Network Growth</h3>
                            <p className="text-slate-400 text-sm font-bold leading-relaxed mb-6">
                                Your platform is actively growing with {stats?.totalStores} pharmacies and {stats?.totalUsers} connected professionals.
                            </p>
                            <div className="pt-6 border-t border-white/10 flex items-center justify-between">
                                <div>
                                    <p className="text-2xl font-black text-shifa-green">{stats?.totalSalesCount?.toLocaleString()}</p>
                                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Global Transactions</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-2xl font-black text-white">Rs. {(stats?.totalRevenue / 1000000).toFixed(1)}M</p>
                                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Total GTV</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
