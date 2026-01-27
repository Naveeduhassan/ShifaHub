import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Mail, MapPin, Phone, Loader2, ArrowRight } from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const StartTrial = () => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ur';
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStart = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/subscription/start-trial', { name, address, phone });
      // backend may return updated token with storeId
      if (res.data?.token) {
        localStorage.setItem('token', res.data.token);
      }
      toast.success(isRtl ? 'ٹرائل شروع ہو گیا ہے' : 'Trial started successfully!');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.msg || 'Unable to start trial';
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
            <div className="w-20 h-20 bg-linear-to-br from-shifa-blue to-shifa-green rounded-3xl flex items-center justify-center mb-4 shadow-xl shadow-shifa-blue/20">
              <img src="/src/assets/logo.jpeg" alt="Logo" className="w-14 h-14 rounded-2xl" />
            </div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight">
              {isRtl ? '1 مہینہ مفت ٹرائل شروع کریں' : 'Start your 1-Month free trial'}
            </h1>
            <p className="text-slate-500 mt-2 font-medium text-center">
              {isRtl ? 'جاری رکھنے کے لیے اپنے اسٹور کی تفصیلات فراہم کریں' : 'Provide your store details to continue'}
            </p>
          </div>

          {error && <div className="bg-red-50 border border-red-100 text-red-600 p-3 rounded-2xl mb-4 text-sm font-semibold">{error}</div>}

          <form onSubmit={handleStart} className="space-y-6">
            <div className="space-y-2">
              <label className="text-slate-700 text-sm font-bold">{isRtl ? 'اسٹور کا نام' : 'Store Name'}</label>
              <div className="relative group">
                <Mail className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400`} />
                <input value={name} onChange={(e) => setName(e.target.value)} required className={`${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-4 w-full bg-slate-50 border border-slate-100 rounded-2xl text-slate-800`} placeholder={isRtl ? 'میری فارمیسی' : 'My Pharmacy'} />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-slate-700 text-sm font-bold">{isRtl ? 'پتہ' : 'Address'}</label>
              <div className="relative group">
                <MapPin className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400`} />
                <input value={address} onChange={(e) => setAddress(e.target.value)} required className={`${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-4 w-full bg-slate-50 border border-slate-100 rounded-2xl text-slate-800`} placeholder={isRtl ? 'لاہور، پاکستان' : '123 Main St, City'} />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-slate-700 text-sm font-bold">{isRtl ? 'فون' : 'Phone'}</label>
              <div className="relative group">
                <Phone className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400`} />
                <input value={phone} onChange={(e) => setPhone(e.target.value)} required className={`${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-4 w-full bg-slate-50 border border-slate-100 rounded-2xl text-slate-800`} placeholder="03xx-xxxxxxx" />
              </div>
            </div>

            <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} type="submit" disabled={loading} className="w-full bg-slate-900 group text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-xl disabled:opacity-70">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <>
                  {isRtl ? 'ٹرائل شروع کریں' : 'Start Free Trial'}
                  <ArrowRight className={`${isRtl ? 'rotate-180' : ''} w-5 h-5`} />
                </>
              )}
            </motion.button>
          </form>
        </div>

        <p className="text-center mt-6 text-slate-400 text-sm font-medium">&copy; {new Date().getFullYear()} ShifaHub.</p>
      </motion.div>
    </div>
  );
};

export default StartTrial;
