import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User as UserIcon, Check, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import api from '../../utils/axios';

const Register = () => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ur';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState(1); // 1 = register, 2 = verify
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/register', { name, email, password });
      toast.success(isRtl ? 'تصدیقی کوڈ آپ کے ای میل پر بھیج دیا گیا ہے۔' : 'Verification code sent to your email.');
      setStep(2);
    } catch (err) {
      const msg = err.response?.data?.msg || 'Registration failed';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/verify-otp', { email, otp });
      // Store token after successful verification
      localStorage.setItem('token', res.data.token);
      toast.success(isRtl ? 'اکاؤنٹ کامیابی کے ساتھ بن گیا!' : 'Account created successfully!');
      // After verification redirect to subscription page where user can choose trial or a paid plan
      navigate('/dashboard/subscription');
    } catch (err) {
      const msg = err.response?.data?.msg || 'OTP verification failed';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen flex items-center justify-center bg-[#f8fafc] overflow-hidden relative ${isRtl ? 'font-urdu' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-shifa-blue/5 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-shifa-green/5 rounded-full blur-[120px]" />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="w-full max-w-md px-4 z-10">
        <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl shadow-slate-200/60 border border-slate-100">
          <div className="flex flex-col items-center mb-8">
            <motion.div whileHover={{ scale: 1.05, rotate: 5 }} className="w-20 h-20 bg-linear-to-br from-shifa-blue to-shifa-green rounded-3xl flex items-center justify-center mb-4 shadow-xl shadow-shifa-blue/20">
              <img src="/src/assets/logo.jpeg" alt="Logo" className="w-14 h-14 rounded-2xl" />
            </motion.div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight">
              {t ? t('shifa') : 'Shifa'}<span className="text-shifa-green text-2xl font-bold ml-1">{t ? t('hub') : 'Hub'}</span>
            </h1>
            <p className="text-slate-500 mt-2 font-medium text-center">
              {step === 1
                ? (isRtl ? 'اکاؤنٹ بنائیں — 1 مہینہ مفت ٹرائل۔' : 'Create an account — 1-Month free trial.')
                : `Enter the verification code sent to ${email}`}
            </p>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, height: 0, scale: 0.95 }} animate={{ opacity: 1, height: 'auto', scale: 1 }} exit={{ opacity: 0, height: 0, scale: 0.95 }} className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-2xl mb-4 flex items-center gap-3 text-sm font-semibold">
                <AlertCircle className="w-5 h-5 shrink-0" />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {step === 1 ? (
            <form onSubmit={handleRegister} className="space-y-6">
              <div className="space-y-2">
                <label className={`text-slate-700 text-sm font-bold ${isRtl ? 'mr-1' : 'ml-1'}`}>Name</label>
                <div className="relative group">
                  <UserIcon className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                  <input value={name} onChange={(e) => setName(e.target.value)} required className={`w-full ${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue/30 focus:bg-white transition-all font-medium`} placeholder="Your name" />
                </div>
              </div>

              <div className="space-y-2">
                <label className={`text-slate-700 text-sm font-bold ${isRtl ? 'mr-1' : 'ml-1'}`}>Email</label>
                <div className="relative group">
                  <Mail className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={`w-full ${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue/30 focus:bg-white transition-all font-medium`} placeholder="you@email.com" autoComplete="username" />
                </div>
              </div>

              <div className="space-y-4">
                <div className="relative group">
                  <Lock className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className={`w-full ${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue/30 focus:bg-white transition-all font-medium`} placeholder="••••••••" autoComplete="new-password" />
                </div>

                <div className="flex items-start gap-3 px-1">
                  <input
                    type="checkbox"
                    id="terms"
                    required
                    className="mt-1 w-4 h-4 rounded border-slate-300 text-shifa-blue focus:ring-shifa-blue"
                  />
                  <label htmlFor="terms" className="text-xs text-slate-500 font-medium leading-relaxed">
                    {isRtl ? (
                      <>میں شفا ہب کے <a href="/terms" target="_blank" className="text-shifa-blue font-bold hover:underline">شرائط و ضوابط</a> اور <a href="/privacy" target="_blank" className="text-shifa-blue font-bold hover:underline">پرائیویسی پالیسی</a> سے اتفاق کرتا ہوں۔</>
                    ) : (
                      <>I agree to ShifaHub's <a href="/terms" target="_blank" className="text-shifa-blue font-bold hover:underline">Terms of Service</a> and <a href="/privacy" target="_blank" className="text-shifa-blue font-bold hover:underline">Privacy Policy</a>.</>
                    )}
                  </label>
                </div>
              </div>

              <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} type="submit" disabled={loading} className="w-full bg-slate-900 group text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 disabled:opacity-70 disabled:cursor-not-allowed">
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                  <>
                    Register
                    <ArrowRight className={`w-5 h-5 group-hover:translate-x-1 transition-transform ${isRtl ? 'rotate-180' : ''}`} />
                  </>
                )}
              </motion.button>

              <p className="text-center text-sm text-slate-500">Already have an account? <a href="/auth/login" className="text-shifa-blue font-bold">Login</a></p>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-6">
              <div className="space-y-2">
                <label className={`text-slate-700 text-sm font-bold ${isRtl ? 'mr-1' : 'ml-1'}`}>OTP Code</label>
                <div className="relative group">
                  <Mail className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                  <input value={otp} onChange={(e) => setOtp(e.target.value)} required className={`w-full ${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue/30 focus:bg-white transition-all font-medium`} placeholder="123456" />
                </div>
              </div>

              <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} type="submit" disabled={loading} className="w-full bg-slate-900 group text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 disabled:opacity-70 disabled:cursor-not-allowed">
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                  <>
                    Verify
                    <Check className="w-5 h-5" />
                  </>
                )}
              </motion.button>

              <p className="text-center text-sm text-slate-500">Back to <a href="/auth/login" className="text-shifa-blue font-bold">Login</a></p>
            </form>
          )}
        </div>

        <p className="text-center mt-6 text-slate-400 text-sm font-medium">&copy; {new Date().getFullYear()} ShifaHub. Built with Excellence.</p>
      </motion.div>
    </div>
  );
};

export default Register;
