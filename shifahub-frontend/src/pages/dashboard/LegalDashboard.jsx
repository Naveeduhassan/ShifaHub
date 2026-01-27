import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
    FileText,
    Shield,
    CreditCard,
    Activity,
    MessageSquarePlus,
    ExternalLink,
    HelpCircle,
    Info
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import FeatureGuard from '../../components/shared/FeatureGuard';

const LegalDashboard = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const navigate = useNavigate();

    const policies = [
        { path: '/terms', label: 'Terms of Service', icon: FileText, color: 'text-shifa-blue', bg: 'bg-blue-50' },
        { path: '/privacy', label: 'Privacy Policy', icon: Shield, color: 'text-shifa-green', bg: 'bg-green-50' },
        { path: '/refund', label: 'Refund Policy', icon: CreditCard, color: 'text-amber-500', bg: 'bg-amber-50' },
        { path: '/sla', label: 'Service Level Agreement', icon: Activity, color: 'text-rose-500', bg: 'bg-rose-50' },
    ];

    return (
        <div className="space-y-8 pb-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Scale className="w-10 h-10 text-shifa-blue" />
                        {isRtl ? 'قانونی اور سپورٹ' : 'Legal & Support'}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1">
                        {isRtl ? 'پالیسیاں، شرائط اور فیچر کی درخواستیں یہاں دیکھیں۔' : 'Review policies, SLA, and submit feature requests.'}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Policy Quick Access */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
                        <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                            <FileText className="w-6 h-6 text-shifa-blue" />
                            {isRtl ? 'کمپنی کی پالیسیاں' : 'Platform Policies'}
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {policies.map((policy) => (
                                <button
                                    key={policy.path}
                                    onClick={() => window.open(policy.path, '_blank')}
                                    className="flex items-center justify-between p-6 rounded-[2rem] bg-slate-50 hover:bg-white hover:border-shifa-blue/20 border border-transparent transition-all group"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`w-12 h-12 ${policy.bg} ${policy.color} rounded-2xl flex items-center justify-center shadow-sm`}>
                                            <policy.icon className="w-6 h-6" />
                                        </div>
                                        <span className="font-black text-slate-700">{policy.label}</span>
                                    </div>
                                    <ExternalLink className="w-4 h-4 text-slate-300 group-hover:text-shifa-blue transition-colors" />
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Feature Request Portal */}
                    <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-shifa-blue/5 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none" />

                        <div className="relative z-10 space-y-8">
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 flex items-center gap-3 mb-2">
                                    <MessageSquarePlus className="w-8 h-8 text-shifa-green" />
                                    {isRtl ? 'فیچر کی درخواست' : 'Feature Request Portal'}
                                </h3>
                                <p className="text-slate-500 font-medium">
                                    {isRtl ? 'کیا آپ کے پاس شفا ہب کو بہتر بنانے کا کوئی آئیڈیا ہے؟' : 'Have an idea to make ShifaHub better for your pharmacy?'}
                                </p>
                            </div>

                            <div className="bg-amber-50 border border-amber-100 p-6 rounded-3xl space-y-3">
                                <div className="flex items-center gap-2 text-amber-700">
                                    <Info className="w-5 h-5 shrink-0" />
                                    <span className="font-black text-sm uppercase tracking-widest">{isRtl ? 'فیچر پالیسی' : 'Feature Request Policy'}</span>
                                </div>
                                <p className="text-xs text-amber-800/80 font-medium leading-relaxed">
                                    {isRtl ? (
                                        <>گلوبل فیچر سب کے لیے (پلان کے مطابق) ہوتے ہیں۔ کسٹم فیچر صرف اس اسٹور کے لیے ہوتے ہیں جس نے اس کی درخواست دی ہو۔ کسٹم فیچرز کے اضافی چارجز ہو سکتے ہیں۔</>
                                    ) : (
                                        <>Global features are added to our roadmap for all users. Custom features specifically for your store may incur additional development charges and are managed via isolated modules.</>
                                    )}
                                </p>
                            </div>

                            <div className="space-y-4">
                                <label className="text-sm font-black text-slate-700 uppercase tracking-widest ml-1 block">Describe the feature</label>
                                <textarea
                                    className="w-full bg-slate-50 border border-slate-100 rounded-[2.5rem] p-8 text-slate-800 focus:bg-white focus:border-shifa-green/30 transition-all outline-none min-h-[150px] font-medium"
                                    placeholder={isRtl ? 'تفصیل سے لکھیں کہ آپ کو کیا چاہیے...' : 'Explain the feature and how it helps your work...'}
                                />
                                <button className="w-full bg-slate-900 text-white py-6 rounded-[2rem] font-black text-lg uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10">
                                    {isRtl ? 'درخواست بھیجیں' : 'Submit for Evaluation'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sidebar Info */}
                <div className="space-y-6">
                    <div className="bg-linear-to-br from-shifa-blue to-shifa-green p-10 rounded-[3rem] text-white shadow-xl shadow-shifa-blue/20">
                        <HelpCircle className="w-12 h-12 text-white/30 mb-6" />
                        <h4 className="text-2xl font-black mb-4 tracking-tight">{isRtl ? 'مدد کی ضرورت ہے؟' : 'Need Priority Support?'}</h4>
                        <p className="text-white/80 font-medium text-sm leading-relaxed mb-8">
                            {isRtl ? 'ہمارے سپورٹ ایجنٹس 24/7 دستیاب ہیں۔' : 'Our support team is active 24/7 for technical issues and account assistance.'}
                        </p>
                        <button
                            onClick={() => navigate('/dashboard/contact')}
                            className="w-full bg-white text-slate-900 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-50 transition-all"
                        >
                            {isRtl ? 'ایجنٹ سے رابطہ کریں' : 'Talk with Support'}
                        </button>
                    </div>

                    <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm">
                        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 px-2">Maintenance & SLA</h4>
                        <div className="space-y-6 text-sm font-medium text-slate-600">
                            <div className="flex justify-between items-center px-2">
                                <span>Uptime Status</span>
                                <span className="text-shifa-green font-black flex items-center gap-1">
                                    <div className="w-2 h-2 bg-shifa-green rounded-full animate-pulse" />
                                    99.9% Online
                                </span>
                            </div>
                            <div className="h-px bg-slate-50" />
                            <div className="px-2 pb-2">
                                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-2">Backups</p>
                                <p className="text-slate-700">Daily Automated Snapshots at 03:00 GMT+5</p>
                            </div>
                            <button
                                onClick={() => window.open('/sla', '_blank')}
                                className="w-full py-4 text-xs font-black uppercase tracking-widest text-shifa-blue hover:underline"
                            >
                                Read Service Agreement
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Simple Scale icon since I forgot to import it if it's not standard in lucide
const Scale = (props) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 16 20 22" /><path d="M15 6s-1.5 5-2 10" /><path d="M9 16 5 22" /><path d="M9 6s1.5 5 2 10" /><path d="M12 2v20" /><path d="M2 6h20" />
    </svg>
);

export default LegalDashboard;
