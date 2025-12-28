// src/pages/About.jsx
import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Heart, Shield, Zap, Target } from 'lucide-react';

const About = () => {
    const { t } = useTranslation();

    const stats = [
        { label: 'Partners', value: '50+' },
        { label: 'Medicines Managed', value: '10k+' },
        { label: 'Uptime', value: '99.9%' },
        { label: 'Satisfaction', value: '100%' },
    ];

    const values = [
        { title: 'Amanat (Trust)', desc: 'We treat customer and store data as a sacred trust, ensuring maximum privacy and security.', icon: Shield },
        { title: 'Simplicity', desc: 'No complicated training needed. Our software is designed to be usable by anyone, instantly.', icon: Zap },
        { title: 'Mission-Driven', desc: 'Our goal is to digitize over 1,000 local pharmacies in Pakistan by 2026.', icon: Target },
    ];

    return (
        <div className="bg-white">
            {/* Header */}
            <section className="py-24 bg-slate-50 relative overflow-hidden">
                <div className="container mx-auto px-6 text-center relative z-10">
                    <motion.h1
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="text-5xl md:text-7xl font-black text-slate-900 tracking-tight mb-6"
                    >
                        Our Mission to <br />
                        <span className="text-shifa-gradient">Help Pakistan Heal</span>
                    </motion.h1>
                    <p className="text-xl text-slate-500 font-bold max-w-2xl mx-auto uppercase tracking-widest">
                        The Story of ShifaHub
                    </p>
                </div>
            </section>

            {/* Story */}
            <section className="py-32">
                <div className="container mx-auto px-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-24 items-center">
                        <div className="relative">
                            <motion.div
                                initial={{ opacity: 0, x: -20 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                className="bg-slate-900 rounded-[4rem] p-12 text-white relative z-10"
                            >
                                <Heart className="text-red-500 w-16 h-16 mb-8 animate-pulse" />
                                <h3 className="text-3xl font-black mb-6">Born from Necessity</h3>
                                <p className="text-slate-400 font-medium text-lg leading-relaxed mb-8">
                                    ShifaHub started after witnessing local medical store owners in Pakistan struggling with load-shedding and manual paper-based record keeping.
                                </p>
                                <p className="text-slate-400 font-medium text-lg leading-relaxed">
                                    We realized that while modern countries have advanced pharmacy systems, our local stores needed something simpler, offline-ready, and bilingual.
                                </p>
                            </motion.div>
                            <div className="absolute top-10 right-[-20px] w-full h-full border-4 border-shifa-blue rounded-[4rem] -z-1" />
                        </div>

                        <div className="space-y-12">
                            <div>
                                <h2 className="text-4xl font-black text-slate-900 mb-6 tracking-tight">Why ShifaHub?</h2>
                                <p className="text-slate-500 font-bold text-lg leading-relaxed">
                                    Most pharmacy software requires expensive hardware or high-speed internet. ShifaHub runs on any modern browser and works perfectly even during internet outages.
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-8">
                                {stats.map(s => (
                                    <div key={s.label}>
                                        <p className="text-4xl font-black text-shifa-blue mb-1">{s.value}</p>
                                        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">{s.label}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Values */}
            <section className="py-32 bg-slate-900 text-white relative overflow-hidden">
                <div className="container mx-auto px-6">
                    <div className="text-center mb-20">
                        <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-4">Our Core Values</h2>
                        <div className="w-24 h-1 bg-shifa-green mx-auto rounded-full" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                        {values.map((v, i) => (
                            <motion.div
                                key={i}
                                whileHover={{ scale: 1.02 }}
                                className="bg-white/5 border border-white/10 p-10 rounded-[3rem] hover:bg-white/10 transition-all"
                            >
                                <v.icon className="text-shifa-green w-12 h-12 mb-8" />
                                <h4 className="text-2xl font-black mb-4 tracking-tight">{v.title}</h4>
                                <p className="text-slate-400 font-medium leading-relaxed">{v.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default About;