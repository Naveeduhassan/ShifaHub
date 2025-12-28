// src/components/layout/Sidebar.jsx
import React from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    LayoutDashboard,
    Pill,
    ShoppingCart,
    Users,
    Truck,
    Bell,
    Settings,
    ChevronRight,
    Store,
    BarChart3,
    CreditCard,
    DollarSign
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const Sidebar = ({ isAdmin }) => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    const menuItems = isAdmin ? [
        { path: '/admin/stores', icon: Store, label: 'stores' },
        { path: '/admin/users', icon: Users, label: 'users' },
        { path: '/admin/subscriptions', icon: CreditCard, label: 'subscriptions' },
        { path: '/admin/payments', icon: DollarSign, label: 'payments' },
    ] : [
        { path: '/dashboard/medicines', icon: Pill, label: 'medicines' },
        { path: '/dashboard/sales', icon: ShoppingCart, label: 'sales' },
        { path: '/dashboard/suppliers', icon: Truck, label: 'suppliers' },
        { path: '/dashboard/customers', icon: Users, label: 'customers' },
        { path: '/dashboard/staff', icon: Users, label: 'staff' },
        { path: '/dashboard/reports', icon: BarChart3, label: 'reports' },
        { path: '/dashboard/subscription', icon: CreditCard, label: 'subscription' },
        { path: '/dashboard/notifications', icon: Bell, label: 'notifications' },
    ];

    return (
        <aside className={`w-72 bg-white ${isRtl ? 'border-l' : 'border-r'} border-slate-100 flex flex-col h-screen overflow-hidden`}>
            <div className={`p-8 flex items-center gap-3 ${isRtl ? 'flex-row-reverse' : ''}`}>
                <div className="w-10 h-10 bg-shifa-gradient rounded-xl flex items-center justify-center shadow-lg shadow-shifa-blue/10">
                    <Store className="text-white w-6 h-6" />
                </div>
                <h1 className="text-2xl font-black text-slate-800 tracking-tight">
                    {t('shifa')}<span className="text-shifa-green ml-0.5">{t('hub')}</span>
                </h1>
            </div>

            <nav className="flex-1 px-4 py-2 space-y-2 overflow-y-auto">
                <NavLink
                    to={isAdmin ? '/admin' : '/dashboard'}
                    className={({ isActive }) => `
                        flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all group
                        ${isActive
                            ? 'bg-slate-900 text-white shadow-xl shadow-slate-900/10'
                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}
                        ${isRtl ? 'flex-row-reverse' : 'flex-row'}
                    `}
                >
                    {({ isActive }) => (
                        <>
                            <div className={`flex items-center gap-3 ${isRtl ? 'flex-row-reverse text-right' : ''}`}>
                                <LayoutDashboard className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'text-shifa-green' : 'text-slate-400'}`} />
                                <span className="font-bold tracking-tight">{t('dashboard')}</span>
                            </div>
                            {isActive && (
                                <motion.div layoutId="chevron" initial={{ x: isRtl ? 10 : -10 }} animate={{ x: 0 }}>
                                    <ChevronRight className={`w-4 h-4 text-shifa-green ${isRtl ? 'rotate-180' : ''}`} />
                                </motion.div>
                            )}
                        </>
                    )}
                </NavLink>

                {menuItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) => `
                            flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all group
                            ${isActive
                                ? 'bg-slate-900 text-white shadow-xl shadow-slate-900/10'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}
                            ${isRtl ? 'flex-row-reverse' : 'flex-row'}
                        `}
                    >
                        {({ isActive }) => (
                            <>
                                <div className={`flex items-center gap-3 ${isRtl ? 'flex-row-reverse text-right' : ''}`}>
                                    <item.icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'text-shifa-green' : 'text-slate-400'}`} />
                                    <span className="font-bold tracking-tight">{t(item.label)}</span>
                                </div>
                                {isActive && (
                                    <motion.div layoutId="chevron" initial={{ x: isRtl ? 10 : -10 }} animate={{ x: 0 }}>
                                        <ChevronRight className={`w-4 h-4 text-shifa-green ${isRtl ? 'rotate-180' : ''}`} />
                                    </motion.div>
                                )}
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            <div className="p-6">
                <NavLink to={isAdmin ? '/admin/profile' : '/dashboard/settings'}>
                    <div className="bg-slate-50 rounded-3xl p-5 border border-slate-100 relative overflow-hidden group hover:border-shifa-blue/30 transition-colors cursor-pointer">
                        <div className="absolute top-0 right-0 w-20 h-20 bg-shifa-blue/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 group-hover:bg-shifa-blue/10 transition-colors" />
                        <div className={`flex items-center gap-3 mb-3 ${isRtl ? 'flex-row-reverse text-right' : ''}`}>
                            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden">
                                <Settings className="w-4 h-4 text-slate-500" />
                            </div>
                            <div>
                                <p className="text-xs font-black text-slate-800 uppercase tracking-widest">{t('settings')}</p>
                                <p className="text-[10px] text-slate-500 font-bold">{t('manageStore')}</p>
                            </div>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div className="w-3/4 h-full bg-shifa-gradient" />
                        </div>
                    </div>
                </NavLink>
            </div>
        </aside>
    );
};

export default Sidebar;