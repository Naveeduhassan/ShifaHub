// src/pages/Contact.jsx
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Mail, Phone, MapPin, Send, MessageCircle, CheckCircle2 } from 'lucide-react';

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
        <div className="bg-white">
            {/* Header */}
            <section className="py-24 bg-slate-900 relative overflow-hidden text-center">
                <div className="absolute top-0 right-0 w-96 h-96 bg-shifa-blue/10 rounded-full blur-[120px]" />
                <div className="container mx-auto px-6 relative z-10">
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-5xl md:text-7xl font-black text-white tracking-tight mb-6"
                    >
                        Get in <span className="text-shifa-gradient">Touch</span>
                    </motion.h1>
                    <p className="text-xl text-slate-400 font-bold max-w-2xl mx-auto uppercase tracking-widest">
                        We're here to help you digitize your store.
                    </p>
                </div>
            </section>

            <section className="py-32 relative -mt-16">
                <div className="container mx-auto px-6">
                    <div className="max-w-6xl mx-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                            {/* Contact Form */}
                            <div className="lg:col-span-2 bg-white rounded-[3.5rem] border border-slate-100 shadow-2xl shadow-slate-200/50 p-10 md:p-16">
                                <h2 className="text-3xl font-black text-slate-900 mb-10 tracking-tight flex items-center gap-3">
                                    <MessageCircle className="text-shifa-blue w-8 h-8" />
                                    Send a Message
                                </h2>

                                <form onSubmit={handleSubmit} className="space-y-8">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-2">
                                            <label className="text-sm font-black text-slate-400 uppercase tracking-widest ml-1">Your Name</label>
                                            <input
                                                type="text"
                                                name="name"
                                                value={formData.name}
                                                onChange={handleChange}
                                                className={`w-full bg-slate-50 border ${errors.name ? 'border-red-500' : 'border-transparent'
                                                    } rounded-2xl px-6 py-4 focus:bg-white focus:border-shifa-blue/20 transition-all font-bold text-slate-900 outline-none`}
                                                placeholder="John Doe"
                                            />
                                            {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-black text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                                            <input
                                                type="email"
                                                name="email"
                                                value={formData.email}
                                                onChange={handleChange}
                                                className={`w-full bg-slate-50 border ${errors.email ? 'border-red-500' : 'border-transparent'
                                                    } rounded-2xl px-6 py-4 focus:bg-white focus:border-shifa-blue/20 transition-all font-bold text-slate-900 outline-none`}
                                                placeholder="john@example.com"
                                            />
                                            {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-400 uppercase tracking-widest ml-1">Phone Number (Optional)</label>
                                        <input
                                            type="text"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleChange}
                                            className="w-full bg-slate-50 border border-transparent rounded-2xl px-6 py-4 focus:bg-white focus:border-shifa-blue/20 transition-all font-bold text-slate-900 outline-none"
                                            placeholder="03XX-XXXXXXX"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-400 uppercase tracking-widest ml-1">Message Subject</label>
                                        <select
                                            name="subject"
                                            value={formData.subject}
                                            onChange={handleChange}
                                            className="w-full bg-slate-50 border border-transparent rounded-2xl px-6 py-4 focus:bg-white focus:border-shifa-blue/20 transition-all font-bold text-slate-900 outline-none appearance-none cursor-pointer"
                                        >
                                            <option>General Inquiry</option>
                                            <option>Technical Support</option>
                                            <option>Sales & Pricing</option>
                                            <option>more...</option>
                                        </select>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-400 uppercase tracking-widest ml-1">Your Message</label>
                                        <textarea
                                            name="message"
                                            rows="5"
                                            value={formData.message}
                                            onChange={handleChange}
                                            className={`w-full bg-slate-50 border ${errors.message ? 'border-red-500' : 'border-transparent'
                                                } rounded-2xl px-6 py-4 focus:bg-white focus:border-shifa-blue/20 transition-all font-bold text-slate-900 outline-none resize-none`}
                                            placeholder="Tell us how we can help..."
                                        />
                                        {errors.message && <p className="text-red-500 text-sm mt-1">{errors.message}</p>}
                                    </div>

                                    {submitSuccess && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="p-4 bg-shifa-green/10 border border-shifa-green/20 text-shifa-green rounded-2xl font-bold flex items-center gap-3"
                                        >
                                            <CheckCircle2 className="w-5 h-5" />
                                            Message sent successfully! We'll get back to you soon.
                                        </motion.div>
                                    )}

                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full bg-slate-900 text-white py-6 rounded-3xl font-black text-lg uppercase tracking-widest shadow-xl shadow-slate-900/10 flex items-center justify-center gap-3 disabled:opacity-70"
                                    >
                                        {isSubmitting ? 'Sending...' : 'Send Message'}
                                        <Send className="w-6 h-6" />
                                    </motion.button>
                                </form>
                            </div>

                            {/* Info Sidebar */}
                            <div className="space-y-8">
                                <div className="bg-slate-50 p-10 rounded-[3rem] border border-slate-100">
                                    <h3 className="text-xl font-black text-slate-900 mb-8 tracking-tight">Direct Contact</h3>
                                    <div className="space-y-8">
                                        {contactMethods.map((m, i) => (
                                            <div key={i} className="flex gap-4">
                                                <div className={`w-12 h-12 ${m.bg} rounded-2xl flex-shrink-0 flex items-center justify-center`}>
                                                    <m.icon className={`w-6 h-6 ${m.color}`} />
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{m.label}</p>
                                                    <p className="text-lg font-black text-slate-900">{m.value}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div
                                    onClick={() => navigate('/#pricing')}
                                    className="bg-shifa-gradient p-10 rounded-[3rem] text-white overflow-hidden relative group cursor-pointer"
                                >
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
                                    <svg className="w-10 h-10 mb-6 text-white/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <h3 className="text-2xl font-black mb-4 tracking-tight">Need 24/7 Priority Support?</h3>
                                    <p className="text-white/80 font-bold text-sm leading-relaxed mb-6">Explore our Premium subscription for dedicated account managers.</p>
                                    <div className="inline-flex items-center gap-2 font-black text-xs uppercase tracking-widest">
                                        View Pricing
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                        </svg>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Contact;