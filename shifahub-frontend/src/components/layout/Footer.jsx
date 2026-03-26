import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
    Twitter,
    Linkedin,
    Facebook,
    ShieldCheck,
    Activity,
    Server,
    Clock,
    Heart
} from 'lucide-react';
import logo from '../../assets/logo.jpeg';

const Footer = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    // Mock Backup Time (In real app, fetch from API)
    const lastBackup = new Date();
    lastBackup.setHours(3, 0, 0, 0); // 3:00 AM today

    return (
        <footer className="relative bg-slate-900 text-white pt-24 pb-12 overflow-hidden font-sans">
            {/* Glassmorphic Background Elements */}
            <div className="absolute top-0 left-0 w-full h-1 bg-shifa-gradient shadow-[0_0_50px_rgba(37,99,235,0.5)]" />
            <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-shifa-blue/5 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] bg-shifa-green/5 rounded-full blur-[100px] pointer-events-none" />

            <div className="container mx-auto px-6 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-16 mb-20">
                    {/* Brand Column */}
                    <div className="md:col-span-2 text-right md:text-left">
                        <Link to="/" className={`inline-flex items-center gap-3 mb-8 group ${isRtl ? 'flex-row-reverse' : ''}`}>
                            <div className="w-12 h-12 bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl flex items-center justify-center group-hover:bg-white/20 transition-all duration-300">
                                <img src={logo} alt="ShifaHub Logo" loading="lazy" className="w-9 h-9 rounded-xl shadow-lg" />

                            </div>
                            <div className={`flex flex-col ${isRtl ? 'items-end' : 'items-start'}`}>
                                <span className="text-3xl font-black tracking-tighter text-white">
                                    {t('shifa')}<span className="text-shifa-green">{t('hub')}</span>
                                </span>
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">
                                    Enterprise Retail OS
                                </span>
                            </div>
                        </Link>
                        <p className={`text-slate-400 font-medium text-lg max-w-md leading-relaxed ${isRtl ? 'ml-auto text-right' : ''}`}>
                            {t('home.footerDesc')}
                        </p>

                        {/* System Status Mockup */}
                        <div className={`mt-8 inline-flex items-center gap-3 px-4 py-2 bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-full ${isRtl ? 'flex-row-reverse' : ''}`}>
                            <span className="relative flex h-2.5 w-2.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                            </span>
                            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                                {isRtl ? 'سسٹم فعال ہے' : 'All Systems Operational'}
                            </span>
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div className={isRtl ? 'text-right' : 'text-left'}>
                        <h4 className="text-xs font-black uppercase tracking-[0.2em] text-shifa-green mb-8 flex items-center gap-2 justify-end md:justify-start">
                            {isRtl && <Activity className="w-4 h-4" />}
                            {t('quickLinks')}
                            {!isRtl && <Activity className="w-4 h-4" />}
                        </h4>
                        <ul className="space-y-4">
                            {[
                                { to: '/', label: t('nav.home') },
                                { to: '/about', label: t('ourStory') },
                                { to: '/contact', label: t('support') },
                                { to: '/auth/login', label: t('login') },
                            ].map((link) => (
                                <li key={link.to}>
                                    <Link
                                        to={link.to}
                                        className="text-slate-400 hover:text-white font-bold transition-all hover:translate-x-1 inline-block"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Legal Links */}
                    <div className={isRtl ? 'text-right' : 'text-left'}>
                        <h4 className="text-xs font-black uppercase tracking-[0.2em] text-shifa-blue mb-8 flex items-center gap-2 justify-end md:justify-start">
                            {isRtl && <ShieldCheck className="w-4 h-4" />}
                            {t('legal')}
                            {!isRtl && <ShieldCheck className="w-4 h-4" />}
                        </h4>
                        <ul className="space-y-4">
                            {[
                                { to: '/privacy', label: t('privacyPolicy') },
                                { to: '/terms', label: t('termsOfUse') },
                                { to: '/refund', label: 'Refund Policy' },
                                { to: '/sla', label: 'Service Level Agreement' },
                            ].map((link) => (
                                <li key={link.to}>
                                    <Link
                                        to={link.to}
                                        className="text-slate-400 hover:text-white font-bold transition-all hover:translate-x-1 inline-block"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* Bottom Bar */}
                <div className="pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8 text-xs font-bold text-slate-500">
                    <div className="flex flex-col md:flex-row items-center gap-6">
                        <p>&copy; {new Date().getFullYear()} ShifaHub Technologies.</p>

                        <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-lg border border-white/5">
                            <Server className="w-3 h-3 text-shifa-blue" />
                            <span className="text-slate-400">v2.4.0 (Stable)</span>
                        </div>

                        <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-lg border border-white/5">
                            <Clock className="w-3 h-3 text-purple-400" />
                            <span className="text-slate-400">
                                {isRtl ? 'آخری بیک اپ:' : 'Last Backup:'} <span className="text-slate-300">3:00 AM</span>
                            </span>
                        </div>
                    </div>

                    <div className="flex gap-6">
                        {[Twitter, Linkedin, Facebook].map((Icon, i) => (
                            <motion.a
                                key={i}
                                href="#"
                                whileHover={{ y: -3, color: '#2563ea' }}
                                className="text-slate-400 transition-colors"
                            >
                                <Icon className="w-5 h-5" />
                            </motion.a>
                        ))}
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
