// src/components/layout/Header.jsx
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import api from '../../utils/axios';
import { Bell, LogOut, Search, User, Sparkles, Settings, MessageCircle, Phone } from 'lucide-react';
import { Menu, X } from 'lucide-react';

const Header = ({ onLogout, isAdmin = false }) => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    const { data: notificationCount = 0 } = useQuery({
        queryKey: ['notifications', 'unread-count'],
        queryFn: async () => {
            try {
                const res = await api.get('/notifications/unread-count');
                return res.data.count || 0;
            } catch (err) {
                console.warn('Failed to fetch notifications:', err);
                return 0;
            }
        },
        refetchInterval: 60000,
        retry: 1
    });

    return (
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 p-4 px-4 md:px-8 flex justify-between items-center h-20 md:h-24 sticky top-0 z-40" dir={isRtl ? 'rtl' : 'ltr'}>
            <div className="flex-1 max-w-xl group mx-2 md:mx-0">
                {/* Search Bar - Responsive */}
                <div className="relative">
                    <Search className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-4 md:w-5 h-4 md:h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                    <input
                        type="text"
                        placeholder={isRtl ? 'تلاش کریں...' : 'Search...'}
                        className={`w-full ${isRtl ? 'pr-10 md:pr-12 pl-4 md:pl-6' : 'pl-10 md:pl-12 pr-4 md:pl-6'} py-2.5 md:py-3.5 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 focus:outline-none focus:ring-4 focus:ring-shifa-blue/5 transition-all text-xs md:text-sm font-medium text-slate-900`}
                    />
                </div>
            </div>

            <div className="flex items-center gap-6">
                {/* Mobile Sidebar Toggle - Only on small screens */}
                <button
                    onClick={() => window.dispatchEvent(new CustomEvent('toggle-sidebar'))}
                    className="lg:hidden p-2.5 rounded-2xl bg-white border border-slate-100 shadow-sm text-slate-600 active:scale-95"
                    aria-label="Toggle menu"
                >
                    <Menu className="w-5 h-5" />
                </button>
                {/* Pro Badge - Hide for Admin */}
                {!isAdmin && (
                    <div className="flex items-center gap-4">
                        {/* Promo Contact */}
                        <div className="hidden xl:flex flex-col items-end">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none mb-1">{isRtl ? 'پروموشن کے لیے' : 'For Promotion'}</p>
                            <a
                                href="https://wa.me/923040247439"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1.5 text-slate-700 hover:text-shifa-blue transition-colors group"
                            >
                                <MessageCircle className="w-4 h-4 text-shifa-green" />
                                <span className="text-xs font-black tracking-tight">+92 304 0247439</span>
                            </a>
                        </div>

                        <div className="hidden lg:flex items-center gap-2 px-4 py-2 bg-linear-to-r from-shifa-blue to-shifa-green rounded-2xl shadow-lg shadow-shifa-blue/10">
                            <Sparkles className="text-white w-4 h-4" />
                            <span className="text-xs font-black text-white uppercase tracking-widest">{isRtl ? 'پریمیم' : 'Premium'}</span>
                        </div>
                    </div>
                )}

                <div className="h-8 w-px bg-slate-100 hidden sm:block" />

                <div className="flex items-center gap-3">
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => window.location.href = isAdmin ? '/admin/payments' : '/dashboard/notifications'}
                        className="p-3 text-slate-500 hover:bg-slate-50 rounded-2xl transition-all relative group"
                        title="Notifications"
                    >
                        <Bell className="w-6 h-6 group-hover:text-shifa-blue transition-colors" />
                        {notificationCount > 0 && (
                            <span className="absolute top-2 right-2 bg-red-500 text-white text-[10px] font-black rounded-full h-5 w-5 flex items-center justify-center border-4 border-white">
                                {notificationCount}
                            </span>
                        )}
                    </motion.button>

                    {!isAdmin && (
                        <div
                            onClick={() => window.location.href = '/dashboard/settings'}
                            className="h-10 w-10 rounded-2xl bg-slate-100 flex items-center justify-center border border-slate-200 cursor-pointer hover:border-shifa-blue/30 transition-colors"
                            title={t('settings')}
                        >
                            <Settings className="text-slate-400 w-6 h-6" />
                        </div>
                    )}

                    {isAdmin && (
                        <div
                            onClick={() => window.location.href = '/admin/profile'}
                            className="h-10 w-10 rounded-2xl bg-slate-100 flex items-center justify-center border border-slate-200 cursor-pointer hover:border-shifa-blue/30 transition-colors"
                            title="Admin Profile"
                        >
                            <User className="text-slate-400 w-6 h-6" />
                        </div>
                    )}

                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={onLogout}
                        className={`flex items-center gap-2 text-sm font-black text-slate-500 hover:text-red-500 transition-colors group ${isRtl ? 'mr-2' : 'ml-2'}`}
                        title={t('logout')}
                    >
                        <div className="p-3 rounded-2xl border border-slate-100 group-hover:bg-red-50 group-hover:border-red-100 transition-all">
                            <LogOut className="w-5 h-5" />
                        </div>
                    </motion.button>
                </div>
            </div>
        </header>
    );
};

export default Header;