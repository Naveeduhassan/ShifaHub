import React from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const AccessDenied = ({ message }) => {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center">
            <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mb-6 border border-red-100 shadow-xl shadow-red-500/10"
            >
                <ShieldAlert className="w-12 h-12 text-red-500" />
            </motion.div>

            <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-4">
                {isRtl ? 'رسائی ممنوع ہے' : 'Access Denied'}
            </h2>

            <p className="text-slate-500 font-medium max-w-md mx-auto mb-10 leading-relaxed">
                {message || (isRtl
                    ? 'آپ کے پاس اس صفحے کو دیکھنے کی اجازت نہیں ہے۔ براہ کرم اپنے اسٹور کے مالک سے رابطہ کریں۔'
                    : "You don't have required permission to enter settings. Please contact the store owner to grant you access.")}
            </p>

            <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center gap-2 bg-slate-900 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-sm hover:translate-x-[-4px] transition-all shadow-xl shadow-slate-900/10"
            >
                <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                {isRtl ? 'ڈیش بورڈ پر واپس جائیں' : 'Back to Dashboard'}
            </button>
        </div>
    );
};

export default AccessDenied;
