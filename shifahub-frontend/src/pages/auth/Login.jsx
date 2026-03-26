// src/pages/auth/Login.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, AlertCircle, Loader2, ArrowRight, ShieldAlert, Timer, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import api from '../../utils/axios';

// ─── Simple Device Fingerprinting ───
const getDeviceFingerprint = () => {    const data = [
        navigator.userAgent,
        navigator.language,
        screen.width + 'x' + screen.height,
        new Date().getTimezoneOffset(),
        Intl.DateTimeFormat().resolvedOptions().timeZone,
        navigator.hardwareConcurrency,
        navigator.platform
    ].join('|');

    // Hash the string (Simple hash for demo, can use crypto-js for better)
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
        const char = data.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return 'DF-' + Math.abs(hash).toString(16);
};

const Login = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [warning, setWarning] = useState('');
    const navigate = useNavigate();

    // ─── Security State ───
    const [lockUntil, setLockUntil] = useState(null);
    const [remainingSeconds, setRemainingSeconds] = useState(0);
    const [captcha, setCaptcha] = useState(null); // { question, token }
    const [captchaAnswer, setCaptchaAnswer] = useState('');
    const timerRef = useRef(null);

    // ─── CSRF & Captcha Initialization ───
    useEffect(() => {
        // Fetching captcha also initializes the CSRF cookie for the first login attempt
        fetchCaptcha();
    }, []);

    // ─── Lockout Timer ───
    useEffect(() => {
        if (remainingSeconds > 0) {
            timerRef.current = setInterval(() => {
                setRemainingSeconds(prev => {
                    if (prev <= 1) {
                        clearInterval(timerRef.current);
                        setLockUntil(null);
                        setError('');
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(timerRef.current);
    }, [remainingSeconds]);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const fetchCaptcha = async () => {
        try {
            const res = await api.get('/auth/captcha');
            setCaptcha(res.data);
        } catch (err) {
            console.error('Failed to fetch captcha');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (remainingSeconds > 0) return;

        setLoading(true);
        setError('');
        setWarning('');

        try {
            const fingerprint = getDeviceFingerprint();
            const payload = {
                email,
                password,
                deviceFingerprint: fingerprint
            };

            if (captcha) {
                payload.captchaToken = captcha.token;
                payload.captchaAnswer = captchaAnswer;
            }

            const res = await api.post('/auth/login', payload);
            localStorage.setItem('token', res.data.token);
            const decoded = JSON.parse(atob(res.data.token.split('.')[1]));

            toast.success(isRtl ? 'لاگ ان کامیاب!' : 'Login successful!');

            if (res.data.security?.isNewDevice || res.data.security?.isNewIP) {
                toast(isRtl ? 'نئے آلے سے لاگ ان معلوم ہوا، ای میل چیک کریں۔' : 'New login detected, check your email for alerts.', { icon: '🛡️' });
            }

            if (decoded.role === 'superAdmin') {
                navigate('/admin/stores');
            } else {
                navigate('/dashboard');
            }
        } catch (err) {
            const data = err.response?.data;
            const code = data?.error?.code;

            // ─── Handle Lockout (423) ───
            if (err.response?.status === 423 || code === 'ACCOUNT_LOCKED') {
                setLockUntil(data.error.lockUntil);
                setRemainingSeconds(data.error.remainingSeconds || 300);
                setError(isRtl ? `بہت زیادہ کوششیں! اکاؤنٹ ${formatTime(data.error.remainingSeconds || 300)} کے لیے مقفل ہے۔` : `Too many attempts! Locked for ${formatTime(data.error.remainingSeconds || 300)}.`);
                if (data.error.captcha) setCaptcha(data.error.captcha);
            }
            // ─── Handle CAPTCHA Required ───
            else if (code === 'CAPTCHA_REQUIRED' || code === 'CAPTCHA_FAILED') {
                setCaptcha(data.error.captcha);
                setCaptchaAnswer('');
                setError(data.msg || (isRtl ? 'تصدیق ضروری ہے' : 'Security verification required'));
            }
            // ─── Handle Rate Limit (429) ───
            else if (err.response?.status === 429) {
                setError(data.msg || (isRtl ? 'بہت زیادہ درخواستیں، تھوڑی دیر بعد کوشش کریں۔' : 'Too many requests. Please slow down.'));
            }
            // ─── General Error ───
            else {
                const finalMsg = data?.msg || t('invalidLogin');
                setError(finalMsg);
                if (data?.error?.warning) setWarning(data.error.warning);
            }

            toast.error(error || (isRtl ? 'لاگ ان ناکام' : 'Login failed'));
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
                                className={`p-4 rounded-2xl mb-6 flex items-center gap-3 text-sm font-semibold ${remainingSeconds > 0 ? 'bg-amber-50 border-amber-100 text-amber-700' : 'bg-red-50 border-red-100 text-red-600'}`}
                            >
                                {remainingSeconds > 0 ? <Timer className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                                {error}
                            </motion.div>
                        )}
                        {warning && !error && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="bg-amber-50 border border-amber-100 text-amber-700 p-4 rounded-2xl mb-6 flex items-center gap-3 text-sm font-semibold"
                            >
                                <ShieldAlert className="w-5 h-5 shrink-0" />
                                {warning}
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
                                    disabled={remainingSeconds > 0}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className={`w-full ${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue/30 focus:bg-white transition-all font-medium disabled:opacity-50`}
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
                                    disabled={remainingSeconds > 0}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className={`w-full ${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue/30 focus:bg-white transition-all font-medium disabled:opacity-50`}
                                    placeholder="••••••••"
                                    autoComplete="current-password"
                                    required
                                />
                            </div>
                        </div>

                        {/* ─── Math CAPTCHA UI ─── */}
                        <AnimatePresence>
                            {captcha && remainingSeconds === 0 && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="space-y-3 pt-2"
                                >
                                    <div className="flex items-center justify-between">
                                        <label className={`text-slate-700 text-sm font-bold ${isRtl ? 'mr-1' : 'ml-1'}`}>
                                            {isRtl ? 'تصدیق کریں' : 'Verify you are human'}
                                        </label>
                                        <button
                                            type="button"
                                            onClick={fetchCaptcha}
                                            className="text-shifa-blue hover:text-shifa-green transition-colors"
                                        >
                                            <RefreshCw className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <div className="flex gap-4 items-center">
                                        <div className="flex-1 bg-slate-100 border border-slate-200 py-3 rounded-2xl text-center font-bold text-slate-700 text-lg tracking-wider select-none">
                                            {captcha.question}
                                        </div>
                                        <input
                                            type="number"
                                            value={captchaAnswer}
                                            onChange={(e) => setCaptchaAnswer(e.target.value)}
                                            className="w-24 py-3 bg-white border-2 border-slate-200 rounded-2xl text-center font-bold text-slate-800 focus:border-shifa-blue outline-none transition-all"
                                            placeholder="?"
                                            required
                                        />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="flex items-center justify-between text-sm py-2">
                            <label className="flex items-center gap-2 cursor-pointer text-slate-600 font-medium select-none">
                                <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-shifa-blue focus:ring-shifa-blue/30" />
                                {t('rememberMe')}
                            </label>
                            <a href="/auth/forgot" className="text-shifa-blue font-bold hover:underline">{t('forgotPassword')}</a>
                        </div>

                        <motion.button
                            whileHover={{ scale: remainingSeconds > 0 ? 1 : 1.01 }}
                            whileTap={{ scale: remainingSeconds > 0 ? 1 : 0.98 }}
                            type="submit"
                            disabled={loading || remainingSeconds > 0}
                            className={`w-full group py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl disabled:cursor-not-allowed ${remainingSeconds > 0
                                ? 'bg-slate-200 text-slate-500 shadow-none'
                                : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
                                }`}
                        >
                            {loading ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : remainingSeconds > 0 ? (
                                <>
                                    <Timer className="w-5 h-5" />
                                    {isRtl ? `انتظار کریں: ${formatTime(remainingSeconds)}` : `Wait: ${formatTime(remainingSeconds)}`}
                                </>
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
