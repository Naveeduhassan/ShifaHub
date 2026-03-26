import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
    Zap,
    Star,
    Bug,
    Rocket,
    CheckCircle2,
    Clock,
    Sparkles
} from 'lucide-react';

const Changelog = () => {
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    const updates = [
        {
            version: 'v4.2.0',
            date: 'February 25, 2026',
            title: { en: 'Legal & Help Suite', ur: 'قانونی اور مدد کا سیٹ' },
            type: 'MAJOR',
            items: [
                { type: 'feature', en: 'New searchable Help Center with interactive guides.', ur: 'انٹرایکٹو گائیڈز کے ساتھ نیا سرچ ایبل ہیلپ سینٹر۔' },
                { type: 'feature', en: 'In-app policy reader for quick legal reviews.', ur: 'فوری قانونی جائزوں کے لیے ان ایپ پالیسی ریڈر۔' },
                { type: 'feature', en: 'Store owner feature request tracker.', ur: 'سٹور مالکان کے لیے فیچر درخواست ٹریکر۔' }
            ]
        },
        {
            version: 'v4.1.5',
            date: 'February 15, 2026',
            title: { en: 'Inventory Intelligence', ur: 'انونٹری انٹیلیجنس' },
            type: 'UPDATE',
            items: [
                { type: 'improve', en: 'Enhanced stock-out reporting with predictive alerts.', ur: 'پیش گوئی کے انتباہات کے ساتھ بہتر اسٹاک آؤٹ رپورٹنگ۔' },
                { type: 'fix', en: 'Resolved rounding issues in supplier ledger.', ur: 'سپلائر لیجر میں راؤنڈنگ کے مسائل حل کر دیے گئے۔' }
            ]
        }
    ];

    return (
        <div className={`space-y-10 pb-20 ${isRtl ? 'font-urdu' : ''}`}>
            <div className="text-center space-y-4">
                <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-600 px-4 py-2 rounded-full font-black text-xs uppercase tracking-widest">
                    <Sparkles className="w-4 h-4" />
                    Product Updates
                </div>
                <h1 className="text-5xl font-black text-slate-900 tracking-tight">What's New</h1>
                <p className="text-slate-500 font-medium max-w-2xl mx-auto">
                    Stay up to date with the latest features, improvements, and bug fixes on ShifaHub.
                </p>
            </div>

            <div className="max-w-4xl mx-auto space-y-12">
                {updates.map((update, idx) => (
                    <div key={idx} className="relative pl-12 border-l-2 border-slate-100 pb-12 last:pb-0">
                        {/* Timeline Dot */}
                        <div className="absolute left-[-9px] top-0 w-4 h-4 rounded-full bg-white border-2 border-shifa-blue shadow-sm shadow-shifa-blue/20" />

                        <div className="space-y-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-3 mb-1">
                                        <h2 className="text-2xl font-black text-slate-900">{update.title[isRtl ? 'ur' : 'en']}</h2>
                                        <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${update.type === 'MAJOR' ? 'bg-shifa-blue text-white' : 'bg-slate-100 text-slate-500'}`}>
                                            {update.version}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-slate-400 font-bold text-sm">
                                        <Clock className="w-4 h-4" />
                                        {update.date}
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-8 rounded-[3.5rem] border border-slate-50 shadow-sm space-y-6 hover:shadow-md transition-all">
                                {update.items.map((item, iIdx) => (
                                    <div key={iIdx} className="flex gap-4">
                                        <div className={`mt-1 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${item.type === 'feature' ? 'bg-emerald-50 text-emerald-500' :
                                                item.type === 'improve' ? 'bg-blue-50 text-blue-500' :
                                                    'bg-rose-50 text-rose-500'
                                            }`}>
                                            {item.type === 'feature' ? <Rocket className="w-4 h-4" /> :
                                                item.type === 'improve' ? <Star className="w-4 h-4" /> :
                                                    <Bug className="w-4 h-4" />}
                                        </div>
                                        <p className="text-slate-600 font-medium leading-relaxed pt-1">
                                            {item[isRtl ? 'ur' : 'en']}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Support CTA */}
            <div className="max-w-4xl mx-auto bg-slate-900 rounded-[3.5rem] p-12 text-center text-white relative overflow-hidden shadow-2xl shadow-slate-900/20">
                <div className="absolute top-0 right-0 w-64 h-64 bg-shifa-blue/20 rounded-full blur-[100px] -mr-32 -mt-32" />
                <div className="relative z-10 space-y-6">
                    <Zap className="w-12 h-12 text-amber-400 mx-auto" />
                    <h3 className="text-3xl font-black">Help us shape ShifaHub</h3>
                    <p className="text-slate-400 font-medium max-w-xl mx-auto">
                        Need a specific feature or have feedback? We're listening. Submit your requests through the Feature Portal.
                    </p>
                    <button className="bg-white text-slate-900 px-10 py-5 rounded-2xl font-black hover:scale-105 transition-all shadow-xl shadow-white/5">
                        Submit Feature Request
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Changelog;
