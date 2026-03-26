// src/layouts/DashboardLayout.jsx (same for AdminLayout.jsx)
import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Sidebar from '../components/layout/Sidebar';
import Navbar from '../components/layout/Navbar';
import Header from '../components/layout/Header';
import { logout } from '../utils/auth';
import { useSubscription } from '../hooks/useSubscription';
import { Lock, AlertCircle, AlertTriangle, Info, X, Megaphone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CommandPalette from '../components/layout/CommandPalette';

const DashboardLayout = () => {
    const { i18n, t } = useTranslation();
    const { isExpired, isBlocked, isLoading, store } = useSubscription();
    const isRtl = i18n.language === 'ur';

    // ✅ Handle language change from other tabs
    useEffect(() => {
        const handleStorage = (e) => {
            if (e.key === 'language') {
                i18n.changeLanguage(e.newValue);
            }
        };

        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, [i18n]);

    // ✅ Apply Dynamic Branding Colors
    useEffect(() => {
        if (store?.brandingColors) {
            const { primary, secondary } = store.brandingColors;
            document.documentElement.style.setProperty('--shifa-blue', primary || '#2E659A');
            document.documentElement.style.setProperty('--shifa-green', secondary || '#46A14A');
            // Update Tailwind-compatible variables if needed
            document.documentElement.style.setProperty('--color-shifa-blue', primary || '#2E659A');
            document.documentElement.style.setProperty('--color-shifa-green', secondary || '#46A14A');
        }
    }, [store]);

    const toggleLanguage = () => {
        const newLang = i18n.language === 'ur' ? 'en' : 'ur';
        i18n.changeLanguage(newLang);
        localStorage.setItem('language', newLang);
        // ✅ Notify other tabs
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'language',
            newValue: newLang
        }));
    };

    const layout = store?.layout || 'sidebar';
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const Overlay = () => (
        (isExpired || isBlocked) && !isLoading && (
            <div className="absolute inset-0 z-110 bg-white/60 backdrop-blur-md flex items-center justify-center p-6">
                <div className="bg-white p-12 rounded-[3.5rem] shadow-2xl border border-slate-100 max-w-lg w-full text-center space-y-8">
                    <div className={`w-24 h-24 rounded-[2.5rem] flex items-center justify-center mx-auto ${isBlocked ? 'bg-rose-50 text-rose-500' : 'bg-amber-50 text-amber-500'}`}>
                        {isBlocked ? <Lock className="w-12 h-12" /> : <AlertCircle className="w-12 h-12" />}
                    </div>
                    <div>
                        <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-3">
                            {isBlocked ? 'Account Blocked' : 'Subscription Expired'}
                        </h2>
                        <p className="text-slate-500 font-medium leading-relaxed">
                            {isBlocked
                                ? 'Your business account has been temporarily blocked by the administration. Please contact support for more details.'
                                : 'Your access to ShifaHub features has expired. To continue managing your pharmacy, please renew your subscription.'
                            }
                        </p>
                    </div>
                    <div className="flex flex-col gap-4 pt-4">
                        {!isBlocked && (
                            <button
                                onClick={() => window.location.href = '/dashboard/subscription'}
                                className="w-full bg-shifa-gradient text-white py-5 rounded-2xl font-black text-lg shadow-xl shadow-shifa-blue/20 hover:scale-105 transition-transform"
                            >
                                Renew Subscription
                            </button>
                        )}
                        <button
                            onClick={logout}
                            className="w-full bg-slate-50 text-slate-400 py-4 rounded-2xl font-bold hover:bg-slate-100 transition-all"
                        >
                            Log Out
                        </button>
                    </div>
                </div>
            </div>
        )
    );

    const LanguageToggle = () => (
        <button
            onClick={toggleLanguage}
            className={`fixed bottom-4 ${isRtl ? 'right-4' : 'left-4'} z-50 p-3 bg-white rounded-2xl shadow-2xl text-xs font-black text-shifa-blue border border-slate-100 flex items-center gap-2 hover:bg-slate-50 transition-all`}
        >
            <span className="w-2 h-2 rounded-full bg-shifa-green animate-pulse" />
            {i18n.language === 'ur' ? 'English' : 'اردو'}
        </button>
    );

    const PlatformAlert = ({ alert }) => {
        if (!alert || !alert.active || !alert.message) return null;

        const bgColor = alert.type === 'danger' ? 'bg-rose-500' : alert.type === 'warning' ? 'bg-amber-500' : 'bg-shifa-blue';
        const Icon = alert.type === 'danger' ? AlertTriangle : alert.type === 'warning' ? AlertCircle : Info;

        return (
            <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                className={`${bgColor} text-white px-6 py-3 flex items-center justify-between gap-4 shadow-lg shadow-black/10`}
            >
                <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5" />
                    <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-3">
                        <span className="font-black uppercase tracking-widest text-[10px] bg-white/20 px-2 py-0.5 rounded">
                            {alert.title || 'Platform Alert'}
                        </span>
                        <p className="text-sm font-bold leading-none">{alert.message}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 opacity-60 text-[10px] font-black uppercase tracking-widest whitespace-nowrap">
                    <Megaphone className="w-3 h-3" /> Broadcast
                </div>
            </motion.div>
        );
    };

    if (layout === 'navbar') {
        return (
            <div className={`flex h-screen flex-col bg-gray-50 ${isRtl ? 'font-urdu' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
                <CommandPalette />
                <PlatformAlert alert={store?.systemAlert} />
                <Navbar isAdmin={false} onMobileMenuOpen={() => setMobileMenuOpen(true)} />
                <Sidebar isAdmin={false} forceMobile={true} mobileOpen={mobileMenuOpen} onMobileClose={() => setMobileMenuOpen(false)} />

                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 relative w-full">
                    <div className="container mx-auto h-full flex flex-col pt-6 pb-6">
                        <Outlet />
                    </div>
                    <Overlay />
                </main>
                <LanguageToggle />
            </div>
        );
    }

    return (
        <div className={`flex h-screen bg-gray-50 ${isRtl ? 'font-urdu' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
            <CommandPalette />
            <Sidebar isAdmin={false} />

            <div className="flex-1 flex flex-col overflow-hidden">
                <PlatformAlert alert={store?.systemAlert} />
                <Header onLogout={logout} />

                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 p-6 relative">
                    <div className="container mx-auto">
                        <Outlet />
                    </div>
                    <Overlay />
                </main>

                <LanguageToggle />
            </div>
        </div>
    );
};

export default DashboardLayout;