// src/layouts/LandingLayout.jsx
import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Globe, LogIn, LayoutDashboard, Menu, X } from 'lucide-react';
import { getAuthData, isAuthenticated } from '../utils/auth';
import { motion, AnimatePresence } from 'framer-motion';
import logo from '../assets/logo.jpeg';

const LandingLayout = () => {
    const { t, i18n } = useTranslation();
    const [isMenuOpen, setIsMenuOpen] = React.useState(false);
    const auth = getAuthData();
    const loggedIn = isAuthenticated();
    const isRtl = i18n.language === 'ur';

    const toggleLanguage = () => {
        const newLang = i18n.language === 'en' ? 'ur' : 'en';
        // ✅ Validate language
        if (['en', 'ur'].includes(newLang)) {
            i18n.changeLanguage(newLang);
            localStorage.setItem('language', newLang);
        }
    };

    const navLinks = [
        { path: '/', label: t('nav.home') },
        { path: '/about', label: t('nav.about') },
        { path: '/contact', label: t('nav.contact') },
    ];

    const dashboardPath = auth?.role === 'superAdmin' ? '/admin/stores' : '/dashboard';

    return (
        <div className={`min-h-screen flex flex-col bg-white overflow-x-hidden ${isRtl ? 'font-urdu' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
            {/* Professional Navbar */}
            <header className="fixed top-0 left-0 right-0 z-100 bg-white/70 backdrop-blur-xl border-b border-slate-100">
                <div className="container mx-auto px-6 h-24 flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-3 group">
                        <motion.div
                            whileHover={{ rotate: 5, scale: 1.05 }}
                            className="w-12 h-12 bg-shifa-gradient rounded-2xl flex items-center justify-center shadow-xl shadow-shifa-blue/20"
                        >
                            <img src={logo} alt="ShifaHub" className="w-full h-full object-cover rounded-2xl" />
                        </motion.div>
                        <div className="flex flex-col">
                            <span className="text-2xl font-black text-slate-900 tracking-tighter group-hover:text-shifa-blue transition-colors leading-none">
                                {t('shifa')}<span className="text-shifa-green">{t('hub')}</span>
                            </span>
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Medical SaaS</span>
                        </div>
                    </Link>

                    {/* Desktop Nav */}
                    <nav className="hidden lg:flex items-center gap-10">
                        {navLinks.map((link) => (
                            <Link
                                key={link.path}
                                to={link.path}
                                className="text-sm font-black text-slate-600 hover:text-shifa-blue transition-all uppercase tracking-widest relative group"
                            >
                                {link.label}
                                <span className="absolute -bottom-2 left-0 w-0 h-1 bg-shifa-gradient rounded-full group-hover:w-full transition-all duration-300" />
                            </Link>
                        ))}
                    </nav>

                    <div className="flex items-center gap-4">
                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={toggleLanguage}
                            className="hidden sm:flex items-center gap-2 px-4 py-2 hover:bg-slate-50 rounded-2xl transition-all text-xs font-black text-slate-500 uppercase tracking-widest"
                        >
                            <Globe className="w-4 h-4 text-shifa-blue" />
                            {i18n.language === 'en' ? 'اردو' : 'English'}
                        </motion.button>

                        <div className="h-8 w-px bg-slate-100 mx-2 hidden sm:block" />

                        {loggedIn ? (
                            <Link
                                to={dashboardPath}
                                className="bg-slate-900 text-white px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-3 border border-slate-800"
                            >
                                <LayoutDashboard className="w-4 h-4 text-shifa-green" />
                                {t('dashboard')}
                            </Link>
                        ) : (
                            <Link
                                to="/auth/login"
                                className="bg-shifa-gradient text-white px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:shadow-shifa-blue/30 transition-all shadow-xl shadow-shifa-blue/10 flex items-center gap-3"
                            >
                                <LogIn className="w-4 h-4" />
                                {t('login')}
                            </Link>
                        )}

                        {/* Mobile Menu Toggle */}
                        <button
                            className="lg:hidden p-3 bg-slate-50 rounded-2xl text-slate-900"
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                        >
                            {isMenuOpen ? <X /> : <Menu />}
                        </button>
                    </div>
                </div>
            </header>

            {/* Mobile Nav Overlay */}
            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="fixed inset-0 z-90 bg-white pt-28 px-6 lg:hidden"
                    >
                        <nav className="flex flex-col gap-6">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.path}
                                    to={link.path}
                                    onClick={() => setIsMenuOpen(false)}
                                    className="text-4xl font-black text-slate-900 tracking-tighter"
                                >
                                    {link.label}
                                </Link>
                            ))}
                            <div className="h-px bg-slate-100 my-4" />
                            <button onClick={toggleLanguage} className="text-xl font-bold flex items-center gap-3 text-shifa-blue">
                                <Globe /> {i18n.language === 'en' ? 'اردو' : 'English Interface'}
                            </button>
                        </nav>
                    </motion.div>
                )}
            </AnimatePresence>

            <main className="flex-1 pt-24">
                <Outlet />
            </main>

            {/* Premium Footer */}
            <footer className="bg-slate-900 text-white pt-24 pb-12 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-shifa-gradient" />
                <div className="absolute bottom-0 right-0 w-96 h-96 bg-shifa-blue/5 rounded-full blur-[120px]" />

                <div className="container mx-auto px-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-16 mb-24">
                        <div className="md:col-span-2 text-right md:text-left">
                            <div className={`flex items-center gap-3 mb-8 ${isRtl ? 'justify-end md:justify-start' : ''}`}>
                                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
                                    <img src={logo} alt="Logo" className="w-8 h-8 rounded-lg" />
                                </div>
                                <span className="text-3xl font-black tracking-tighter">{t('shifa')}<span className="text-shifa-green">{t('hub')}</span></span>
                            </div>
                            <p className="text-slate-400 font-medium text-lg max-w-md leading-relaxed ml-auto md:ml-0">
                                {t('home.footerDesc')}
                            </p>
                        </div>
                        <div className={isRtl ? 'text-right' : 'text-left'}>
                            <h4 className="text-xs font-black uppercase tracking-[0.2em] text-shifa-green mb-8">{t('quickLinks')}</h4>
                            <ul className="space-y-4 font-bold text-slate-300">
                                <li><Link to="/" className="hover:text-white transition-colors">{t('nav.home')}</Link></li>
                                <li><Link to="/about" className="hover:text-white transition-colors">{t('ourStory')}</Link></li>
                                <li><Link to="/contact" className="hover:text-white transition-colors">{t('support')}</Link></li>
                                <li><Link to="/auth/login" className="hover:text-white transition-colors">{t('login')}</Link></li>
                            </ul>
                        </div>
                        <div className={isRtl ? 'text-right' : 'text-left'}>
                            <h4 className="text-xs font-black uppercase tracking-[0.2em] text-shifa-blue mb-8">{t('legal')}</h4>
                            <ul className="space-y-4 font-bold text-slate-300">
                                <li><Link to="/privacy" className="hover:text-white transition-colors">{t('privacyPolicy')}</Link></li>
                                <li><Link to="/terms" className="hover:text-white transition-colors">{t('termsOfUse')}</Link></li>
                                <li><Link to="/refund" className="hover:text-white transition-colors">Refund Policy</Link></li>
                                <li><Link to="/sla" className="hover:text-white transition-colors">SLA</Link></li>
                            </ul>
                        </div>
                    </div>

                    <div className={`pt-12 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-8 text-sm font-bold text-slate-500 ${isRtl ? 'md:flex-row-reverse' : ''}`}>
                        <p dir="ltr">&copy; {new Date().getFullYear()} ShifaHub Technologies. All rights reserved.</p>
                        <div className="flex gap-8">
                            <a href="#" className="hover:text-white transition-colors">Twitter</a>
                            <a href="#" className="hover:text-white transition-colors">LinkedIn</a>
                            <a href="#" className="hover:text-white transition-colors">Facebook</a>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default LandingLayout;