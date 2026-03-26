import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
    FileText,
    Shield,
    CreditCard,
    Activity,
    MessageSquarePlus,
    ExternalLink,
    HelpCircle,
    Info,
    Clock,
    Scale
} from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import FeatureGuard from '../../components/shared/FeatureGuard';

const LegalDashboard = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const navigate = useNavigate();

    // Feature Request States
    const [requestTitle, setRequestTitle] = useState('');
    const [requestDesc, setRequestDesc] = useState('');
    const [requestPriority, setRequestPriority] = useState('medium');

    // Policy Reader States
    const [selectedPolicy, setSelectedPolicy] = useState(null);
    const [showPolicyModal, setShowPolicyModal] = useState(false);

    const { data: myRequests, refetch: refetchRequests } = useQuery({
        queryKey: ['my-feature-requests'],
        queryFn: async () => {
            const res = await api.get('/help/feature-requests/me');
            return res.data;
        }
    });

    const { data: policyContent, isLoading: policyLoading } = useQuery({
        queryKey: ['policy', selectedPolicy?.path],
        queryFn: async () => {
            if (!selectedPolicy) return null;
            const res = await api.get(`/legal/${selectedPolicy.path.slice(1)}`);
            return res.data;
        },
        enabled: !!selectedPolicy && showPolicyModal
    });

    const submitMutation = useMutation({
        mutationFn: (data) => api.post('/help/feature-requests', data),
        onSuccess: () => {
            toast.success(isRtl ? 'درخواست کامیابی سے بھیج دی گئی!' : 'Request submitted successfully!');
            setRequestTitle('');
            setRequestDesc('');
            refetchRequests();
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Failed to submit request');
        }
    });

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
                                    onClick={() => {
                                        setSelectedPolicy(policy);
                                        setShowPolicyModal(true);
                                    }}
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
                                <h3 className="text-2xl font-black text-slate-900 flex items-center gap-3 mb-1">
                                    <MessageSquarePlus className="w-8 h-8 text-shifa-green" />
                                    {isRtl ? 'فیچر کی درخواست' : 'Proposed Improvements'}
                                </h3>
                                <p className="text-slate-500 font-medium">
                                    {isRtl ? 'کیا آپ کے پاس شفا ہب کو بہتر بنانے کا کوئی آئیڈیا ہے؟' : 'Have an idea to make ShifaHub better for your pharmacy?'}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Title</label>
                                    <input
                                        type="text"
                                        value={requestTitle}
                                        onChange={(e) => setRequestTitle(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold focus:bg-white focus:border-shifa-green/30 outline-none transition-all"
                                        placeholder={isRtl ? 'عنوان...' : 'Feature title...'}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Priority</label>
                                    <div className="flex gap-2 p-1 bg-slate-50 rounded-2xl border border-slate-100">
                                        {['low', 'medium', 'high'].map(p => (
                                            <button
                                                key={p}
                                                onClick={() => setRequestPriority(p)}
                                                className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${requestPriority === p ? 'bg-white text-slate-900 shadow-sm border border-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                                            >
                                                {p}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest block">Describe the feature</label>
                                <textarea
                                    className="w-full bg-slate-50 border border-slate-100 rounded-[2.5rem] p-8 text-slate-800 focus:bg-white focus:border-shifa-green/30 transition-all outline-none min-h-[120px] font-medium"
                                    value={requestDesc}
                                    onChange={(e) => setRequestDesc(e.target.value)}
                                    placeholder={isRtl ? 'تفصیل سے لکھیں کہ آپ کو کیا چاہیے...' : 'Explain the feature and how it helps your work...'}
                                />
                                <button
                                    onClick={() => submitMutation.mutate({ title: requestTitle, description: requestDesc, priority: requestPriority })}
                                    disabled={submitMutation.isPending || !requestTitle || !requestDesc}
                                    className="w-full bg-slate-900 text-white py-6 rounded-[2rem] font-black text-lg uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 disabled:opacity-50"
                                >
                                    {submitMutation.isPending ? 'Sending...' : (isRtl ? 'درخواست بھیجیں' : 'Submit for Evaluation')}
                                </button>
                            </div>

                            {/* My Requests Tracker */}
                            {myRequests?.length > 0 && (
                                <div className="pt-8 border-t border-slate-100">
                                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                        <Clock className="w-4 h-4" />
                                        {isRtl ? 'میری درخواستیں' : 'My Feature History'}
                                    </h4>
                                    <div className="space-y-3">
                                        {myRequests.map(req => (
                                            <div key={req._id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between group hover:bg-white transition-all">
                                                <div>
                                                    <p className="font-black text-slate-800 text-sm">{req.title}</p>
                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight mt-0.5">
                                                        {new Date(req.createdAt).toLocaleDateString()} · {req.priority} priority
                                                    </p>
                                                </div>
                                                <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-tighter shadow-sm border ${req.status === 'pending' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                                                    req.status === 'completed' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                                        'bg-shifa-blue/5 text-shifa-blue border-shifa-blue/10'
                                                    }`}>
                                                    {req.status}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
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

            {/* Policy Reader Modal */}
            <AnimatePresence>
                {showPolicyModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowPolicyModal(false)}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative w-full max-w-4xl max-h-[85vh] bg-white rounded-[3rem] shadow-2xl overflow-hidden flex flex-col"
                        >
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 ${selectedPolicy?.bg} ${selectedPolicy?.color} rounded-2xl flex items-center justify-center`}>
                                        <selectedPolicy.icon className="w-6 h-6" />
                                    </div>
                                    <h2 className="text-2xl font-black text-slate-900">{selectedPolicy?.label}</h2>
                                </div>
                                <button
                                    onClick={() => setShowPolicyModal(false)}
                                    className="p-3 bg-slate-100 text-slate-400 hover:text-slate-600 rounded-2xl transition-all"
                                >
                                    <Activity className="w-6 h-6 rotate-45" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-12 custom-scrollbar">
                                {policyLoading ? (
                                    <div className="space-y-4 animate-pulse">
                                        <div className="h-4 bg-slate-100 rounded w-3/4"></div>
                                        <div className="h-4 bg-slate-100 rounded w-1/2"></div>
                                        <div className="h-4 bg-slate-100 rounded w-5/6"></div>
                                        <div className="h-32 bg-slate-50 rounded-3xl mt-8"></div>
                                    </div>
                                ) : policyContent ? (
                                    <div className="prose prose-slate max-w-none">
                                        <p className="text-slate-500 font-medium leading-relaxed italic">
                                            Last Updated: {new Date(policyContent.lastUpdated).toLocaleDateString()}
                                        </p>
                                        <div className="mt-8 dynamic-legal-content" dangerouslySetInnerHTML={{ __html: policyContent.content }} />
                                    </div>
                                ) : (
                                    <div className="p-8 bg-red-50 rounded-3xl border border-red-100 text-red-600 text-center font-bold">
                                        Failed to load policy content.
                                    </div>
                                )}
                            </div>

                            <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end gap-4">
                                <button
                                    onClick={() => window.open(selectedPolicy?.path, '_blank')}
                                    className="px-6 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl font-black text-sm flex items-center gap-2 hover:bg-slate-100 transition-all"
                                >
                                    <ExternalLink className="w-4 h-4" />
                                    View Full Version
                                </button>
                                <button
                                    onClick={() => setShowPolicyModal(false)}
                                    className="px-8 py-3 bg-slate-900 text-white rounded-2xl font-black text-sm hover:scale-105 transition-all shadow-xl shadow-slate-900/10"
                                >
                                    Close Reader
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default LegalDashboard;
