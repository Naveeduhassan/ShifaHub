import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LayoutDashboard,
    TrendingUp,
    ShoppingCart,
    Package,
    AlertTriangle,
    ArrowUpRight,
    ArrowDownRight,
    Users,
    Clock,
    DollarSign,
    Briefcase,
    Sparkles,
    Cpu,
    ArrowRight,
    Bell,
    X,
    ShieldAlert,
    Database,
    Globe
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import Skeleton from '../../components/ui/Skeleton';
import OnboardingTour from '../../components/help/OnboardingTour';
import ContextualHelp from '../../components/help/ContextualHelp';



const StoreDashboard = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const navigate = useNavigate();

    const { data: stats, isLoading: statsLoading } = useQuery({
        queryKey: ['store-stats'],
        queryFn: async () => {
            const res = await api.get('/store/stats');
            return res.data;
        }
    });

    const [activeTab, setActiveTab] = useState('sales');
    const [visibleBroadcasts, setVisibleBroadcasts] = useState([]);
    const [showOnboarding, setShowOnboarding] = useState(false);

    const { data: user, refetch: refetchUser } = useQuery({
        queryKey: ['user-profile'],
        queryFn: async () => {
            const res = await api.get('/auth/me');
            return res.data;
        }
    });


    useEffect(() => {
        if (user && user.hasCompletedOnboarding === false && user.role === 'owner') {
            setShowOnboarding(true);
        }
    }, [user]);

    useEffect(() => {
        if (stats?.broadcasts?.length > 0) {
            setVisibleBroadcasts(stats.broadcasts);

            // Auto-dismiss after 15 seconds
            const timer = setTimeout(() => {
                setVisibleBroadcasts([]);
            }, 15000);

            return () => clearTimeout(timer);
        }
    }, [stats?.broadcasts]);

    const handleDismiss = (id) => {
        setVisibleBroadcasts(prev => prev.filter(b => b._id !== id));
    };

    const { data: recentSales, isLoading: salesLoading } = useQuery({
        queryKey: ['recent-sales'],
        queryFn: async () => {
            const res = await api.get('/sale', { params: { limit: 5 } });
            return res.data.sales;
        }
    });

    const { data: recentExpenses, isLoading: expensesLoading } = useQuery({
        queryKey: ['recent-expenses'],
        queryFn: async () => {
            const res = await api.get('/expenses', { params: { limit: 5 } });
            return res.data.expenses;
        }
    });

    const { data: expiringMedicines, isLoading: expiryLoading, refetch: refetchExpiringMedicines } = useQuery({
        queryKey: ['expiring-medicines'],
        queryFn: async () => {
            const res = await api.get('/medicine/expiring');
            return res.data.medicines;
        }
    });

    // Handler for Run Expiry Check button
    const handleExpiryCheck = async () => {
        try {
            const result = await refetchExpiringMedicines();
            if (result.isSuccess) {
                const count = result.data?.length || 0;
                toast.success(
                    count > 0
                        ? `Found ${count} expiring medicine${count > 1 ? 's' : ''}`
                        : 'No expiring medicines found',
                    { duration: 3000 }
                );
            }
        } catch (error) {
            console.error('Expiry check error:', error);
            toast.error('Failed to check expiring medicines. Please try again.');
        }
    };

    const isLoss = stats?.netProfit < 0;


    const statCards = [
        {
            label: t('dailyRevenue', "Today's Revenue"),
            value: `PKR ${stats?.todaySales?.toLocaleString() || 0}`,
            icon: TrendingUp,
            delta: (stats?.todayCount || 0) + ' ' + t('sales'),
            positive: true,
            color: 'text-shifa-blue',
            bg: 'bg-blue-50',
            path: '/dashboard/sales'
        },
        {
            label: t('monthlyRevenue', "Monthly Revenue"),
            value: `PKR ${stats?.monthlySales?.toLocaleString() || 0}`,
            icon: ShoppingCart,
            delta: `Gross: PKR ${stats?.grossProfit?.toLocaleString() || 0}`,
            positive: true,
            color: 'text-shifa-green',
            bg: 'bg-green-50',
            path: '/dashboard/sales'
        },
        {
            label: t('monthlyExpenses', "Monthly Expenses"),
            value: `PKR ${stats?.monthlyExpenses?.toLocaleString() || 0}`,
            icon: Briefcase,
            delta: `Today: PKR ${stats?.todayExpenses?.toLocaleString() || 0}`,
            positive: false,
            color: 'text-rose-500',
            bg: 'bg-rose-50',
            path: '/dashboard/expenses'
        },
        {
            label: isLoss ? t('netLoss', "Net Loss") : t('netProfit', "Net Profit"),
            value: `PKR ${Math.abs(stats?.netProfit || 0).toLocaleString()}`,
            icon: DollarSign,
            delta: 'Rev - COGS - Exp',
            positive: !isLoss,
            color: isLoss ? 'text-rose-600' : 'text-emerald-600',
            bg: isLoss ? 'bg-rose-50' : 'bg-emerald-50',
            path: '/dashboard/reports'
        },
        {
            label: t('lowStock'),
            value: stats?.lowStockCount || 0,
            icon: Package,
            delta: 'Check soon',
            positive: false,
            color: 'text-amber-600',
            bg: 'bg-amber-50',
            path: '/dashboard/medicines?filter=low_stock'
        },
        {
            label: t('expiringSoon'),
            value: stats?.expiringCount || 0,
            icon: AlertTriangle,
            delta: `${stats?.alertDays || 30} days`,
            positive: false,
            color: 'text-rose-500',
            bg: 'bg-rose-50',
            path: '/dashboard/medicines?filter=expiring'
        }
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-4 md:p-8 space-y-10 min-h-screen pb-20 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            {showOnboarding && (
                <OnboardingTour onComplete={() => {
                    setShowOnboarding(false);
                    refetchUser();
                }} />
            )}
            {/* Header: Greeting & Quick Stats */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <LayoutDashboard className="text-shifa-blue w-10 h-10" />
                        {t('dashboard')}
                        <ContextualHelp articleId="User Roles & Security" />
                    </h1>
                    <div className="text-slate-500 font-medium mt-1 ml-1 flex items-center gap-2">
                        {t('welcomeBack')}
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-shifa-green opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-shifa-green"></span>
                        </span>
                        <span className="text-shifa-green font-black uppercase text-[10px] tracking-widest">{t('liveUpdates')}</span>
                    </div>
                </div>

                <div className="bg-white px-6 py-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className={isRtl ? 'text-left' : 'text-right'}>
                        {statsLoading ? (
                            <>
                                <Skeleton width="60px" height="0.6rem" className="mb-2" />
                                <Skeleton width="80px" height="1.2rem" />
                            </>
                        ) : (
                            <>
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{t('currentTime')}</p>
                                <p className="text-lg font-black text-slate-900 leading-none">
                                    {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                            </>
                        )}
                    </div>
                    <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center border border-slate-100">
                        <Clock className="text-slate-400 w-5 h-5" />
                    </div>
                </div>
            </div>

            {/* Global Backup Risk Banner */}
            {(() => {
                const lastDate = stats?.backupSettings?.lastBackupDate ? new Date(stats.backupSettings.lastBackupDate) : null;
                const isOutdated = lastDate ? (new Date() - lastDate) / (1000 * 60 * 60 * 24) > 10 : true;
                const status = stats?.backupSettings?.lastBackupStatus;

                if (isOutdated && status === 'success') {
                    return (
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-4 bg-amber-500 text-white rounded-2xl flex items-center justify-between shadow-lg shadow-amber-500/20 mb-2"
                        >
                            <div className="flex items-center gap-3">
                                <ShieldAlert className="w-6 h-6 animate-pulse" />
                                <div>
                                    <p className="font-black text-sm">Backup Highly Outdated</p>
                                    <p className="text-[10px] font-bold opacity-80">Your database hasn't been snapshot in over 10 days. Risk of data loss detected.</p>
                                </div>
                            </div>
                            <button
                                onClick={() => navigate('/dashboard/settings?tab=backup')}
                                className="px-5 py-2 bg-white text-amber-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-colors shadow-sm"
                            >
                                Secure Now
                            </button>
                        </motion.div>
                    );
                }
                return null;
            })()}

            {/* Global Broadcasts */}
            <AnimatePresence>
                {visibleBroadcasts?.length > 0 && (
                    <div className="space-y-4">
                        {visibleBroadcasts.map((broadcast) => (
                            <motion.div
                                key={broadcast._id}
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className={`p-6 rounded-[2rem] border-2 flex items-start gap-5 relative overflow-hidden group ${broadcast.type === 'danger' || broadcast.type === 'maintenance'
                                    ? 'bg-rose-50 border-rose-200 text-rose-900 shadow-lg shadow-rose-500/10'
                                    : broadcast.type === 'warning'
                                        ? 'bg-amber-50 border-amber-200 text-amber-900 shadow-lg shadow-amber-500/10'
                                        : 'bg-shifa-blue/5 border-shifa-blue/20 text-slate-900 shadow-lg shadow-shifa-blue/5'
                                    }`}
                            >
                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${broadcast.type === 'danger' || broadcast.type === 'maintenance' ? 'bg-rose-500 text-white' :
                                    broadcast.type === 'warning' ? 'bg-amber-500 text-white' : 'bg-shifa-blue text-white'
                                    }`}>
                                    <Bell className="w-7 h-7" />
                                </div>
                                <div className="flex-1">
                                    <div className="flex items-center justify-between mb-1">
                                        <h3 className="text-xl font-black tracking-tight">{broadcast.title}</h3>
                                        <span className="text-[10px] font-black uppercase tracking-widest opacity-40">
                                            {new Date(broadcast.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <p className="font-medium text-sm leading-relaxed opacity-80">{broadcast.message}</p>
                                </div>
                                <button
                                    onClick={() => handleDismiss(broadcast._id)}
                                    className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/5 transition-colors text-slate-400 hover:text-slate-600"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                                <div className="absolute top-0 right-12 p-4 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
                                    <Sparkles className="w-12 h-12" />
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </AnimatePresence>

            {/* Subscription Alert Banner */}
            {stats?.subscriptionAlert && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${stats.subscriptionAlert.type === 'danger'
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                >
                    <div className="flex items-center gap-3">
                        <AlertTriangle className="w-6 h-6 shrink-0" />
                        <div>
                            <p className="font-bold">
                                {stats.subscriptionAlert.status === 'grace_period'
                                    ? (isRtl ? 'گریس پیریڈ فعال ہے' : 'Grace Period Active')
                                    : stats.subscriptionAlert.type === 'danger'
                                        ? (isRtl ? 'سبسکرپشن ختم ہو گئی ہے' : 'Subscription Expired')
                                        : (isRtl ? 'توجہ فرمائیں' : 'Action Required')}
                            </p>
                            <p className="text-sm">{stats.subscriptionAlert.message}</p>
                        </div>
                    </div>
                    <button
                        onClick={() => navigate(stats.subscriptionAlert.link)}
                        className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-colors ${stats.subscriptionAlert.type === 'danger'
                            ? 'bg-rose-600 text-white hover:bg-rose-700'
                            : 'bg-amber-500 text-white hover:bg-amber-600'
                            }`}
                    >
                        {isRtl ? 'ابھی تجدید کریں' : 'Renew Now'}
                    </button>
                </motion.div>
            )}

            {/* Plan & Extras Summary */}
            {!statsLoading && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-1 bg-slate-900 text-white p-6 rounded-[2rem] flex flex-col justify-between shadow-xl shadow-slate-900/10">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black uppercase tracking-widest text-shifa-blue">Active Plan</span>
                            <div className="w-6 h-6 bg-white/10 rounded-lg flex items-center justify-center">
                                <ShieldAlert className="w-3.5 h-3.5 text-shifa-green" />
                            </div>
                        </div>
                        <h2 className="text-2xl font-black">{stats?.plan?.name || 'Basic/Trial'}</h2>
                        <button
                            onClick={() => navigate('/dashboard/subscription')}
                            className="text-[10px] font-black uppercase text-slate-400 hover:text-white mt-4 flex items-center gap-1 transition-colors"
                        >
                            Manage Plan <ArrowRight className="w-3 h-3" />
                        </button>
                    </div>

                    <div className="md:col-span-2 bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden relative">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-shifa-blue/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-4">Active Services & Add-ons</span>
                        <div className="flex flex-wrap gap-2">
                            {stats?.optionalExtras?.hasScannerSupport && (
                                <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-shifa-blue rounded-xl border border-blue-100">
                                    <Cpu className="w-3 h-3" />
                                    <span className="text-[9px] font-black uppercase tracking-tighter">Scanner Support</span>
                                </div>
                            )}
                            {stats?.optionalExtras?.hasManagedBackups && (
                                <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                                    <Database className="w-3 h-3" />
                                    <span className="text-[9px] font-black uppercase tracking-tighter">Cloud Backups</span>
                                </div>
                            )}
                            {!Object.values(stats?.optionalExtras || {}).some(v => v === true) && (
                                <p className="text-[10px] text-slate-300 font-bold italic">No active extras.</p>
                            )}
                        </div>
                    </div>

                    <div className="md:col-span-1 bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col justify-between relative group cursor-pointer" onClick={() => navigate('/dashboard/settings?tab=backup')}>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Backup Health</span>
                            {(() => {
                                const lastDate = stats?.backupSettings?.lastBackupDate ? new Date(stats.backupSettings.lastBackupDate) : null;
                                const isOutdated = lastDate ? (new Date() - lastDate) / (1000 * 60 * 60 * 24) > 10 : true;
                                const status = stats?.backupSettings?.lastBackupStatus;

                                return (
                                    <div className="flex items-center gap-2">
                                        {isOutdated && status === 'success' && <AlertTriangle className="w-3 h-3 text-amber-500 animate-pulse" />}
                                        <div className={`w-2 h-2 rounded-full ${status === 'success' ? (isOutdated ? 'bg-amber-500' : 'bg-green-500 animate-pulse') : 'bg-red-500'}`} />
                                    </div>
                                );
                            })()}
                        </div>
                        <div>
                            {(() => {
                                const lastDate = stats?.backupSettings?.lastBackupDate ? new Date(stats.backupSettings.lastBackupDate) : null;
                                const isOutdated = lastDate ? (new Date() - lastDate) / (1000 * 60 * 60 * 24) > 10 : true;
                                const status = stats?.backupSettings?.lastBackupStatus;

                                return (
                                    <>
                                        <p className={`text-xl font-black leading-none ${status === 'success' ? (isOutdated ? 'text-amber-600' : 'text-slate-900') : 'text-red-600'}`}>
                                            {status === 'success' ? (isOutdated ? 'Outdated' : 'Protected') : 'Risk Detected'}
                                        </p>
                                        <p className="text-[10px] font-bold text-slate-400 mt-1">
                                            Last: {lastDate ? lastDate.toLocaleDateString() : 'Never'}
                                        </p>
                                    </>
                                );
                            })()}
                        </div>
                        <div className="absolute inset-0 bg-shifa-blue/0 group-hover:bg-shifa-blue/[0.02] transition-colors rounded-[2rem]" />
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
                {statsLoading ? (
                    [1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                            <div className="flex items-center justify-between mb-6">
                                <Skeleton circle width="3.5rem" height="3.5rem" borderRadius="1.5rem" />
                                <Skeleton width="80px" height="1rem" />
                            </div>
                            <Skeleton width="100px" height="0.8rem" className="mb-2" />
                            <Skeleton width="150px" height="2rem" />
                        </div>
                    ))
                ) : (
                    statCards.map((stat, i) => (
                        <motion.div
                            key={i}
                            whileHover={{ y: -5 }}
                            className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 relative overflow-hidden group cursor-pointer"
                            onClick={() => navigate(stat.path)}
                        >
                            <div className={`absolute top-0 right-0 w-24 h-24 ${stat.bg} rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity`} />
                            <div className="relative z-10">
                                <div className="flex items-center justify-between mb-6">
                                    <div className={`w-14 h-14 ${stat.bg} rounded-3xl flex items-center justify-center shadow-lg shadow-black/5`}>
                                        <stat.icon className={`w-7 h-7 ${stat.color}`} />
                                    </div>
                                    <div className={`flex items-center gap-1 text-xs font-black uppercase tracking-wider ${stat.positive ? 'text-shifa-green' : 'text-slate-400'}`}>
                                        {stat.positive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                                        {stat.delta}
                                    </div>
                                </div>
                                <p className="text-slate-500 font-bold text-sm uppercase tracking-widest">{stat.label}</p>
                                <p className="text-2xl font-black text-slate-900 mt-1">{stat.value}</p>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>


            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Recent Activity */}
                <div className="lg:col-span-2 bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 p-8">
                    <div className="flex items-center justify-between mb-8 overflow-x-auto">
                        <div className="flex items-center gap-6">
                            <button
                                onClick={() => setActiveTab('sales')}
                                className={`text-2xl font-black tracking-tight transition-all pb-1 border-b-4 ${activeTab === 'sales' ? 'text-slate-800 border-shifa-blue' : 'text-slate-300 border-transparent hover:text-slate-400'}`}
                            >
                                {t('recentSales')}
                            </button>
                            <button
                                onClick={() => setActiveTab('expenses')}
                                className={`text-2xl font-black tracking-tight transition-all pb-1 border-b-4 ${activeTab === 'expenses' ? 'text-slate-800 border-rose-500' : 'text-slate-300 border-transparent hover:text-slate-400'}`}
                            >
                                {t('recentExpenses', 'Recent Expenses')}
                            </button>
                        </div>
                        <button
                            onClick={() => navigate(activeTab === 'sales' ? '/dashboard/sales' : '/dashboard/expenses')}
                            className="text-shifa-blue font-black text-sm uppercase tracking-widest hover:underline whitespace-nowrap"
                        >
                            {t('viewAll')}
                        </button>
                    </div>

                    <div className="space-y-4">
                        {activeTab === 'sales' ? (
                            salesLoading ? (
                                <div className="space-y-4">
                                    {[1, 2, 3, 4, 5].map(i => (
                                        <div key={i} className="flex items-center justify-between p-4 rounded-3xl border border-slate-50">
                                            <div className="flex items-center gap-4">
                                                <Skeleton circle width="3rem" height="3rem" borderRadius="1rem" />
                                                <div>
                                                    <Skeleton width="150px" height="1rem" className="mb-2" />
                                                    <Skeleton width="100px" height="0.6rem" />
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <Skeleton width="80px" height="1.2rem" className="mb-2 ml-auto" />
                                                <Skeleton width="60px" height="0.6rem" className="ml-auto" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : recentSales?.length > 0 ? (

                                recentSales.map((sale) => (
                                    <div key={sale._id} className="flex items-center justify-between p-4 rounded-3xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 group">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center group-hover:bg-white transition-colors">
                                                <Users className="text-slate-400 w-6 h-6" />
                                            </div>
                                            <div className={isRtl ? 'text-right' : 'text-left'}>
                                                <p className="font-black text-slate-800">{sale.customerName || 'Guest'} #{sale._id.slice(-4).toUpperCase()}</p>
                                                <p className="text-xs text-slate-400 font-bold">{new Date(sale.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {sale.items?.length || 0} {t('item')}{sale.items?.length > 1 ? 's' : ''}</p>
                                            </div>
                                        </div>
                                        <div className={isRtl ? 'text-left' : 'text-right'}>
                                            <p className="font-black text-slate-900">PKR {sale.total?.toLocaleString() || 0}</p>
                                            <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${sale.paymentStatus === 'Paid' ? 'bg-green-50 text-shifa-green' : 'bg-amber-50 text-amber-500'}`}>
                                                {sale.paymentStatus === 'Paid' ? t('completed') : sale.paymentStatus}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-10">
                                    <ShoppingCart className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                                    <p className="text-slate-400 font-bold">{t('noData')}</p>
                                </div>
                            )
                        ) : (
                            expensesLoading ? (
                                <div className="space-y-4">
                                    {[1, 2, 3, 4, 5].map(i => (
                                        <div key={i} className="flex items-center justify-between p-4 rounded-3xl border border-slate-50">
                                            <div className="flex items-center gap-4">
                                                <Skeleton circle width="3rem" height="3rem" borderRadius="1rem" />
                                                <div>
                                                    <Skeleton width="150px" height="1rem" className="mb-2" />
                                                    <Skeleton width="100px" height="0.6rem" />
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <Skeleton width="80px" height="1.2rem" className="mb-2 ml-auto" />
                                                <Skeleton width="60px" height="0.6rem" className="ml-auto" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : recentExpenses?.length > 0 ? (

                                recentExpenses.map((exp) => (
                                    <div key={exp._id} className="flex items-center justify-between p-4 rounded-3xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 group">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center group-hover:bg-white transition-colors">
                                                <Briefcase className="text-rose-400 w-6 h-6" />
                                            </div>
                                            <div className={isRtl ? 'text-right' : 'text-left'}>
                                                <p className="font-black text-slate-800">{exp.title}</p>
                                                <p className="text-xs text-slate-400 font-bold">{new Date(exp.date).toLocaleDateString()} • {exp.category}</p>
                                            </div>
                                        </div>
                                        <div className={isRtl ? 'text-left' : 'text-right'}>
                                            <p className="font-black text-slate-900">PKR {exp.amount?.toLocaleString() || 0}</p>
                                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                                                {t('expense', 'Expense')}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-10">
                                    <Briefcase className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                                    <p className="text-slate-400 font-bold">{t('noData')}</p>
                                </div>
                            )
                        )}
                    </div>
                </div>

                {/* Smart Insights Section */}
                {stats?.insights?.length > 0 && (
                    <div className="lg:col-span-3">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-slate-900 rounded-[3rem] p-8 text-white relative overflow-hidden shadow-2xl shadow-shifa-blue/20"
                        >
                            <div className="absolute top-0 right-0 w-96 h-96 bg-shifa-blue/20 rounded-full blur-[100px] -mr-48 -mt-48" />
                            <div className="relative z-10">
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="w-12 h-12 bg-indigo-500/20 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/10">
                                        <Sparkles className="w-6 h-6 text-shifa-blue" />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black tracking-tight">{isRtl ? 'اسمارٹ بصیرت' : 'Smart Insights'}</h3>
                                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">{isRtl ? 'ڈیٹا پر مبنی تجزیہ' : 'Advanced Logic-Driven Analysis'}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {stats.insights.map((insight, idx) => (
                                        <motion.div
                                            key={idx}
                                            whileHover={{ scale: 1.02 }}
                                            className="bg-white/5 p-6 rounded-3xl border border-white/5 hover:border-white/20 transition-all group"
                                        >
                                            <div className="flex items-center justify-between mb-4">
                                                <div className={`p-2 rounded-xl bg-white/5 text-indigo-300`}>
                                                    {insight.type === 'inventory' ? <Package className="w-4 h-4" /> :
                                                        insight.type === 'finance' ? <DollarSign className="w-4 h-4" /> :
                                                            <TrendingUp className="w-4 h-4" />}
                                                </div>
                                                <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full ${insight.priority === 'high' ? 'bg-rose-500/20 text-rose-300' : 'bg-indigo-500/20 text-indigo-300'}`}>
                                                    {insight.priority}
                                                </span>
                                            </div>
                                            <h4 className="font-black text-white text-sm uppercase tracking-tight mb-2 group-hover:text-shifa-blue transition-colors">{insight.title}</h4>
                                            <p className="text-xs text-slate-400 font-bold leading-relaxed">{insight.message}</p>
                                        </motion.div>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}

                {/* Expiry Alerts */}
                <div className="bg-slate-900 rounded-[2.5rem] shadow-2xl shadow-slate-900/40 p-8 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-40 h-40 bg-shifa-green/10 rounded-full blur-[80px]" />

                    <h3 className="text-2xl font-black tracking-tight mb-2">{t('expiryAlerts')}</h3>
                    <p className="text-slate-400 text-sm font-bold mb-8">{t('criticalUpdates')}</p>

                    <div className="space-y-4">
                        {expiryLoading ? (
                            <div className="space-y-4">
                                {[1, 2, 3].map(i => (
                                    <div key={i} className="p-5 bg-white/5 rounded-3xl border border-white/10">
                                        <div className="flex gap-4">
                                            <Skeleton width="3rem" height="3rem" className="bg-white/10" />
                                            <div className="flex-1">
                                                <Skeleton width="70%" height="1.2rem" className="mb-2 bg-white/10" />
                                                <Skeleton width="40%" height="0.8rem" className="bg-white/10" />
                                                <div className="flex items-center gap-4 mt-4">
                                                    <Skeleton width="60px" height="0.6rem" className="bg-white/10" />
                                                    <Skeleton width="60px" height="0.6rem" className="bg-white/10" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : expiringMedicines?.length > 0 ? (

                            expiringMedicines.map((med) => (
                                <div
                                    key={`${med._id}-${med.batchNumber}`}
                                    onClick={() => navigate(`/dashboard/medicines?highlight=${med._id}`)}
                                    className="flex gap-4 p-5 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-all cursor-pointer group"
                                >
                                    <div className="w-12 h-12 bg-amber-500/20 rounded-2xl flex-shrink-0 flex items-center justify-center group-hover:bg-amber-500/30 transition-colors">
                                        <AlertTriangle className="text-amber-500 w-6 h-6" />
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-black text-white group-hover:text-shifa-green transition-colors">{med.name} (Batch #{med.batchNumber})</p>
                                        <p className="text-xs text-slate-400 font-bold mt-1">
                                            {isRtl ? 'میعاد:' : 'Expires:'} {new Date(med.expiry).toLocaleDateString()}
                                        </p>
                                        <div className="flex items-center gap-4 mt-3">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    navigate(`/dashboard/medicines?highlight=${med._id}`);
                                                }}
                                                className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-amber-500 hover:text-amber-400 transition-colors"
                                            >
                                                <Package className="w-3.5 h-3.5" />
                                                {isRtl ? 'اسٹاک دیکھیں' : 'View in Stock'}
                                            </button>
                                            <span className="text-[10px] text-slate-500">•</span>
                                            <span className="text-[10px] text-slate-500 font-bold">
                                                {isRtl ? 'اسٹاک:' : 'Stock:'} {med.stock || 0} {isRtl ? 'یونٹس' : 'units'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-10">
                                <Package className="w-12 h-12 text-slate-400/30 mx-auto mb-3" />
                                <p className="text-slate-400/50 font-bold">{isRtl ? 'کوئی میعاد ختم ہونے والی دوائیں نہیں' : 'No expiring medicines'}</p>
                            </div>
                        )}
                    </div>

                    <button
                        onClick={handleExpiryCheck}
                        disabled={expiryLoading}
                        className="w-full mt-10 py-4 bg-white text-slate-900 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-slate-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {expiryLoading ? (
                            <>
                                <motion.div
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                >
                                    <Package className="w-5 h-5" />
                                </motion.div>
                                {t('checking', 'Checking...')}
                            </>
                        ) : (
                            <>
                                <AlertTriangle className="w-5 h-5" />
                                {t('runExpiryCheck', 'Run Expiry Check')}
                            </>
                        )}
                    </button>

                </div>
            </div>
        </motion.div>
    );
};

export default StoreDashboard;
