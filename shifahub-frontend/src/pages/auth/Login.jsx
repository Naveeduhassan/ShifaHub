// src/pages/auth/Login.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Mail, Lock, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import api from '../../utils/axios';

const Login = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const res = await api.post('/auth/login', { email, password });
            localStorage.setItem('token', res.data.token);
            const payload = JSON.parse(atob(res.data.token.split('.')[1]));

            toast.success(isRtl ? 'لاگ ان کامیاب!' : 'Login successful!');

            if (payload.role === 'superAdmin') {
                navigate('/admin/stores');
            } else {
                navigate('/dashboard');
            }
        } catch (err) {
            const rateLimitMsg = err.response?.data?.error?.message;
            const generalMsg = err.response?.data?.msg;
            const finalMsg = rateLimitMsg || generalMsg || t('invalidLogin');
            setError(finalMsg);
            toast.error(finalMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`min-h-screen flex items-center justify-center bg-[#f8fafc] overflow-hidden relative ${isRtl ? 'font-urdu' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
            {/* Animated Background Elements */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-shifa-blue/5 rounded-full blur-[120px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-shifa-green/5 rounded-full blur-[120px]" />

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="w-full max-w-md px-4 z-10"
            >
                <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl shadow-slate-200/60 border border-slate-100">
                    <div className="flex flex-col items-center mb-10">
                        <motion.div
                            whileHover={{ scale: 1.05, rotate: 5 }}
                            className="w-20 h-20 bg-linear-to-br from-shifa-blue to-shifa-green rounded-3xl flex items-center justify-center mb-6 shadow-xl shadow-shifa-blue/20"
                        >
                            <img src="/src/assets/logo.jpeg" alt="Logo" loading="eager" className="w-14 h-14 rounded-2xl" />
                        </motion.div>

                        <h1 className="text-4xl font-black text-slate-800 tracking-tight">
                            {t('shifa')}<span className="text-shifa-green text-3xl font-bold ml-1">{t('hub')}</span>
                        </h1>
                        <p className="text-slate-500 mt-3 font-medium text-center">
                            {t('loginHeading')}
                        </p>
                    </div>

                    <AnimatePresence>
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, height: 0, scale: 0.95 }}
                                animate={{ opacity: 1, height: 'auto', scale: 1 }}
                                exit={{ opacity: 0, height: 0, scale: 0.95 }}
                                className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-2xl mb-6 flex items-center gap-3 text-sm font-semibold"
                            >
                                <AlertCircle className="w-5 h-5 shrink-0" />
                                {error}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label className={`text-slate-700 text-sm font-bold ${isRtl ? 'mr-1' : 'ml-1'}`}>{t('email')}</label>
                            <div className="relative group">
                                <Mail className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className={`w-full ${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue/30 focus:bg-white transition-all font-medium`}
                                    placeholder="your@email.com"
                                    autoComplete="username"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className={`text-slate-700 text-sm font-bold ${isRtl ? 'mr-1' : 'ml-1'}`}>{t('password')}</label>
                            <div className="relative group">
                                <Lock className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className={`w-full ${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue/30 focus:bg-white transition-all font-medium`}
                                    placeholder="••••••••"
                                    autoComplete="current-password"
                                    required
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between text-sm py-2">
                            <label className="flex items-center gap-2 cursor-pointer text-slate-600 font-medium select-none">
                                <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-shifa-blue focus:ring-shifa-blue/30" />
                                {t('rememberMe')}
                            </label>
                            <a href="/auth/forgot" className="text-shifa-blue font-bold hover:underline">{t('forgotPassword')}</a>
                        </div>

                        <motion.button
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.98 }}
                            type="submit"
                            disabled={loading}
                            className="w-full bg-slate-900 group text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {loading ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <>
                                    {t('login')}
                                    <ArrowRight className={`w-5 h-5 group-hover:translate-x-1 transition-transform ${isRtl ? 'rotate-180' : ''}`} />
                                </>
                            )}
                        </motion.button>
                    </form>

                    <div className="mt-6 text-center text-sm font-medium">
                        <p className="text-slate-500">
                            {isRtl ? 'اکاؤنٹ نہیں ہے؟' : "Don't have an account?"} <a href="/auth/register" className="text-shifa-blue font-bold hover:underline">{isRtl ? 'رجسٹر کریں' : 'Register'}</a>
                        </p>
                    </div>

                    <div className="mt-4 text-center text-sm font-medium">
                        <p className="text-slate-500">
                            {isRtl ? 'مدد کی ضرورت ہے؟' : 'Need help?'} <a href="#" className="text-shifa-blue font-bold hover:underline">{isRtl ? 'سپورٹ سے رابطہ کریں' : 'Contact Support'}</a>
                        </p>
                    </div>
                </div>

                <p className="text-center mt-8 text-slate-400 text-sm font-medium">
                    &copy; {new Date().getFullYear()} ShifaHub. Built with Excellence.
                </p>
            </motion.div>
        </div>
    );
};

export default Login;