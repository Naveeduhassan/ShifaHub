// src/pages/Contact.jsx
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Mail, Phone, MapPin, Send, MessageCircle, CheckCircle2, Zap } from 'lucide-react';

import api from '../utils/axios';
import toast from 'react-hot-toast';

const Contact = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        subject: 'General Inquiry',
        message: ''
    });
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);

    const validate = () => {
        const newErrors = {};
        if (!formData.name.trim()) newErrors.name = 'Name is required';
        if (!formData.email.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = 'Email is invalid';
        }
        if (!formData.message.trim()) newErrors.message = 'Message is required';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (validate()) {
            setIsSubmitting(true);
            try {
                await api.post('/super-admin/contact', formData);
                setSubmitSuccess(true);
                setFormData({ name: '', email: '', phone: '', subject: 'General Inquiry', message: '' });
                setTimeout(() => setSubmitSuccess(false), 5000);
            } catch (err) {
                toast.error(err.response?.data?.msg || 'Failed to send message. Please try again.');
            } finally {
                setIsSubmitting(false);
            }
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        // Clear error when user types
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const contactMethods = [
        { label: 'Phone', value: '+92 304 0247439', icon: Phone, color: 'text-shifa-blue', bg: 'bg-shifa-blue/5' },
        { label: 'Email', value: 'naveedulhassan048@gmail.com', icon: Mail, color: 'text-shifa-green', bg: 'bg-shifa-green/5' },
        { label: 'Office', value: 'Peshawar, KP, Pakistan', icon: MapPin, color: 'text-amber-500', bg: 'bg-amber-50' },
    ];

    return (
        <div className="bg-slate-50 min-h-screen">
            {/* Header / Hero */}
            <section className="py-24 bg-[#020617] relative overflow-hidden text-center pb-40">
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-shifa-blue/10 rounded-full blur-[150px] animate-pulse" />
                <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-shifa-green/5 rounded-full blur-[150px]" />

                <div className="container mx-auto px-6 relative z-10">
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 backdrop-blur-md rounded-full text-shifa-blue text-xs font-black uppercase tracking-widest mb-8 border border-white/10"
                    >
                        <span className="w-2 h-2 rounded-full bg-shifa-green animate-pulse" />
                        Live Support Active
                    </motion.div>

                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-5xl md:text-7xl font-black text-white tracking-tight mb-6"
                    >
                        Get in <span className="text-shifa-gradient">Touch</span>
                    </motion.h1>
                    <p className="text-xl text-slate-400 font-medium max-w-2xl mx-auto leading-relaxed">
                        Our team of engineers and pharmacists is ready to help you digitize your store.
                    </p>
                </div>
            </section>

            <section className="relative -mt-32 pb-32">
                <div className="container mx-auto px-6">
                    <div className="max-w-6xl mx-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            {/* Contact Form - Command Center Style */}
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="lg:col-span-2 bg-white rounded-[2.5rem] shadow-2xl shadow-slate-900/5 p-10 md:p-12 relative overflow-hidden"
                            >
                                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-shifa-blue via-shifa-green to-shifa-blue" />

                                <div className="flex items-center justify-between mb-10">
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                                        <MessageCircle className="text-shifa-blue w-8 h-8" />
                                        Send Message
                                    </h2>
                                    <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                        Avg Response: 5 Mins
                                    </div>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Your Name</label>
                                            <input
                                                type="text"
                                                name="name"
                                                value={formData.name}
                                                onChange={handleChange}
                                                className={`w-full bg-slate-50 border ${errors.name ? 'border-red-500' : 'border-slate-100'
                                                    } rounded-xl px-5 py-4 focus:bg-white focus:border-shifa-blue focus:ring-4 focus:ring-shifa-blue/5 transition-all font-bold text-slate-900 outline-none`}
                                                placeholder="John Doe"
                                            />
                                            {errors.name && <p className="text-red-500 text-xs mt-1 font-bold">{errors.name}</p>}
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                                            <input
                                                type="email"
                                                name="email"
                                                value={formData.email}
                                                onChange={handleChange}
                                                className={`w-full bg-slate-50 border ${errors.email ? 'border-red-500' : 'border-slate-100'
                                                    } rounded-xl px-5 py-4 focus:bg-white focus:border-shifa-blue focus:ring-4 focus:ring-shifa-blue/5 transition-all font-bold text-slate-900 outline-none`}
                                                placeholder="john@example.com"
                                            />
                                            {errors.email && <p className="text-red-500 text-xs mt-1 font-bold">{errors.email}</p>}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Phone Number (Optional)</label>
                                        <input
                                            type="text"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleChange}
                                            className="w-full bg-slate-50 border border-slate-100 rounded-xl px-5 py-4 focus:bg-white focus:border-shifa-blue focus:ring-4 focus:ring-shifa-blue/5 transition-all font-bold text-slate-900 outline-none"
                                            placeholder="03XX-XXXXXXX"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Subject</label>
                                        <div className="relative">
                                            <select
                                                name="subject"
                                                value={formData.subject}
                                                onChange={handleChange}
                                                className="w-full bg-slate-50 border border-slate-100 rounded-xl px-5 py-4 focus:bg-white focus:border-shifa-blue focus:ring-4 focus:ring-shifa-blue/5 transition-all font-bold text-slate-900 outline-none appearance-none cursor-pointer"
                                            >
                                                <option>General Inquiry</option>
                                                <option>Technical Support</option>
                                                <option>Sales & Pricing</option>
                                                <option>Partnership</option>
                                            </select>
                                            <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Message</label>
                                        <textarea
                                            name="message"
                                            rows="5"
                                            value={formData.message}
                                            onChange={handleChange}
                                            className={`w-full bg-slate-50 border ${errors.message ? 'border-red-500' : 'border-slate-100'
                                                } rounded-xl px-5 py-4 focus:bg-white focus:border-shifa-blue focus:ring-4 focus:ring-shifa-blue/5 transition-all font-bold text-slate-900 outline-none resize-none`}
                                            placeholder="Tell us how we can help..."
                                        />
                                        {errors.message && <p className="text-red-500 text-xs mt-1 font-bold">{errors.message}</p>}
                                    </div>

                                    {submitSuccess && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 rounded-xl font-bold flex items-center gap-3"
                                        >
                                            <CheckCircle2 className="w-5 h-5" />
                                            Message sent! Check your inbox soon.
                                        </motion.div>
                                    )}

                                    <motion.button
                                        whileHover={{ scale: 1.01 }}
                                        whileTap={{ scale: 0.99 }}
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full bg-slate-900 text-white py-5 rounded-xl font-black text-base uppercase tracking-widest shadow-xl shadow-slate-900/20 hover:shadow-2xl hover:bg-slate-800 transition-all flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed"
                                    >
                                        {isSubmitting ? 'Transmitting...' : 'Send Transmission'}
                                        <Send className="w-4 h-4" />
                                    </motion.button>
                                </form>
                            </motion.div>

                            {/* Info Sidebar */}
                            <div className="space-y-6">
                                <motion.div
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.2 }}
                                    className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50"
                                >
                                    <h3 className="text-lg font-black text-slate-900 mb-6 tracking-tight">Direct Channels</h3>
                                    <div className="space-y-6">
                                        {contactMethods.map((m, i) => (
                                            <div key={i} className="flex items-center gap-4 group cursor-pointer hover:bg-slate-50 p-2 rounded-xl transition-colors -mx-2">
                                                <div className={`w-12 h-12 ${m.bg} rounded-xl flex-shrink-0 flex items-center justify-center group-hover:scale-110 transition-transform`}>
                                                    <m.icon className={`w-5 h-5 ${m.color}`} />
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">{m.label}</p>
                                                    <p className="text-sm font-bold text-slate-900 breakdown-all">{m.value}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>

                                <motion.div
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.3 }}
                                    onClick={() => navigate('/#pricing')}
                                    className="bg-shifa-gradient p-8 rounded-[2.5rem] text-white relative overflow-hidden group cursor-pointer shadow-xl shadow-shifa-blue/20"
                                >
                                    <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />

                                    <div className="relative z-10">
                                        <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center mb-6">
                                            <Zap className="w-6 h-6 text-white" />
                                        </div>
                                        <h3 className="text-xl font-black mb-3 tracking-tight">Priority Support</h3>
                                        <p className="text-white/80 font-medium text-sm leading-relaxed mb-6">
                                            Premium plans include a dedicated account manager and <span className="text-white font-bold">24/7 priority hotline</span>.
                                        </p>
                                        <div className="inline-flex items-center gap-2 font-black text-[10px] uppercase tracking-widest bg-white/20 px-4 py-2 rounded-lg hover:bg-white/30 transition-colors">
                                            Explore Plans
                                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                            </svg>
                                        </div>
                                    </div>
                                </motion.div>

                                {/* Location Map Placeholder */}
                                <motion.div
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.4 }}
                                    className="h-48 rounded-[2.5rem] bg-slate-900 relative overflow-hidden flex items-center justify-center group"
                                >
                                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20" />
                                    <div className="text-center relative z-10">
                                        <MapPin className="w-8 h-8 text-shifa-blue mx-auto mb-2 group-hover:-translate-y-2 transition-transform" />
                                        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Headquarters</p>
                                        <p className="text-white font-black">Peshawar, Pakistan</p>
                                    </div>
                                </motion.div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Contact;