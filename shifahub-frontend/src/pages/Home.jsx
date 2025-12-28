// src/pages/Home.jsx
import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CloudOff, Globe, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

const Home = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    return (
        <div className={`overflow-x-hidden ${isRtl ? 'font-urdu' : ''}`}>
            {/* Hero Section */}
            <section className="relative pt-20 pb-32 flex items-center overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[150%] bg-slate-50 rounded-[100%] blur-[100px] -z-10" />

                <div className="container mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
                    <div className="lg:col-span-7 relative z-10 text-center lg:text-left">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-shifa-blue/5 rounded-2xl text-shifa-blue text-xs font-black uppercase tracking-widest mb-8 border border-shifa-blue/10"
                        >
                            <span className="w-2 h-2 rounded-full bg-shifa-blue animate-pulse" />
                            {isRtl ? 'میڈیکل اسٹورز کا جدید مستقبل' : 'The Future of Medical Stores'}
                        </motion.div>

                        <motion.h1
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="text-6xl md:text-8xl font-black text-slate-900 tracking-tighter leading-[0.9] mb-8"
                        >
                            {t('shifa')}<span className="text-shifa-blue">{t('hub')}</span><br />
                            <span className="text-shifa-green">{isRtl ? 'سمارٹ سافٹ ویئر' : 'Smart Software'}</span>
                        </motion.h1>

                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="text-xl md:text-2xl text-slate-500 font-medium max-w-2xl mb-12 leading-relaxed"
                        >
                            {t('home.subtitle')}
                        </motion.p>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="flex flex-col sm:flex-row items-center gap-6 justify-center lg:justify-start"
                        >
                            <Link 
                                to="/auth/login" 
                                className="bg-shifa-gradient text-white px-10 py-5 rounded-[2rem] font-black text-lg shadow-2xl shadow-shifa-blue/30 hover:scale-105 transition-transform flex items-center gap-3"
                            >
                                {t('home.getStarted')}
                                <ArrowRight className={isRtl ? 'rotate-180' : ''} />
                            </Link>
                            <a 
                                href="#features" 
                                className="text-slate-900 font-black text-lg hover:text-shifa-blue transition-colors"
                            >
                                {isRtl ? 'خصوصیات دیکھیں' : 'Learn More'}
                            </a>
                        </motion.div>
                    </div>

                    <div className="lg:col-span-12 mt-20">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.4 }}
                            className="bg-slate-900 rounded-[4rem] p-4 md:p-8 shadow-2xl shadow-slate-900/40 relative overflow-hidden"
                        >
                            <div className="absolute inset-0 bg-shifa-gradient opacity-10 blur-[100px]" />
                            <img
                                src="https://images.unsplash.com/photo-1585435557343-3b092031a831"
                                alt="Dashboard Preview"
                                className="rounded-[3rem] w-full shadow-2xl relative z-10"
                                loading="lazy"
                                onError={(e) => {
                                    e.target.src = '/placeholder-dashboard.png';
                                }}
                            />
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section id="features" className="py-32 bg-white">
                <div className="container mx-auto px-6">
                    <div className="text-center max-w-3xl mx-auto mb-24">
                        <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-6">
                            {t('home.features')}
                        </h2>
                        <p className="text-xl text-slate-500 font-medium">
                            {isRtl ? 'ہم میڈیکل اسٹورز کے روزمرہ کے مسائل کو سمجھتے ہیں۔' : "We've built ShifaHub specifically for the challenges of Pakistani medical stores."}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                        {[
                            { title: t('home.offline'), desc: t('home.offlineDesc'), icon: CloudOff, color: 'text-shifa-blue', bg: 'bg-blue-50' },
                            { title: t('home.urdu'), desc: t('home.urduDesc'), icon: Globe, color: 'text-shifa-green', bg: 'bg-green-50' },
                            { title: t('home.simple'), desc: t('home.simpleDesc'), icon: Zap, color: 'text-amber-500', bg: 'bg-amber-50' }
                        ].map((feature, i) => (
                            <motion.div
                                key={i}
                                whileHover={{ y: -10 }}
                                className="p-10 rounded-[3rem] border border-slate-100 bg-slate-50/50 hover:bg-white hover:shadow-2xl hover:shadow-slate-200/50 transition-all group"
                            >
                                <div className={`w-20 h-20 ${feature.bg} rounded-3xl flex items-center justify-center mb-10 transition-transform group-hover:scale-110 shadow-lg shadow-black/5`}>
                                    <feature.icon className={`w-10 h-10 ${feature.color}`} />
                                </div>
                                <h3 className="text-2xl font-black text-slate-900 mb-4">{feature.title}</h3>
                                <p className="text-slate-500 font-medium leading-relaxed">
                                    {feature.desc}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Stats Section */}
            <section className="py-32 bg-slate-50">
                <div className="container mx-auto px-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-12 text-center">
                        {[
                            { label: isRtl ? 'فعال اسٹورز' : 'Active Stores', value: '500+' },
                            { label: isRtl ? 'روزانہ کی فروخت' : 'Daily Sales', value: '10k+' },
                            { label: isRtl ? 'اپ ٹائم' : 'Uptime', value: '99.9%' },
                            { label: isRtl ? 'تکنیکی مدد' : 'Support', value: '24/7' }
                        ].map((stat, i) => (
                            <div key={i}>
                                <p className="text-5xl font-black text-slate-900 tracking-tighter mb-2">{stat.value}</p>
                                <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">{stat.label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Home;