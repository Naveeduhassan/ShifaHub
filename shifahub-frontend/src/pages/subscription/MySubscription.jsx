// src/pages/subscription/MySubscription.jsx
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    CreditCard,
    Calendar,
    AlertCircle,
    CheckCircle2,
    Clock,
    DollarSign,
    Package,
    Plus,
    AlertTriangle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import toast from 'react-hot-toast';

const MySubscription = () => {
    const { t, i18n } = useTranslation();
    const queryClient = useQueryClient();
    const isRtl = i18n.language === 'ur';
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [transactionId, setTransactionId] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('easypaisa'); // easypaisa, jazzcash
    const [senderMobile, setSenderMobile] = useState('');
    const [senderEmail, setSenderEmail] = useState('');
    const [screenshot, setScreenshot] = useState(null);
    const [paymentErrors, setPaymentErrors] = useState({});

    // Fetch current subscription
    const { data: subscriptionData, isLoading: subLoading, error: subError } = useQuery({
        queryKey: ['my-subscription'],
        queryFn: async () => {
            const res = await api.get('/subscription/my-subscription');
            return res.data;
        },
        retry: 1
    });

    // Fetch available plans
    const { data: plansData, isLoading: plansLoading, error: plansError } = useQuery({
        queryKey: ['available-plans'],
        queryFn: async () => {
            const res = await api.get('/subscription/plans');
            return res.data;
        },
        retry: 1
    });

    // Fetch payment history
    const { data: paymentsData, isLoading: paymentsLoading } = useQuery({
        queryKey: ['payment-history'],
        queryFn: async () => {
            const res = await api.get('/subscription/payments');
            return res.data;
        },
        staleTime: 5 * 60 * 1000, // 5 minutes cache
        cacheTime: 10 * 60 * 1000, // 10 minutes retention
        retry: 1
    });

    // Request manual payment
    const paymentMutation = useMutation({
        mutationFn: (formData) => api.post('/subscription/payment/manual', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        }),
        onSuccess: (res) => {
            queryClient.invalidateQueries({ queryKey: ['my-subscription'] });
            queryClient.invalidateQueries({ queryKey: ['payment-history'] });

            if (res.data.isAutoApproved) {
                toast.success(isRtl ? 'آپ کی ادائیگی خودکار طور پر منظور کر لی گئی ہے! آپ کی سبسکرپشن اب فعال ہے۔' : 'Payment automatically verified! Your subscription is now active.', { duration: 6000 });
            } else {
                toast.success(res.data.msg || (isRtl ? 'ادائیگی موصول ہو گئی، اب تصدیق کی جا رہی ہے۔' : 'Payment request sent! Under verification.'));
            }

            setShowPaymentModal(false);
            setTransactionId('');
            setSenderMobile('');
            setSenderEmail('');
            setScreenshot(null);
            setPaymentMethod('easypaisa');
            setPaymentErrors({});
        },
        onError: (error) => {
            if (error.response?.data?.msg) {
                setPaymentErrors({ general: error.response.data.msg });
            } else {
                setPaymentErrors({ general: 'Upload failed. Please try again.' });
            }
        }
    });

    const handlePaymentRequest = (e) => {
        e.preventDefault();
        setPaymentErrors({});

        if (!transactionId.trim()) {
            setPaymentErrors(prev => ({ ...prev, transactionId: t('errors.requiredField') }));
            return;
        }
        if (!senderMobile.trim()) {
            setPaymentErrors(prev => ({ ...prev, senderMobile: t('errors.requiredField') }));
            return;
        }

        const formData = new FormData();
        formData.append('planId', selectedPlan._id);
        formData.append('transactionId', transactionId);
        formData.append('senderPhone', senderMobile);
        formData.append('senderEmail', senderEmail);
        formData.append('paymentMethod', paymentMethod);
        if (screenshot) {
            formData.append('screenshot', screenshot);
        }

        paymentMutation.mutate(formData);
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-PK', {
            style: 'currency',
            currency: 'PKR',
            minimumFractionDigits: 0
        }).format(amount);
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'active': return 'text-shifa-green bg-shifa-green/10 border-shifa-green/20';
            case 'grace_period': return 'text-orange-600 bg-orange-100 border-orange-200';
            case 'pending': return 'text-amber-600 bg-amber-50 border-amber-200';
            case 'expired': return 'text-red-600 bg-red-100 border-red-200';
            case 'blocked': return 'text-red-700 bg-red-200 border-red-300';
            default: return 'text-slate-600 bg-slate-100 border-slate-200';
        }
    };

    const getStatusText = (status) => {
        const statusMap = {
            active: t('sub.active'),
            grace_period: t('sub.gracePeriod'),
            pending: isRtl ? 'تصدیق کے عمل میں' : 'Pending Verification',
            expired: t('sub.expired'),
            blocked: t('sub.blocked'),
            trial: t('sub.trial')
        };
        return statusMap[status] || status;
    };

    if (subError || plansError) {
        return (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white p-8 rounded-3xl border border-red-100 flex items-center gap-3"
            >
                <AlertTriangle className="text-red-500 w-6 h-6" />
                <p className="text-red-600 font-bold">
                    {t('errors.loadFailed')} {(subError || plansError).message}
                </p>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-8 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            {/* Header */}
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                    <CreditCard className="text-shifa-blue w-10 h-10" />
                    {isRtl ? 'میری سبسکرپشن' : 'My Subscription'}
                </h1>
                <p className="text-slate-500 font-medium mt-1 ml-1">
                    {isRtl ? 'اپنی سبسکرپشن کی تفصیلات اور ادائیگی کی تاریخ' : 'View your subscription details and payment history'}
                </p>
            </div>

            {/* Current Subscription */}
            {subLoading ? (
                <div className="bg-white p-8 rounded-[3rem] animate-pulse h-64" />
            ) : subscriptionData?.subscription ? (
                <div className={`bg-linear-to-br from-shifa-blue to-blue-600 p-8 rounded-[3rem] text-white shadow-2xl ${subscriptionData.subscription.status === 'blocked' ? 'opacity-70' : ''}`}>
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <p className="text-blue-100 font-bold text-sm uppercase tracking-widest mb-2">
                                {isRtl ? 'موجودہ پلان' : 'Current Plan'}
                            </p>
                            <h2 className="text-4xl font-black">{subscriptionData.subscription.planId?.name}</h2>
                            <p className="text-blue-100 font-bold mt-2">
                                {subscriptionData.subscription.planId?.durationType}
                            </p>
                        </div>
                        <div className={`px-6 py-3 rounded-2xl border-2 font-black uppercase text-sm ${getStatusColor(subscriptionData.subscription.status)}`}>
                            {getStatusText(subscriptionData.subscription.status)}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-white/10 backdrop-blur-sm p-6 rounded-2xl border border-white/20">
                            <Calendar className="w-6 h-6 mb-3 text-blue-100" />
                            <p className="text-blue-100 text-sm font-bold mb-1">{isRtl ? 'ختم ہونے کی تاریخ' : 'Expires On'}</p>
                            <p className="text-2xl font-black">
                                {new Date(subscriptionData.subscription.endDate).toLocaleDateString('en-PK')}
                            </p>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm p-6 rounded-2xl border border-white/20">
                            <Clock className="w-6 h-6 mb-3 text-blue-100" />
                            <p className="text-blue-100 text-sm font-bold mb-1">{isRtl ? 'باقی دن' : 'Days Remaining'}</p>
                            <p className="text-2xl font-black">{subscriptionData.daysRemaining} {isRtl ? 'دن' : 'days'}</p>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm p-6 rounded-2xl border border-white/20">
                            <DollarSign className="w-6 h-6 mb-3 text-blue-100" />
                            <p className="text-blue-100 text-sm font-bold mb-1">{isRtl ? 'قیمت' : 'Price'}</p>
                            <p className="text-2xl font-black">{formatCurrency(subscriptionData.subscription.planId?.price || 0)}</p>
                        </div>
                    </div>

                    {subscriptionData.pendingRenewal && (
                        <div className="mt-6 bg-blue-500/20 text-white p-4 rounded-2xl flex items-center gap-3 border border-white/20 backdrop-blur-md">
                            <Clock className="w-6 h-6 animate-spin-slow" />
                            <div>
                                <p className="font-bold">
                                    {isRtl ? 'تجدید کی تصدیق جاری ہے' : 'Renewal Verification in Progress'}
                                </p>
                                <p className="text-xs opacity-80">
                                    {isRtl ? 'ہم آپ کی ادائیگی کی تفصیلات کی تصدیق کر رہے ہیں۔ آپ کا پلان جلد ہی اپ ڈیٹ ہو جائے گا۔' : 'We are verifying your payment details. Your plan will be updated once approved by the admin.'}
                                </p>
                            </div>
                        </div>
                    )}

                    {subscriptionData.isExpiringSoon && !subscriptionData.pendingRenewal && (
                        <div className="mt-6 bg-orange-500 text-white p-4 rounded-2xl flex items-center gap-3">
                            <AlertCircle className="w-6 h-6" />
                            <p className="font-bold">
                                {isRtl ? 'آپ کی سبسکرپشن جلد ختم ہو رہی ہے! براہ کرم تجدید کریں۔' : 'Your subscription is expiring soon! Please renew.'}
                            </p>
                        </div>
                    )}

                    {subscriptionData.subscription.status === 'blocked' && (
                        <div className="mt-6 bg-red-500 text-white p-4 rounded-2xl flex items-center gap-3">
                            <AlertTriangle className="w-6 h-6" />
                            <p className="font-bold">
                                {isRtl ? 'آپ کا اکاؤنٹ بلاک ہو گیا ہے۔ براہ کرم سبسکرپشن تجدید کریں۔' : 'Your account is blocked. Please renew your subscription.'}
                            </p>
                        </div>
                    )}
                </div>
            ) : (
                <div className="bg-white p-8 rounded-[3rem] border border-slate-100 text-center shadow-sm">
                    <Package className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                    <p className="text-slate-600 font-bold">
                        {isRtl ? 'کوئی فعال سبسکرپشن نہیں' : 'No active subscription'}
                    </p>
                    <p className="text-sm text-slate-400 mt-2 max-w-xs mx-auto">
                        {isRtl ? 'اپنا فارمیسی آپریشنز جاری رکھنے کے لیے ایک پلان منتخب کریں' : 'Please select a plan to continue your pharmacy operations'}
                    </p>

                    <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                        {subscriptionData?.history?.length > 0 && (
                            <Button
                                onClick={() => {
                                    const lastPlan = subscriptionData.history[0].planId;
                                    setSelectedPlan(lastPlan);
                                    setShowPaymentModal(true);
                                }}
                                className="bg-shifa-blue text-white px-8 h-14 rounded-2xl font-black transition-transform hover:scale-105"
                            >
                                {isRtl ? 'پچھلا پلان دوبارہ خریدیں' : 'Renew Last Plan'}
                            </Button>
                        )}
                        <button
                            onClick={() => window.location.assign('/dashboard/subscription/start')}
                            className="text-slate-500 font-bold hover:text-shifa-blue transition-colors px-6"
                        >
                            {t('sub.startTrial')}
                        </button>
                    </div>
                </div>
            )}

            {/* Available Plans */}
            <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-black text-slate-900">
                        {isRtl ? 'دستیاب پلانز' : 'Available Plans'}
                    </h2>
                    {plansLoading && (
                        <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
                    )}
                </div>

                {plansError ? (
                    <div className="p-4 bg-red-50 text-red-600 rounded-2xl flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" />
                        {t('errors.loadFailed')}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {plansData?.plans?.map((plan) => (
                            <div
                                key={plan._id}
                                className={`border-2 p-6 rounded-2xl transition-all ${plan.isActive
                                    ? 'border-slate-100 hover:border-shifa-blue'
                                    : 'border-slate-100/30 bg-slate-50 opacity-50'
                                    }`}
                            >
                                <h3 className="text-xl font-black text-slate-900 mb-2">{plan.name}</h3>
                                <p className="text-3xl font-black text-shifa-blue mb-4">{formatCurrency(plan.price)}</p>
                                <p className="text-sm text-slate-600 font-bold mb-4">{plan.durationType}</p>
                                <ul className="space-y-2 mb-6">
                                    {plan.features?.map((feature, idx) => (
                                        <li key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                                            <CheckCircle2 className="w-4 h-4 text-shifa-green" />
                                            {feature}
                                        </li>
                                    ))}
                                </ul>
                                {plan.isActive ? (
                                    <Button
                                        onClick={() => {
                                            setSelectedPlan(plan);
                                            setShowPaymentModal(true);
                                        }}
                                        className="w-full"
                                    >
                                        {isRtl ? 'منتخب کریں' : 'Select Plan'}
                                    </Button>
                                ) : (
                                    <div className="w-full py-3 bg-slate-100 text-slate-400 rounded-xl font-bold text-center">
                                        {isRtl ? 'غیر فعال' : 'Inactive'}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Payment History */}
            <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                <h2 className="text-2xl font-black text-slate-900 mb-6">
                    {isRtl ? 'ادائیگی کی تاریخ' : 'Payment History'}
                </h2>

                {paymentsLoading ? (
                    <div className="p-4 animate-pulse">
                        <div className="h-4 bg-slate-200 rounded mb-3"></div>
                        <div className="h-4 bg-slate-200 rounded mb-3 w-3/4"></div>
                    </div>
                ) : paymentsData?.payments?.length > 0 ? (
                    <div className="space-y-3">
                        {paymentsData.payments.map((payment) => (
                            <div key={payment._id} className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <p className="font-black text-slate-900 text-lg">{payment.planId?.name}</p>
                                        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">
                                            {new Date(payment.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-black text-shifa-blue text-lg">{formatCurrency(payment.amount)}</p>
                                        <p className="text-[10px] font-black uppercase text-slate-400">TRX: {payment.transactionId}</p>
                                    </div>
                                </div>

                                {/* Status Stepper */}
                                <div className="flex items-center gap-2 mt-2">
                                    <div className="flex-1 h-1 rounded-full bg-shifa-green bg-opacity-10 overflow-hidden">
                                        <div
                                            className={`h-full bg-shifa-green transition-all duration-1000 ${payment.status === 'completed' ? 'w-full' :
                                                payment.status === 'pending' ? 'w-1/2' : 'w-full bg-red-500'
                                                }`}
                                        />
                                    </div>
                                    <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${payment.status === 'completed' ? 'bg-shifa-green/10 text-shifa-green border-shifa-green/20' :
                                        payment.status === 'pending' ? 'bg-amber-50 text-amber-600 border-amber-200' :
                                            'bg-red-50 text-red-600 border-red-200'
                                        }`}>
                                        {payment.status === 'completed' ? (isRtl ? 'کامیاب' : 'Completed') :
                                            payment.status === 'pending' ? (isRtl ? 'تصدیق جاری ہے' : 'Under Review') :
                                                (isRtl ? 'ناکام' : 'Failed')}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-8 text-slate-500">
                        {isRtl ? 'کوئی ادائیگی کی تاریخ نہیں ہے' : 'No payment history'}
                    </div>
                )}
            </div>

            {/* Payment Modal */}
            {showPaymentModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl p-8 max-h-[90vh] overflow-y-auto"
                        dir={isRtl ? 'rtl' : 'ltr'}
                    >
                        <h2 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-3">
                            <CreditCard className="text-shifa-blue animate-pulse" />
                            {isRtl ? 'ادائیگی کا طریقہ کار' : 'Payment Procedure'}
                        </h2>

                        <form onSubmit={handlePaymentRequest} className="space-y-6">
                            <div className="bg-slate-900 text-white p-5 rounded-[2rem] shadow-lg shadow-slate-900/20">
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-1">{isRtl ? 'منتخب پلان' : 'Selected Plan'}</p>
                                <div className="flex justify-between items-center">
                                    <p className="text-lg font-black">{selectedPlan?.name}</p>
                                    <p className="text-xl font-black text-shifa-green">{formatCurrency(selectedPlan?.price)}</p>
                                </div>
                            </div>

                            {/* 3-Step Guide */}
                            <div className="space-y-4">
                                <div className="flex gap-4 items-start">
                                    <div className="w-8 h-8 rounded-full bg-shifa-blue text-white flex-shrink-0 flex items-center justify-center font-black">1</div>
                                    <div>
                                        <p className="font-black text-slate-900 leading-none mb-1">{isRtl ? 'رقم بھیجیں' : 'Send Amount'}</p>
                                        <p className="text-xs text-slate-500 font-bold">
                                            {isRtl ? `بھیجیں ${formatCurrency(selectedPlan?.price)} پر ${paymentMethod === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'}` : `Send ${formatCurrency(selectedPlan?.price)} via ${paymentMethod === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'}`}
                                        </p>
                                        <div className="mt-2 bg-slate-50 p-3 rounded-xl border border-dashed border-slate-300 flex items-center justify-between">
                                            <span className="font-mono font-black text-lg text-slate-700 tracking-wider">03402474393</span>
                                            <span className="text-[10px] font-black uppercase text-slate-400">ShifaHub Tech</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-4 items-start">
                                    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 flex-shrink-0 flex items-center justify-center font-black">2</div>
                                    <div className="flex-1">
                                        <p className="font-black text-slate-900 leading-none mb-1">{isRtl ? 'ثبوت اپ لوڈ کریں' : 'Upload Proof'}</p>
                                        <p className="text-xs text-slate-500 font-bold mb-3">{isRtl ? 'ٹرانزیکشن کا اسکرین شاٹ لیں' : 'Take a screenshot of the successful transaction'}</p>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => setScreenshot(e.target.files[0])}
                                            className="w-full text-xs font-bold text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-shifa-blue/10 file:text-shifa-blue hover:file:bg-shifa-blue/20"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-4 items-start">
                                    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 flex-shrink-0 flex items-center justify-center font-black">3</div>
                                    <div className="flex-1 space-y-4">
                                        <p className="font-black text-slate-900 leading-none mb-1">{isRtl ? 'تفصیلات درج کریں' : 'Enter Details'}</p>
                                        <Input
                                            label={isRtl ? 'ٹرانزیکشن آئی ڈی' : 'Transaction ID'}
                                            value={transactionId}
                                            onChange={(e) => setTransactionId(e.target.value)}
                                            placeholder="TRX-XXXXXX"
                                            required
                                            error={paymentErrors.transactionId}
                                        />
                                        <Input
                                            label={isRtl ? 'آپ کا موبائل نمبر' : 'Your Mobile Number'}
                                            value={senderMobile}
                                            onChange={(e) => setSenderMobile(e.target.value)}
                                            placeholder="03XX-XXXXXXX"
                                            required
                                            error={paymentErrors.senderMobile}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Payment Method Toggle */}
                            <div className="flex bg-slate-50 p-1 rounded-2xl border border-slate-100">
                                {['easypaisa', 'jazzcash'].map((method) => (
                                    <button
                                        key={method}
                                        type="button"
                                        onClick={() => setPaymentMethod(method)}
                                        className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${paymentMethod === method
                                            ? 'bg-white shadow-sm text-shifa-blue'
                                            : 'text-slate-400 hover:text-slate-600'
                                            }`}
                                    >
                                        {method}
                                    </button>
                                ))}
                            </div>

                            {paymentErrors.general && (
                                <div className="bg-red-50 p-4 rounded-2xl text-red-600 text-xs font-bold flex items-center gap-2">
                                    <AlertTriangle className="w-4 h-4" />
                                    {paymentErrors.general}
                                </div>
                            )}

                            <div className="flex gap-4 pt-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    fullWidth
                                    onClick={() => {
                                        setShowPaymentModal(false);
                                        setPaymentErrors({});
                                    }}
                                >
                                    {isRtl ? 'منسوخ' : 'Cancel'}
                                </Button>
                                <Button
                                    type="submit"
                                    fullWidth
                                    loading={paymentMutation.isPending}
                                >
                                    {isRtl ? 'ادائیگی مکمل کریں' : 'Complete Payment'}
                                </Button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </motion.div>
    );
};

export default MySubscription;