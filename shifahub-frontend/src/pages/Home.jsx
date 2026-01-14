// src/pages/Home.jsx
import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CloudOff, Globe, Zap, CheckCircle2, Sparkles, Star, ZapIcon, Shield } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import api from '../utils/axios';
import { useEffect, useState } from 'react';

const Home = () => {
    const { t, i18n } = useTranslation();
    const { hash } = useLocation();
    const isRtl = i18n.language === 'ur';
    const [plans, setPlans] = useState([]);

    useEffect(() => {
        if (hash === '#pricing') {
            const element = document.getElementById('pricing');
            if (element) {
                element.scrollIntoView({ behavior: 'smooth' });
            }
        }
    }, [hash, plans]);

    useEffect(() => {
        const fetchPlans = async () => {
            try {
                const res = await api.get('/subscription/public/plans');
                setPlans(res.data.plans);
            } catch (err) {
                console.error('Fetch plans error:', err);
            }
        };
        fetchPlans();
    }, []);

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

            {/* Pricing Section - Pro Refined */}
            <section id="pricing" className="py-40 bg-[#020617] relative overflow-hidden scroll-mt-24">
                {/* Pro Background Elements */}
                <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03]" />
                <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-shifa-blue/10 rounded-full blur-[150px] animate-pulse" />
                <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-shifa-green/10 rounded-full blur-[150px] animate-pulse" />

                <div className="container mx-auto px-6 relative z-10">
                    <div className="text-center max-w-4xl mx-auto mb-20">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            className="inline-flex items-center gap-2 px-6 py-2 bg-white/5 backdrop-blur-md rounded-full text-shifa-green text-xs font-black uppercase tracking-[0.3em] mb-8 border border-white/10"
                        >
                            <Star className="w-4 h-4 fill-shifa-green" />
                            {isRtl ? 'بہترین قیمتیں' : 'Premium Subscription'}
                        </motion.div>

                        <h2 className="text-5xl md:text-7xl font-black text-white tracking-tight mb-8 leading-[1.2]">
                            {isRtl ? 'اپنے کاروبار کو' : 'Empower Your Clinic with'} <br />
                            <span className="text-shifa-gradient inline-block py-2">
                                {isRtl ? 'اگلی سطح پر لے جائیں' : 'Next-Gen Management'}
                            </span>
                        </h2>

                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            className="inline-block relative mt-4"
                        >
                            <div className="absolute -inset-1 bg-shifa-gradient rounded-2xl blur opacity-30 animate-pulse" />
                            <div className="relative text-lg md:text-xl text-slate-100 font-bold uppercase tracking-widest bg-slate-900 border border-white/10 px-8 py-4 rounded-2xl flex items-center gap-4">
                                <span className="flex h-3 w-3 relative">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-shifa-green opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-shifa-green"></span>
                                </span>
                                🎁 {isRtl ? 'صرف پہلے مہینے کے لیے ' : 'Special Offer: '}
                                <span className="text-shifa-green underline decoration-shifa-green/30 underline-offset-4">
                                    1 {isRtl ? 'مہینہ مفت ٹرائل' : 'Month Free Trial'}
                                </span>
                                {isRtl ? 'ہر پلان پر' : 'on All Plans'}
                            </div>
                        </motion.div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mt-12">
                        {plans.length > 0 ? (
                            plans.map((plan, i) => {
                                const isPro = plan.name.toLowerCase().includes('pro');
                                return (
                                    <motion.div
                                        key={plan._id}
                                        initial={{ opacity: 0, y: 30 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.1, duration: 0.5 }}
                                        viewport={{ once: true }}
                                        className={`relative p-1 bg-linear-to-b ${isPro ? 'from-shifa-blue/40 to-shifa-green/40 shadow-2xl shadow-shifa-blue/10' : 'from-white/10 to-transparent shadow-xl'} rounded-[3.5rem] group`}
                                    >
                                        <div className="bg-slate-900/90 backdrop-blur-3xl h-full w-full rounded-[3.4rem] p-10 flex flex-col relative overflow-hidden transition-all duration-500 group-hover:bg-slate-900">
                                            {/* Decorative Background Icon */}
                                            <Sparkles className="absolute -bottom-10 -right-10 w-40 h-40 text-white/5 opacity-0 group-hover:opacity-10 transition-opacity duration-700 pointer-events-none" />

                                            {isPro && (
                                                <div className="absolute top-6 right-6 bg-shifa-gradient text-white px-4 py-1.5 rounded-full font-black text-[10px] uppercase tracking-widest shadow-lg">
                                                    Best Value
                                                </div>
                                            )}

                                            <div className="mb-8 flex items-center gap-4">
                                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border border-white/5 ${isPro ? 'bg-shifa-blue/10 text-shifa-blue' : 'bg-white/5 text-slate-400'}`}>
                                                    {isPro ? <ZapIcon className="w-7 h-7" /> : <Shield className="w-7 h-7" />}
                                                </div>
                                                <h3 className="text-3xl font-black text-white">{plan.name}</h3>
                                            </div>

                                            <div className="flex items-baseline gap-2 mb-10">
                                                <span className="text-5xl font-black text-white tracking-tighter">Rs.{plan.price.toLocaleString()}</span>
                                                <span className="text-slate-500 font-bold uppercase text-xs tracking-widest">
                                                    / {plan.durationType === 'monthly' ? (isRtl ? 'ماہانہ' : 'month') : plan.durationType}
                                                </span>
                                            </div>

                                            <div className="space-y-5 mb-12 flex-grow">
                                                <div className="flex items-center gap-4 p-4 bg-shifa-green/5 rounded-2xl border border-shifa-green/10 text-shifa-green">
                                                    <div className="w-6 h-6 rounded-full bg-shifa-green/10 flex items-center justify-center shrink-0">
                                                        <CheckCircle2 className="w-4 h-4" />
                                                    </div>
                                                    <span className="font-bold text-sm tracking-tight">{isRtl ? '1 مہینہ بالکل مفت' : '30-Day Free Trial Included'}</span>
                                                </div>

                                                {plan.features.map((feature, idx) => (
                                                    <div key={idx} className="flex items-start gap-4 group/item">
                                                        <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center shrink-0 mt-0.5 group-hover/item:bg-white/10 transition-colors">
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 group-hover/item:text-shifa-blue transition-colors" />
                                                        </div>
                                                        <span className="text-slate-400 font-medium text-sm leading-relaxed group-hover/item:text-slate-200 transition-colors">{feature}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            <Link
                                                to="/auth/register"
                                                className={`relative overflow-hidden w-full py-5 rounded-[2rem] font-black text-center transition-all duration-300 ${isPro
                                                    ? 'bg-shifa-gradient text-white shadow-xl shadow-shifa-blue/30 hover:scale-[1.03] active:scale-100'
                                                    : 'bg-white text-slate-900 hover:bg-slate-100 hover:scale-[1.02]'}`}
                                            >
                                                <span className="relative z-10 uppercase tracking-widest text-sm">{isRtl ? 'ابھی شروع کریں' : 'Claim Free Month'}</span>
                                            </Link>
                                        </div>
                                    </motion.div>
                                );
                            })
                        ) : (
                            <div className="col-span-3 text-center py-40">
                                <div className="w-16 h-16 border-4 border-shifa-blue/20 border-t-shifa-blue rounded-full animate-spin mx-auto mb-6" />
                                <p className="text-slate-500 font-bold uppercase tracking-widest animate-pulse">
                                    Crafting perfection...
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="mt-20 text-center">
                        <p className="text-slate-500 font-medium text-sm">
                            {isRtl ? 'کوئی کریڈٹ کارڈ درکار نہیں ہے۔ کسی بھی وقت منسوخ کریں۔' : 'No credit card required to start. Cancel anytime during trial.'}
                        </p>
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