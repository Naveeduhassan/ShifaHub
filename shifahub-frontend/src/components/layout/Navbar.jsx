import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LayoutDashboard, Pill, ShoppingCart, Users, Truck, Bell, Settings,
    ChevronDown, Store, BarChart3, FileBarChart, Briefcase, RotateCcw,
    ShieldAlert, Menu, X, CreditCard, Scale, Globe, Search, LogOut, Sparkles, BookOpen
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSubscription } from '../../hooks/useSubscription';
import { useQuery } from '@tanstack/react-query';
import api from '../../utils/axios';
import { logout } from '../../utils/auth';

const Navbar = ({ isAdmin, onMobileMenuOpen }) => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const { checkFeature } = useSubscription();

    // Get current auth data
    const auth = JSON.parse(atob(localStorage.getItem('token').split('.')[1]));
    const userRole = auth.role;
    const userPermissions = auth.permissions || [];

    const { data: notificationCount = 0 } = useQuery({
        queryKey: ['notifications', 'unread-count'],
        queryFn: async () => {
            try {
                const res = await api.get('/notifications/unread-count');
                return res.data.count || 0;
            } catch (err) {
                return 0;
            }
        },
        refetchInterval: 60000,
        retry: 1
    });

    // Helper to check permission (Same as Sidebar)
    const hasPermission = (item) => {
        if (userRole === 'owner' || userRole === 'superAdmin') return true;
        if (item.permission && !userPermissions.includes(item.permission)) return false;
        if (item.feature && !checkFeature(item.feature)) return false;
        if (item.roles && !item.roles.includes(userRole)) return false;
        return true;
    };

    const menuGroups = [
        {
            title: 'inventoryGroup',
            items: [
                { path: '/dashboard/medicines', icon: Pill, label: 'medicines', permission: 'manage_medicines' },
                { path: '/dashboard/sales', icon: ShoppingCart, label: 'sales', permission: 'manage_sales' },
                { path: '/dashboard/returns', icon: RotateCcw, label: 'returns', permission: 'manage_sales' },
            ].filter(hasPermission)
        },
        {
            title: 'accountsGroup',
            items: [
                { path: '/dashboard/ledger/customer', icon: FileBarChart, label: 'customerLedger', permission: 'manage_customers' },
                { path: '/dashboard/ledger/supplier', icon: FileBarChart, label: 'supplierLedger', permission: 'manage_suppliers' },
                { path: '/dashboard/expenses', icon: Briefcase, label: 'expenses', permission: 'manage_sales' },
            ].filter(hasPermission)
        },
        {
            title: 'partnersGroup',
            items: [
                { path: '/dashboard/customers', icon: Users, label: 'customers', permission: 'manage_customers' },
                { path: '/dashboard/suppliers', icon: Truck, label: 'suppliers', permission: 'manage_suppliers' },
            ].filter(hasPermission)
        },
        {
            title: 'Management',
            items: [
                { path: '/dashboard/reports', icon: BarChart3, label: 'reports', permission: 'view_reports', feature: 'advanced_analytics' },
                { path: '/dashboard/audit', icon: ShieldAlert, label: 'auditLogs', roles: ['owner'], feature: 'audit_logs' },
                { path: '/dashboard/staff', icon: Users, label: 'staff', permission: 'manage_staff' },
                { path: '/dashboard/subscription', icon: CreditCard, label: 'subscription', roles: ['owner'] },
                { path: '/dashboard/legal', icon: Scale, label: 'legal' },
                { path: '/dashboard/help', icon: BookOpen, label: 'helpCenter' },
                { path: '/dashboard/settings', icon: Settings, label: 'settings', permission: 'manage_settings' },
            ].filter(hasPermission)
        }
    ];

    const [activeDropdown, setActiveDropdown] = useState(null);

    return (
        <header className="bg-white border-b border-slate-100 sticky top-0 z-40 shadow-sm" dir={isRtl ? 'rtl' : 'ltr'}>
            <div className="container mx-auto px-4 h-20 flex items-center justify-between gap-4">

                {/* Branding & Mobile Toggle */}
                <div className="flex items-center gap-6 shrink-0">
                    <button
                        onClick={onMobileMenuOpen}
                        className="lg:hidden p-2 rounded-xl bg-slate-50 text-slate-400 hover:text-shifa-blue"
                    >
                        <Menu className="w-6 h-6" />
                    </button>

                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-shifa-gradient rounded-xl flex items-center justify-center shadow-lg shadow-shifa-blue/20">
                            <Store className="text-white w-6 h-6" />
                        </div>
                        <h1 className="hidden md:block text-2xl font-black text-slate-800 tracking-tight whitespace-nowrap">
                            {t('shifa')}<span className="text-shifa-green ml-0.5">{t('hub')}</span>
                        </h1>
                    </div>
                </div>

                {/* Horizontal Nav (Desktop) */}
                <nav className={`hidden lg:flex items-center gap-1 ${isRtl ? 'flex-row-reverse' : 'flex-row'} flex-1 justify-center`}>
                    <NavLink
                        to="/dashboard"
                        end
                        className={({ isActive }) => `
                            flex items-center gap-2 px-3 py-2 rounded-xl transition-all
                            ${isActive ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-bold'}
                        `}
                    >
                        <LayoutDashboard className="w-4 h-4" />
                        <span className="text-xs font-bold tracking-tight uppercase tracking-widest">{t('dashboard')}</span>
                    </NavLink>

                    {menuGroups.map((group) => (
                        <div
                            key={group.title}
                            className="relative group"
                            onMouseEnter={() => setActiveDropdown(group.title)}
                            onMouseLeave={() => setActiveDropdown(null)}
                        >
                            <button className={`
                                flex items-center gap-1 px-3 py-2 rounded-xl transition-all text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-bold
                                ${activeDropdown === group.title ? 'bg-slate-50 text-shifa-blue' : ''}
                            `}>
                                <span className="text-xs tracking-tight uppercase tracking-widest">{t(group.title) || group.title}</span>
                                <ChevronDown className={`w-3 h-3 transition-transform ${activeDropdown === group.title ? 'rotate-180' : ''}`} />
                            </button>

                            {/* Dropdown */}
                            <AnimatePresence>
                                {activeDropdown === group.title && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 10 }}
                                        className={`absolute top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-50 ${isRtl ? 'right-0' : 'left-0'}`}
                                    >
                                        {group.items.map((item, itemIdx) => (
                                            <NavLink
                                                key={`${group.title}-${item.path}-${itemIdx}`}
                                                to={item.path}
                                                className={({ isActive }) => `
                                                    flex items-center gap-3 px-4 py-3 rounded-xl transition-all
                                                    ${isActive ? 'bg-slate-50 text-shifa-blue font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-medium'}
                                                    ${isRtl ? 'flex-row-reverse text-right' : 'flex-row'}
                                                `}
                                            >
                                                <item.icon className="w-4 h-4" />
                                                <span className="text-sm">{t(item.label)}</span>
                                            </NavLink>
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    ))}
                </nav>

                {/* Right Side: Search & Profile */}
                <div className="flex items-center gap-4 shrink-0">

                    {/* Search (Desktop Only for Space) */}
                    <div className="hidden xl:flex items-center relative group">
                        <Search className={`absolute ${isRtl ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-shifa-blue`} />
                        <input
                            type="text"
                            placeholder={isRtl ? 'تلاش کریں...' : 'Search...'}
                            className={`w-48 py-2 ${isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'} bg-slate-50 border border-transparent rounded-xl focus:bg-white focus:border-shifa-blue/20 focus:outline-none transition-all text-xs font-medium`}
                        />
                    </div>

                    <div className="h-8 w-px bg-slate-100 hidden sm:block" />

                    <div className="flex items-center gap-2">
                        {/* Notifications */}
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => window.location.href = isAdmin ? '/admin/payments' : '/dashboard/notifications'}
                            className="p-2.5 text-slate-500 hover:bg-slate-50 rounded-xl transition-all relative group"
                        >
                            <Bell className="w-5 h-5 group-hover:text-shifa-blue transition-colors" />
                            {notificationCount > 0 && (
                                <span className="absolute top-2 right-2 bg-red-500 text-white text-[9px] font-black rounded-full h-4 w-4 flex items-center justify-center border-2 border-white">
                                    {notificationCount}
                                </span>
                            )}
                        </motion.button>

                        {/* Settings */}
                        {!isAdmin && (
                            <NavLink to="/dashboard/settings" className="hidden lg:block">
                                <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center hover:bg-slate-100 transition-all text-slate-500">
                                    <Settings className="w-5 h-5" />
                                </div>
                            </NavLink>
                        )}

                        {/* Logout */}
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={logout}
                            className="p-2.5 rounded-xl border border-slate-100 hover:bg-red-50 hover:border-red-100 text-slate-500 hover:text-red-500 transition-all"
                            title={t('logout')}
                        >
                            <LogOut className="w-5 h-5" />
                        </motion.button>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Navbar;
