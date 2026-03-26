import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
    HelpCircle,
    Store,
    Shield,
    CreditCard,
    DollarSign,
    Users,
    Settings,
    BarChart3,
    Database,
    FileText,
    Bell,
    Lock,
    Search,
    BookOpen,
    ChevronDown,
    Activity,
    LifeBuoy,
    ExternalLink,
    Mail
} from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const HelpCenter = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const [activeTab, setActiveTab] = useState('owner');
    const [searchQuery, setSearchQuery] = useState('');
    const [openFaq, setOpenFaq] = useState(null);

    const { data: articles, isLoading: articlesLoading } = useQuery({
        queryKey: ['help-articles', activeTab],
        queryFn: async () => {
            const res = await api.get('/help/articles', { params: { audience: activeTab } });
            return res.data;
        }
    });

    const { data: faqs, isLoading: faqsLoading } = useQuery({
        queryKey: ['faqs'],
        queryFn: async () => {
            const res = await api.get('/help/faqs');
            return res.data;
        }
    });

    const filteredFaqs = faqs?.filter(f =>
        f.question[isRtl ? 'ur' : 'en'].toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.answer[isRtl ? 'ur' : 'en'].toLowerCase().includes(searchQuery.toLowerCase())
    );

    const authContent = localStorage.getItem('token') ? JSON.parse(atob(localStorage.getItem('token').split('.')[1])) : null;
    const isSuperAdmin = authContent?.role === 'superAdmin';

    const GuideSection = ({ icon: Icon, title, content, difficultWord, urduExample, isHighlight }) => (
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-md transition-all group relative overflow-hidden flex flex-col h-full">
            {isHighlight && (
                <div className="absolute top-0 right-0 p-1">
                    <span className="bg-shifa-blue text-white text-[8px] font-black px-2 py-0.5 rounded-bl-xl uppercase tracking-widest">New</span>
                </div>
            )}
            <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-slate-50 group-hover:bg-blue-50 rounded-2xl flex items-center justify-center transition-colors">
                    <Icon className="w-6 h-6 text-slate-400 group-hover:text-shifa-blue transition-colors" />
                </div>
                <h4 className="text-xl font-black text-slate-800 tracking-tight">{title}</h4>
            </div>

            <p className="text-sm text-slate-600 font-medium leading-relaxed mb-4 whitespace-pre-line flex-grow">
                {content}
            </p>

            {difficultWord && (
                <div className="mt-4 pt-4 border-t border-slate-50 flex items-center gap-2 mb-3">
                    <span className="text-[9px] font-black text-shifa-blue bg-blue-50 px-2 py-0.5 rounded-full uppercase tracking-widest">Meaning</span>
                    <p className="text-[11px] font-bold text-slate-500 italic">{difficultWord}</p>
                </div>
            )}

            {urduExample && isRtl && (
                <div className="bg-slate-50 p-3 rounded-xl mt-auto">
                    <p className="text-[11px] font-bold text-slate-400 italic">" {urduExample} "</p>
                </div>
            )}
        </div>
    );

    return (
        <div className={`space-y-10 pb-20 ${isRtl ? 'font-urdu' : ''}`}>
            {/* Search Header */}
            <div className="relative h-[300px] bg-slate-900 rounded-[3rem] flex flex-col items-center justify-center p-8 overflow-hidden shadow-2xl shadow-slate-900/20">
                <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
                    <div className="absolute -top-24 -left-24 w-96 h-96 bg-shifa-blue rounded-full blur-[120px]" />
                    <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-indigo-500 rounded-full blur-[120px]" />
                </div>

                <div className="relative z-10 text-center space-y-6 w-full max-w-2xl">
                    <motion.h1
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="text-4xl md:text-5xl font-black text-white tracking-tight"
                    >
                        {isRtl ? 'ہم آپ کی کیا مدد کر سکتے ہیں؟' : 'How can we help today?'}
                    </motion.h1>

                    <div className="relative group">
                        <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400 group-focus-within:text-shifa-blue transition-colors" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={isRtl ? 'سوالات تلاش کریں...' : 'Search for questions, guides, or features...'}
                            className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-[2.5rem] py-6 pl-16 pr-8 text-white text-lg font-bold placeholder:text-slate-500 focus:bg-white focus:text-slate-900 transition-all outline-none shadow-2xl"
                        />
                    </div>
                </div>
            </div>

            {/* Quick Stats / Navigation */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                    { label: 'Feature Portal', icon: Activity, color: 'text-shifa-green', bg: 'bg-green-50' },
                    { label: 'Video Guides', icon: LifeBuoy, color: 'text-amber-500', bg: 'bg-amber-50' },
                    { label: 'Live Support', icon: Bell, color: 'text-rose-500', bg: 'bg-rose-50' },
                    { label: 'Documentation', icon: FileText, color: 'text-shifa-blue', bg: 'bg-blue-50' },
                ].map((item, idx) => (
                    <button key={idx} className="bg-white p-4 rounded-3xl border border-slate-100 flex items-center gap-4 hover:shadow-md transition-all">
                        <div className={`w-10 h-10 ${item.bg} ${item.color} rounded-xl flex items-center justify-center shrink-0`}>
                            <item.icon className="w-5 h-5" />
                        </div>
                        <span className="font-black text-slate-800 text-sm whitespace-nowrap">{item.label}</span>
                    </button>
                ))}
            </div>

            {/* Content Tabs */}
            <div className="space-y-12">
                <div className="flex border-b border-slate-100">
                    <button
                        onClick={() => setActiveTab('owner')}
                        className={`px-8 py-6 text-lg font-black relative transition-all ${activeTab === 'owner' ? 'text-shifa-blue' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                        {isRtl ? 'سٹور مالکان' : 'For Store Owners'}
                        {activeTab === 'owner' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-1 bg-shifa-blue rounded-t-full" />}
                    </button>
                    {(isSuperAdmin || activeTab === 'staff') && (
                        <button
                            onClick={() => setActiveTab('staff')}
                            className={`px-8 py-6 text-lg font-black relative transition-all ${activeTab === 'staff' ? 'text-shifa-blue' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                            {isRtl ? 'سٹاف گائیڈ' : 'For Pharmacy Staff'}
                            {activeTab === 'staff' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-1 bg-shifa-blue rounded-t-full" />}
                        </button>
                    )}
                </div>

                {/* Articles Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {articlesLoading ? (
                        [1, 2, 3].map(i => <div key={i} className="h-64 bg-slate-50 rounded-[2.5rem] animate-pulse" />)
                    ) : articles?.length > 0 ? (
                        articles.map((article) => (
                            <GuideSection
                                key={article._id}
                                icon={HelpCircle}
                                title={article.title[isRtl ? 'ur' : 'en']}
                                content={article.content[isRtl ? 'ur' : 'en']}
                                difficultWord={article.difficultWord}
                                urduExample={article.urduExample}
                                isHighlight={article.isHighlight}
                            />
                        ))
                    ) : (
                        <div className="lg:col-span-3 py-12 text-center text-slate-400 font-bold italic">
                            No guides found for this section.
                        </div>
                    )}
                </div>

                {/* FAQ Section */}
                <div className="pt-12">
                    <div className="bg-slate-50 rounded-[3rem] p-12">
                        <div className="text-center space-y-4 mb-12">
                            <h2 className="text-3xl font-black text-slate-900">{isRtl ? 'عام سوالات' : 'Frequently Asked Questions'}</h2>
                            <p className="text-slate-500 font-medium">Quick answers to common queries about ShifaHub</p>
                        </div>

                        <div className="max-w-3xl mx-auto space-y-4">
                            {faqsLoading ? (
                                <div className="space-y-4">
                                    {[1, 2, 3].map(i => <div key={i} className="h-20 bg-white rounded-3xl animate-pulse" />)}
                                </div>
                            ) : filteredFaqs?.map((faq, idx) => (
                                <div key={idx} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                                    <button
                                        onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                                        className="w-full px-8 py-6 flex items-center justify-between hover:bg-slate-50 transition-colors text-left"
                                    >
                                        <span className="font-black text-slate-800">{faq.question[isRtl ? 'ur' : 'en']}</span>
                                        <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                                    </button>
                                    <AnimatePresence>
                                        {openFaq === idx && (
                                            <motion.div
                                                initial={{ height: 0 }}
                                                animate={{ height: 'auto' }}
                                                exit={{ height: 0 }}
                                                className="overflow-hidden"
                                            >
                                                <div className="px-8 pb-8 text-slate-600 font-medium leading-relaxed border-t border-slate-50 pt-4">
                                                    {faq.answer[isRtl ? 'ur' : 'en']}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Support CTA */}
            <div className={`mt-20 max-w-4xl mx-auto bg-slate-900 rounded-[3.5rem] p-16 text-center text-white relative overflow-hidden shadow-2xl shadow-slate-900/20 ${isRtl ? 'font-urdu' : ''}`}>
                <div className="absolute top-0 right-0 w-96 h-96 bg-shifa-blue/20 rounded-full blur-[120px] -mr-48 -mt-48" />
                <div className="relative z-10 space-y-8">
                    <div className="w-20 h-20 bg-white/10 rounded-[2rem] flex items-center justify-center mx-auto backdrop-blur-md">
                        <Mail className="w-10 h-10 text-shifa-blue" />
                    </div>
                    <div className="space-y-4">
                        <h3 className="text-4xl font-black">{isRtl ? 'مشورہ درکار ہے؟' : 'Still need help?'}</h3>
                        <p className="text-slate-400 font-medium max-w-xl mx-auto">
                            {isRtl ? 'ہماری سپورٹ ٹیم آپ کی مدد کے لیے حاضر ہے۔ براہ کرم اپنا پیغام بھیجیں اور ہم جلد رابطہ کریں گے۔' : "Our expert support team is ready to assist you. Send us a message and we'll get back to you shortly."}
                        </p>
                    </div>

                    <form
                        onSubmit={async (e) => {
                            e.preventDefault();
                            const formData = new FormData(e.target);
                            try {
                                await api.post('/help/support-ticket', {
                                    subject: formData.get('subject'),
                                    message: formData.get('message')
                                });
                                toast.success(isRtl ? 'آپ کی درخواست موصول ہوگئی ہے' : 'Message sent successfully!');
                                e.target.reset();
                            } catch (err) {
                                toast.error('Failed to send message');
                            }
                        }}
                        className="max-w-xl mx-auto space-y-4 text-left"
                    >
                        <div className="grid grid-cols-1 gap-4">
                            <input
                                name="subject"
                                type="text"
                                placeholder={isRtl ? 'موضوع' : 'Subject'}
                                required
                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-slate-500 focus:outline-none focus:border-shifa-blue transition-all"
                            />
                            <textarea
                                name="message"
                                placeholder={isRtl ? 'آپ کا پیغام' : 'Your message...'}
                                required
                                rows={4}
                                className="w-full bg-white/5 border border-white/10 rounded-3xl px-6 py-5 text-white placeholder:text-slate-500 focus:outline-none focus:border-shifa-blue transition-all resize-none"
                            />
                        </div>
                        <button
                            type="submit"
                            className="w-full bg-white text-slate-900 px-10 py-5 rounded-2xl font-black hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-white/5"
                        >
                            {isRtl ? 'پیغام بھیجیں' : 'Send Message'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default HelpCenter;
