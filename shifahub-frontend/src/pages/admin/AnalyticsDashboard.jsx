// src/pages/admin/AnalyticsDashboard.jsx
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    TrendingUp,
    DollarSign,
    Store,
    Users,
    AlertCircle,
    Award
} from 'lucide-react';
import {
    LineChart,
    Line,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts';
import api from '../../utils/axios';

const AnalyticsDashboard = () => {
    // Fetch analytics data
    const { data: overview } = useQuery({
        queryKey: ['analytics-overview'],
        queryFn: async () => {
            const res = await api.get('/analytics/overview');
            return res.data.overview;
        }
    });

    const { data: revenue } = useQuery({
        queryKey: ['analytics-revenue'],
        queryFn: async () => {
            const res = await api.get('/analytics/revenue');
            return res.data;
        }
    });

    const { data: growth } = useQuery({
        queryKey: ['analytics-growth'],
        queryFn: async () => {
            const res = await api.get('/analytics/store-growth');
            return res.data;
        }
    });

    const { data: topStores } = useQuery({
        queryKey: ['analytics-top-stores'],
        queryFn: async () => {
            const res = await api.get('/analytics/top-stores');
            return res.data.topStores;
        }
    });

    const { data: subscriptions } = useQuery({
        queryKey: ['analytics-subscriptions'],
        queryFn: async () => {
            const res = await api.get('/analytics/subscriptions');
            return res.data;
        }
    });

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-PK', {
            style: 'currency',
            currency: 'PKR',
            minimumFractionDigits: 0
        }).format(amount);
    };

    const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
        >
            {/* Header */}
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                    <TrendingUp className="text-shifa-blue w-10 h-10" />
                    Advanced Analytics
                </h1>
                <p className="text-slate-500 font-medium mt-1 ml-1">
                    Platform performance and business insights
                </p>
            </div>

            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-[2rem] text-white shadow-xl">
                    <Store className="w-8 h-8 mb-3 opacity-80" />
                    <p className="text-blue-100 text-sm font-bold mb-1">Total Stores</p>
                    <p className="text-4xl font-black">{overview?.totalStores || 0}</p>
                    <p className="text-blue-100 text-xs font-bold mt-2">
                        {overview?.activeStores || 0} active
                    </p>
                </div>

                <div className="bg-gradient-to-br from-green-500 to-green-600 p-6 rounded-[2rem] text-white shadow-xl">
                    <DollarSign className="w-8 h-8 mb-3 opacity-80" />
                    <p className="text-green-100 text-sm font-bold mb-1">Total Revenue</p>
                    <p className="text-4xl font-black">{formatCurrency(overview?.totalRevenue || 0)}</p>
                    <p className="text-green-100 text-xs font-bold mt-2">
                        All time
                    </p>
                </div>

                <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-6 rounded-[2rem] text-white shadow-xl">
                    <Users className="w-8 h-8 mb-3 opacity-80" />
                    <p className="text-purple-100 text-sm font-bold mb-1">Total Users</p>
                    <p className="text-4xl font-black">{overview?.totalUsers || 0}</p>
                    <p className="text-purple-100 text-xs font-bold mt-2">
                        Store owners & staff
                    </p>
                </div>

                <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-6 rounded-[2rem] text-white shadow-xl">
                    <TrendingUp className="w-8 h-8 mb-3 opacity-80" />
                    <p className="text-orange-100 text-sm font-bold mb-1">Monthly Revenue</p>
                    <p className="text-4xl font-black">{formatCurrency(overview?.monthlyRevenue || 0)}</p>
                    <p className="text-orange-100 text-xs font-bold mt-2">
                        This month
                    </p>
                </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Revenue Trend */}
                <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                    <h2 className="text-2xl font-black text-slate-900 mb-6">Revenue Trend</h2>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={revenue?.monthlyRevenue || []}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis
                                dataKey="_id.month"
                                tickFormatter={(month) => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month - 1]}
                            />
                            <YAxis tickFormatter={(value) => `Rs ${value / 1000}k`} />
                            <Tooltip
                                formatter={(value) => formatCurrency(value)}
                                labelFormatter={(month) => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month - 1]}
                            />
                            <Legend />
                            <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={3} name="Revenue" />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Store Growth */}
                <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                    <h2 className="text-2xl font-black text-slate-900 mb-6">Store Growth</h2>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={growth?.storeGrowth || []}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis
                                dataKey="_id.month"
                                tickFormatter={(month) => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month - 1]}
                            />
                            <YAxis />
                            <Tooltip
                                labelFormatter={(month) => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month - 1]}
                            />
                            <Legend />
                            <Bar dataKey="count" fill="#10b981" name="New Stores" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Revenue by Plan */}
                <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                    <h2 className="text-2xl font-black text-slate-900 mb-6">Revenue by Plan</h2>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={revenue?.revenueByPlan || []}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ _id, percent }) => `${_id} ${(percent * 100).toFixed(0)}%`}
                                outerRadius={100}
                                fill="#8884d8"
                                dataKey="revenue"
                            >
                                {revenue?.revenueByPlan?.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(value) => formatCurrency(value)} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                {/* Subscription Status */}
                <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                    <h2 className="text-2xl font-black text-slate-900 mb-6">Subscription Status</h2>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={growth?.subscriptionBreakdown || []}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ _id, percent }) => `${_id} ${(percent * 100).toFixed(0)}%`}
                                outerRadius={100}
                                fill="#8884d8"
                                dataKey="count"
                            >
                                {growth?.subscriptionBreakdown?.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Top Performing Stores */}
            <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                <h2 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-3">
                    <Award className="text-yellow-500 w-7 h-7" />
                    Top Performing Stores
                </h2>
                <div className="space-y-3">
                    {topStores?.map((store, index) => (
                        <div key={store._id} className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl hover:bg-slate-100 transition-colors">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-shifa-blue/10 rounded-xl flex items-center justify-center">
                                    <span className="font-black text-shifa-blue">#{index + 1}</span>
                                </div>
                                <div>
                                    <p className="font-black text-slate-900">{store.storeName}</p>
                                    <p className="text-sm text-slate-500 font-bold">{store.storeAddress}</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="font-black text-shifa-blue text-lg">{formatCurrency(store.totalSales)}</p>
                                <p className="text-sm text-slate-500 font-bold">{store.transactionCount} transactions</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Alerts */}
            {subscriptions?.expiringSoon > 0 && (
                <div className="bg-orange-50 border-2 border-orange-200 p-6 rounded-[2rem] flex items-center gap-4">
                    <AlertCircle className="w-8 h-8 text-orange-600" />
                    <div>
                        <p className="font-black text-orange-900 text-lg">
                            {subscriptions.expiringSoon} subscriptions expiring soon
                        </p>
                        <p className="text-orange-700 font-bold">
                            Review and contact stores for renewal
                        </p>
                    </div>
                </div>
            )}
        </motion.div>
    );
};

export default AnalyticsDashboard;
