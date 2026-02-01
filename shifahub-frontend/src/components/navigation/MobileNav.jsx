// src/components/navigation/MobileNav.jsx
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
    Menu, X, Home, ShoppingCart, Package, Users, FileText,
    Settings, LogOut, BarChart3, Bell, Search
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const MobileNav = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const location = useLocation();
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const { user, logout } = useAuth();
    const isRtl = i18n.language === 'ur';

    // Close menu on route change
    useEffect(() => {
        setIsOpen(false);
    }, [location.pathname]);

    // Prevent body scroll when menu is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    const menuItems = [
        { icon: Home, label: isRtl ? 'ڈیش بورڈ' : 'Dashboard', path: '/dashboard', role: ['owner', 'staff'] },
        { icon: ShoppingCart, label: isRtl ? 'فروخت' : 'POS', path: '/pos', role: ['owner', 'staff'] },
        { icon: Package, label: isRtl ? 'ادویات' : 'Medicines', path: '/medicines', role: ['owner', 'staff'] },
        { icon: Users, label: isRtl ? 'گاہک' : 'Customers', path: '/customers', role: ['owner', 'staff'] },
        { icon: FileText, label: isRtl ? 'رپورٹس' : 'Reports', path: '/reports', role: ['owner'] },
        { icon: BarChart3, label: isRtl ? 'تجزیات' : 'Analytics', path: '/analytics', role: ['owner'] },
        { icon: Settings, label: isRtl ? 'ترتیبات' : 'Settings', path: '/settings', role: ['owner'] },
    ];

    const handleLogout = () => {
        logout();
        navigate('/auth/login');
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
            setIsOpen(false);
        }
    };

    return (
        <>
            {/* Top Navigation Bar */}
            <nav className="md:hidden fixed top-0 left-0 right-0 z-50 glass border-b border-white/20">
                <div className="flex items-center justify-between px-4 py-3">
                    {/* Logo */}
                    <Link to="/dashboard" className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-shifa-gradient rounded-lg flex items-center justify-center">
                            <span className="text-white font-black text-sm">SH</span>
                        </div>
                        <span className="font-black text-lg text-slate-900">ShifaHub</span>
                    </Link>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                        {/* Notifications */}
                        <button className="p-2 rounded-xl hover:bg-slate-100 transition-colors relative">
                            <Bell className="w-5 h-5 text-slate-600" />
                            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                        </button>

                        {/* Hamburger Menu */}
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className="p-2 rounded-xl hover:bg-slate-100 transition-colors"
                            aria-label="Toggle menu"
                        >
                            {isOpen ? (
                                <X className="w-6 h-6 text-slate-900" />
                            ) : (
                                <Menu className="w-6 h-6 text-slate-900" />
                            )}
                        </button>
                    </div>
                </div>
            </nav>

            {/* Mobile Menu Overlay */}
            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="md:hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40"
                            onClick={() => setIsOpen(false)}
                        />

                        {/* Menu Panel */}
                        <motion.div
                            initial={{ x: isRtl ? '100%' : '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: isRtl ? '100%' : '-100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                            className={`md:hidden fixed top-0 ${isRtl ? 'right-0' : 'left-0'} bottom-0 w-80 max-w-[85vw] glass-dark z-50 overflow-y-auto`}
                        >
                            {/* Header */}
                            <div className="p-6 border-b border-white/10">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-12 h-12 bg-shifa-gradient rounded-2xl flex items-center justify-center">
                                        <span className="text-white font-black text-xl">
                                            {user?.name?.charAt(0).toUpperCase() || 'U'}
                                        </span>
                                    </div>
                                    <div>
                                        <h3 className="font-black text-white text-lg">{user?.name}</h3>
                                        <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">
                                            {user?.role}
                                        </p>
                                    </div>
                                </div>

                                {/* Search Box */}
                                <form onSubmit={handleSearch} className="relative">
                                    <Search className={`absolute ${isRtl ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400`} />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder={isRtl ? 'تلاش کریں...' : 'Search...'}
                                        className={`w-full ${isRtl ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-2.5 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-shifa-blue text-sm`}
                                    />
                                </form>
                            </div>

                            {/* Menu Items */}
                            <div className="p-4 space-y-1">
                                {menuItems.map((item) => {
                                    if (!item.role.includes(user?.role)) return null;

                                    const isActive = location.pathname.startsWith(item.path);
                                    const Icon = item.icon;

                                    return (
                                        <Link
                                            key={item.path}
                                            to={item.path}
                                            className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${isActive
                                                    ? 'bg-shifa-gradient text-white shadow-lg'
                                                    : 'text-slate-300 hover:bg-white/10'
                                                }`}
                                        >
                                            <Icon className="w-5 h-5" />
                                            <span className="font-black text-sm tracking-tight">{item.label}</span>
                                        </Link>
                                    );
                                })}
                            </div>

                            {/* Footer */}
                            <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/10">
                                <button
                                    onClick={handleLogout}
                                    className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl text-red-400 hover:bg-red-500/10 transition-all"
                                >
                                    <LogOut className="w-5 h-5" />
                                    <span className="font-black text-sm tracking-tight">
                                        {isRtl ? 'لاگ آؤٹ' : 'Logout'}
                                    </span>
                                </button>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Spacer for fixed nav */}
            <div className="md:hidden h-16" />
        </>
    );
};

export default MobileNav;
