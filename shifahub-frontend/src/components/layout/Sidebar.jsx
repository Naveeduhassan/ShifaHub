// src/components/layout/Sidebar.jsx
import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
    Globe,
    Menu,
    ChevronLeft,
    X,
    MessageSquareMore,
    Scale,
    BookOpen,
    Database
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSubscription } from '../../hooks/useSubscription';

const Sidebar = ({ isAdmin, forceMobile, mobileOpen, onMobileClose }) => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const { checkFeature, store } = useSubscription();

    // Get current auth data
    const auth = JSON.parse(atob(localStorage.getItem('token').split('.')[1]));
    const userRole = auth.role;
    const userPermissions = auth.permissions || [];

    // Helper to check permission
    const hasPermission = (item) => {
        // Owner/SuperAdmin sees everything
        if (userRole === 'owner' || userRole === 'superAdmin') {
            // But still filter by feature/extra if strictly defined
            if (item.extra && !store?.optionalExtras?.[item.extra]) return false;
            return true;
        }

        // If specific permissions required
        if (item.permission && !userPermissions.includes(item.permission)) return false;

        // If specific feature required (SaaS Layer)
        if (item.feature && !checkFeature(item.feature)) return false;

        // If optional extra required
        if (item.extra && !store?.optionalExtras?.[item.extra]) return false;

        // If roles specified (legacy check)
        if (item.roles && !item.roles.includes(userRole)) return false;

        return true;
    };

    const menuGroups = isAdmin ? [
        {
            title: 'platformHub',
            items: [
                { path: '/admin/stores', icon: Store, label: 'pharmacies' },
                { path: '/admin/users', icon: Users, label: 'allUsers' },
                { path: '/admin/team', icon: ShieldAlert, label: 'internalTeam' },
            ]
        },
        {
            title: 'subscriptionRevenue',
            items: [
                { path: '/admin/plans', icon: CreditCard, label: 'revenueAndPlans' },
                { path: '/admin/payments', icon: DollarSign, label: 'paymentQueue' },
                { path: '/admin/subscriptions', icon: BarChart3, label: 'subscriptionStats' },
            ]
        },
        {
            title: 'networkOperations',
            items: [
                { path: '/admin/catalog', icon: Globe, label: 'globalCatalog' },
                { path: '/admin/features', icon: Settings, label: 'featureRegistry' },
                { path: '/admin/custom-features', icon: MessageSquareMore, label: 'specialOrders' },
                { path: '/admin/system', icon: Settings, label: 'systemVitality' },
            ]
        },
        {
            title: 'complianceAndLegal',
            items: [
                { path: '/admin/legal', icon: Scale, label: 'legalCMS' },
                { path: '/admin/broadcasts', icon: Bell, label: 'broadcasts' },
                { path: '/admin/contacts', icon: MessageSquareMore, label: 'supportInbox' },
                { path: '/admin/help', icon: BookOpen, label: 'helpCenter' },
                { path: '/admin/security', icon: ShieldAlert, label: 'security' },
                { path: '/admin/settings', icon: Settings, label: 'settings' },
            ]
        }
    ] : [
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
                { path: '/dashboard/settings?tab=backups', icon: Database, label: 'managedBackups', extra: 'hasManagedBackups' },
                { path: '/dashboard/subscription', icon: CreditCard, label: 'subscription', roles: ['owner'] },
                { path: '/dashboard/legal', icon: Scale, label: 'legal' },
                { path: '/dashboard/help', icon: BookOpen, label: 'helpCenter' },
                { path: '/dashboard/settings', icon: Settings, label: 'settings', permission: 'manage_settings' },
            ].filter(hasPermission)
        }
    ];

    const [internalOpen, setInternalOpen] = useState(window.innerWidth >= 1280);
    const [isHovered, setIsHovered] = useState(false);
    const [width, setWidth] = useState(window.innerWidth);

    // Use passed props if forceMobile is true, otherwise internal state
    const isOpen = forceMobile ? mobileOpen : internalOpen;
    const setIsOpen = forceMobile ? onMobileClose : setInternalOpen;

    useEffect(() => {
        const handleToggle = () => setIsOpen(prev => !prev);
        if (!forceMobile) window.addEventListener('toggle-sidebar', handleToggle);

        const handleResize = () => {
            setWidth(window.innerWidth);
            if (!forceMobile) {
                if (window.innerWidth < 1024) {
                    setInternalOpen(false);
                } else if (window.innerWidth >= 1280) {
                    setInternalOpen(true);
                }
            }
        };

        window.addEventListener('resize', handleResize);
        return () => {
            if (!forceMobile) window.removeEventListener('toggle-sidebar', handleToggle);
            window.removeEventListener('resize', handleResize);
        };
    }, [forceMobile, mobileOpen, onMobileClose]); // Re-run effect if forceMobile changes

    const isExpanded = isOpen || isHovered;

    const sidebarVariants = {
        open: {
            width: '280px',
            x: 0,
            opacity: 1,
            transition: { type: 'spring', stiffness: 300, damping: 30 }
        },
        closed: {
            // If forceMobile is true, always hide completely (0px width, off-screen)
            // Otherwise, respect responsive behavior (88px on desktop, 0px on mobile)
            width: (width >= 1024 && !forceMobile) ? '88px' : '0px',
            x: (width >= 1024 && !forceMobile) ? 0 : (isRtl ? '100%' : '-100%'),
            opacity: (width >= 1024 && !forceMobile) ? 1 : 0,
            transition: { type: 'spring', stiffness: 300, damping: 30 }
        }
    };

    return (
        <>
            {/* Mobile Backdrop */}
            <AnimatePresence>
                {isOpen && width < 1024 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsOpen(false)}
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[45]"
                    />
                )}
            </AnimatePresence>

            <motion.aside
                initial={false}
                animate={isExpanded ? 'open' : 'closed'}
                variants={sidebarVariants}
                onMouseEnter={() => width >= 1024 && setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                className={`${forceMobile ? 'fixed' : 'fixed lg:sticky'} top-0 left-0 bottom-0 h-screen bg-white shadow-2xl lg:shadow-none border-r border-slate-100 flex flex-col z-50 overflow-hidden ${isRtl ? 'right-0 border-l border-r-0' : 'left-0'}`}
            >
                {/* Header */}
                <div className={`p-6 flex items-center h-24 mb-2 ${isRtl ? 'flex-row-reverse' : 'flex-row'} ${!isExpanded ? 'justify-center px-0' : 'justify-between'}`}>
                    {isExpanded ? (
                        <div className={`flex items-center gap-3 ${isRtl ? 'flex-row-reverse' : ''}`}>
                            <div className="w-10 h-10 bg-shifa-gradient rounded-xl flex items-center justify-center shadow-lg shadow-shifa-blue/20">
                                <Store className="text-white w-6 h-6" />
                            </div>
                            <h1 className="text-2xl font-black text-slate-800 tracking-tight whitespace-nowrap">
                                {t('shifa')}<span className="text-shifa-green ml-0.5">{t('hub')}</span>
                            </h1>
                        </div>
                    ) : (
                        <div
                            onClick={() => setIsOpen(true)}
                            className="w-10 h-10 bg-shifa-gradient rounded-xl flex items-center justify-center shadow-lg shadow-shifa-blue/20 cursor-pointer hover:scale-110 transition-transform"
                        >
                            <Store className="text-white w-6 h-6" />
                        </div>
                    )}

                    {isExpanded && (
                        <div className="flex items-center gap-1">
                            {width < 1024 && (
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:text-red-500 transition-colors"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            )}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsOpen(!isOpen);
                                }}
                                className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-shifa-blue transition-colors"
                            >
                                {isOpen ? <ChevronLeft className={`w-5 h-5 ${isRtl ? 'rotate-180' : ''}`} /> : <Menu className="w-5 h-5" />}
                            </button>
                        </div>
                    )}
                </div>

                {/* Nav */}
                <nav className="flex-1 px-4 py-2 space-y-6 overflow-y-auto custom-scrollbar overflow-x-hidden">
                    <NavLink
                        to={isAdmin ? '/admin' : '/dashboard'}
                        className={({ isActive }) => `
                            flex items-center ${!isExpanded ? 'justify-center px-0' : 'justify-between px-4'} py-3.5 rounded-2xl transition-all group
                            ${isActive
                                ? 'bg-slate-900 text-white shadow-xl shadow-slate-900/40 font-black'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-bold'}
                            ${isRtl ? 'flex-row-reverse' : 'flex-row'}
                        `}
                    >
                        {({ isActive }) => (
                            <>
                                <div className={`flex items-center gap-3 ${isRtl ? 'flex-row-reverse' : ''}`}>
                                    <LayoutDashboard className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'text-shifa-green' : 'text-slate-400'}`} />
                                    {isExpanded && <span className="tracking-tight">{t('dashboard')}</span>}
                                </div>
                                {isActive && isExpanded && (
                                    <motion.div layoutId="chevron" initial={{ x: isRtl ? 10 : -10 }} animate={{ x: 0 }}>
                                        <ChevronRight className={`w-4 h-4 text-shifa-green ${isRtl ? 'rotate-180' : ''}`} />
                                    </motion.div>
                                )}
                            </>
                        )}
                    </NavLink>

                    {menuGroups.map((group) => (
                        <div key={group.title} className="space-y-1.5">
                            {isExpanded ? (
                                <h3 className={`px-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 ${isRtl ? 'text-right' : ''}`}>
                                    {t(group.title) || group.title}
                                </h3>
                            ) : (
                                <div className="h-px bg-slate-100 mx-4 mb-4" />
                            )}

                            <div className="space-y-1">
                                {group.items.map((item) => (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        onClick={() => window.innerWidth < 1024 && setIsOpen(false)}
                                        className={({ isActive }) => `
                                            flex items-center ${!isExpanded ? 'justify-center px-0' : 'justify-between px-4'} py-3 rounded-2xl transition-all group
                                            ${isActive
                                                ? 'bg-slate-900 text-white shadow-lg'
                                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}
                                            ${isRtl ? 'flex-row-reverse' : 'flex-row'}
                                        `}
                                    >
                                        {({ isActive }) => (
                                            <>
                                                <div className={`flex items-center gap-3 ${isRtl ? 'flex-row-reverse' : ''}`}>
                                                    <item.icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'text-shifa-green' : 'text-slate-400'}`} />
                                                    {isExpanded && <span className="font-black text-xs tracking-tight">{t(item.label)}</span>}
                                                </div>
                                                {isActive && isExpanded && (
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

                {/* Footer */}
                <div className="p-4 border-t border-slate-50">
                    <NavLink to={isAdmin ? '/admin/profile' : '/dashboard/settings'} className="block">
                        <div className={`bg-slate-50 rounded-2xl ${isExpanded ? 'p-4' : 'p-2 mt-2'} border border-slate-100 relative overflow-hidden group hover:border-shifa-blue/30 transition-all cursor-pointer`}>
                            <div className={`flex items-center gap-3 ${isRtl ? 'flex-row-reverse text-right' : ''} ${!isExpanded ? 'justify-center' : ''}`}>
                                <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center shadow-sm group-hover:bg-shifa-blue group-hover:text-white transition-all">
                                    <Settings className="w-5 h-5" />
                                </div>
                                {isExpanded && (
                                    <div className="flex-1 min-w-0">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{t('settings')}</p>
                                        <p className="text-xs text-slate-800 font-bold truncate">{t('manageStore')}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </NavLink>
                </div>
            </motion.aside>
        </>
    );
};

export default Sidebar;