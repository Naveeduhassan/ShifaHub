// src/components/layout/Sidebar.jsx
import React, { useEffect, useState } from 'react';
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
    DollarSign,
    FileBarChart,
    Briefcase,
    RotateCcw,
    ShieldAlert,
    Globe
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const Sidebar = ({ isAdmin }) => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    // Get current auth data
    const auth = JSON.parse(atob(localStorage.getItem('token').split('.')[1]));
    const userRole = auth.role;
    const userPermissions = auth.permissions || [];

    // Helper to check permission
    const hasPermission = (item) => {
        // Owner/SuperAdmin sees everything
        if (userRole === 'owner' || userRole === 'superAdmin') return true;

        // If specific permissions required
        if (item.permission && !userPermissions.includes(item.permission)) return false;

        // If roles specified (legacy check)
        if (item.roles && !item.roles.includes(userRole)) return false;

        return true;
    };

    const menuGroups = isAdmin ? [
        {
            title: 'systemManagement',
            items: [
                { path: '/admin/stores', icon: Store, label: 'stores' },
                { path: '/admin/users', icon: Users, label: 'users' },
                { path: '/admin/subscriptions', icon: CreditCard, label: 'subscriptions' },
                { path: '/admin/payments', icon: DollarSign, label: 'payments' },
                { path: '/admin/catalog', icon: Globe, label: 'globalCatalog' },
            ]
        }
    ] : [
        {
            title: 'inventoryGroup',
            items: [
                { path: '/dashboard/medicines', icon: Pill, label: 'medicines', permission: 'manage_medicines' },
                { path: '/dashboard/sales', icon: ShoppingCart, label: 'sales', permission: 'manage_sales' },
                { path: '/dashboard/returns', icon: RotateCcw, label: 'returns', permission: 'manage_sales' }, // ✅ Added Returns
            ].filter(hasPermission)
        },
        {
            title: 'accountsGroup',
            items: [
                { path: '/dashboard/ledger/customer', icon: FileBarChart, label: 'customerLedger', permission: 'manage_customers' },
                { path: '/dashboard/ledger/supplier', icon: FileBarChart, label: 'supplierLedger', permission: 'manage_suppliers' },
                { path: '/dashboard/expenses', icon: Briefcase, label: 'expenses', permission: 'manage_sales' }, // Assuming sales managers handle expenses? Or add manage_expenses?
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
                { path: '/dashboard/reports', icon: BarChart3, label: 'reports', permission: 'view_reports' },
                { path: '/dashboard/audit', icon: ShieldAlert, label: 'auditLogs', permission: 'view_reports' }, // ✅ Added Audit
                { path: '/dashboard/staff', icon: Users, label: 'staff', permission: 'manage_staff' },
                { path: '/dashboard/subscription', icon: CreditCard, label: 'subscription', roles: ['owner'] }, // Only owner manages subscription
            ].filter(hasPermission)
        }
    ];

    const [isOpen, setIsOpen] = useState(true);

    useEffect(() => {
        // default open on md+, closed on small screens
        const onResize = () => setIsOpen(window.innerWidth >= 768);
        onResize();
        window.addEventListener('resize', onResize);

        const handler = () => setIsOpen((v) => !v);
        window.addEventListener('toggle-sidebar', handler);

        return () => {
            window.removeEventListener('resize', onResize);
            window.removeEventListener('toggle-sidebar', handler);
        };
    }, []);

    // desktop permanent sidebar
    if (window.innerWidth >= 768) {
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

                <nav className="flex-1 px-4 py-2 space-y-6 overflow-y-auto">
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

                    {menuGroups.map((group) => (
                        <div key={group.title} className="space-y-1.5">
                            <h3 className={`px-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 ${isRtl ? 'text-right' : ''}`}>
                                {t(group.title) || group.title}
                            </h3>
                            <div className="space-y-1">
                                {group.items.map((item) => (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        className={({ isActive }) => `
                                            flex items-center justify-between px-4 py-3 rounded-2xl transition-all group
                                            ${isActive
                                                ? 'bg-slate-900 text-white shadow-lg'
                                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}
                                            ${isRtl ? 'flex-row-reverse' : 'flex-row'}
                                        `}
                                    >
                                        {({ isActive }) => (
                                            <>
                                                <div className={`flex items-center gap-3 ${isRtl ? 'flex-row-reverse text-right' : ''}`}>
                                                    <item.icon className={`w-4.5 h-4.5 transition-transform group-hover:scale-110 ${isActive ? 'text-shifa-green' : 'text-slate-400'}`} />
                                                    <span className="font-black text-xs tracking-tight">{t(item.label)}</span>
                                                </div>
                                                {isActive && (
                                                    <div className={`w-1 h-4 bg-shifa-green rounded-full ${isRtl ? 'mr-auto' : 'ml-auto'}`} />
                                                )}
                                            </>
                                        )}
                                    </NavLink>
                                ))}
                            </div>
                        </div>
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
    }

    // mobile / small screens - offcanvas
    return (
        <>
            {/* Backdrop */}
            <div className={`fixed inset-0 z-40 transition-opacity ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
                <div className="absolute inset-0 bg-black/40" onClick={() => setIsOpen(false)} />
                <aside className={`fixed left-0 top-0 bottom-0 w-72 bg-white border-r border-slate-100 p-6 transform transition-transform ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                    <div className={`flex items-center gap-3 mb-6 ${isRtl ? 'flex-row-reverse' : ''}`}>
                        <div className="w-10 h-10 bg-shifa-gradient rounded-xl flex items-center justify-center shadow-lg shadow-shifa-blue/10">
                            <Store className="text-white w-6 h-6" />
                        </div>
                        <h1 className="text-2xl font-black text-slate-800 tracking-tight">
                            {t('shifa')}<span className="text-shifa-green ml-0.5">{t('hub')}</span>
                        </h1>
                        <button onClick={() => setIsOpen(false)} className="ml-auto p-2 rounded-md bg-slate-50 border border-slate-100">
                            <ChevronRight className="w-5 h-5 text-slate-600" />
                        </button>
                    </div>

                    <nav className="flex-1 px-1 py-2 space-y-6 overflow-y-auto">
                        <NavLink
                            to={isAdmin ? '/admin' : '/dashboard'}
                            onClick={() => setIsOpen(false)}
                            className={({ isActive }) => `
                                flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all group
                                ${isActive
                                    ? 'bg-slate-900 text-white shadow-xl shadow-slate-900/10'
                                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}
                                ${isRtl ? 'flex-row-reverse' : 'flex-row'}`}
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

                        {menuGroups.map((group) => (
                            <div key={group.title} className="space-y-1.5">
                                <h3 className={`px-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 ${isRtl ? 'text-right' : ''}`}>
                                    {t(group.title) || group.title}
                                </h3>
                                <div className="space-y-1">
                                    {group.items.map((item) => (
                                        <NavLink
                                            key={item.path}
                                            to={item.path}
                                            onClick={() => setIsOpen(false)}
                                            className={({ isActive }) => `
                                                flex items-center justify-between px-4 py-3 rounded-2xl transition-all group
                                                ${isActive
                                                    ? 'bg-slate-900 text-white shadow-lg'
                                                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}
                                                ${isRtl ? 'flex-row-reverse' : 'flex-row'}
                                            `}
                                        >
                                            {({ isActive }) => (
                                                <>
                                                    <div className={`flex items-center gap-3 ${isRtl ? 'flex-row-reverse text-right' : ''}`}>
                                                        <item.icon className={`w-4.5 h-4.5 transition-transform group-hover:scale-110 ${isActive ? 'text-shifa-green' : 'text-slate-400'}`} />
                                                        <span className="font-black text-xs tracking-tight">{t(item.label)}</span>
                                                    </div>
                                                    {isActive && (
                                                        <div className={`w-1 h-4 bg-shifa-green rounded-full ${isRtl ? 'mr-auto' : 'ml-auto'}`} />
                                                    )}
                                                </>
                                            )}
                                        </NavLink>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </nav>

                    <div className="p-4">
                        <NavLink to={isAdmin ? '/admin/profile' : '/dashboard/settings'} onClick={() => setIsOpen(false)}>
                            <div className="bg-slate-50 rounded-3xl p-4 border border-slate-100 relative overflow-hidden group hover:border-shifa-blue/30 transition-colors cursor-pointer">
                                <div className={`flex items-center gap-3 mb-3 ${isRtl ? 'flex-row-reverse text-right' : ''}`}>
                                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden">
                                        <Settings className="w-4 h-4 text-slate-500" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-black text-slate-800 uppercase tracking-widest">{t('settings')}</p>
                                        <p className="text-[10px] text-slate-500 font-bold">{t('manageStore')}</p>
                                    </div>
                                </div>
                            </div>
                        </NavLink>
                    </div>
                </aside>
            </div>
        </>
    );
};

export default Sidebar;