import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ChevronRight,
    ChevronLeft,
    X,
    Sparkles,
    Rocket,
    CheckCircle2,
    LayoutDashboard,
    ShoppingBag,
    Package
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';

const steps = [
    {
        id: 'welcome',
        title: { en: 'Welcome to ShifaHub!', ur: 'ShifaHub میں خوش آمدید!' },
        description: {
            en: 'Your pharmacy is now powered by next-gen intelligence. Let us show you around.',
            ur: 'آپ کی فارمیسی اب جدید ترین انٹیلیجنس سے لیس ہے۔ آئیے ہم آپ کو یہاں سیر کرواتے ہیں۔'
        },
        icon: Rocket,
        color: 'text-shifa-blue',
        bg: 'bg-blue-50'
    },
    {
        id: 'pos',
        title: { en: 'Speedy Sales (POS)', ur: 'تیز تر سیلز (POS)' },
        description: {
            en: 'Create invoices in seconds with our zero-lag POS. Use shortcuts like F1 or Enter for efficiency.',
            ur: 'ہمارے زیرو لیگ POS کے ساتھ سیکنڈوں میں انوائسز بنائیں۔ کارکردگی کے لیے F1 یا Enter جیسے شارٹ کٹس استعمال کریں۔'
        },
        icon: ShoppingBag,
        color: 'text-emerald-500',
        bg: 'bg-emerald-50'
    },
    {
        id: 'inventory',
        title: { en: 'Smart Inventory', ur: 'سمارٹ انونٹری' },
        description: {
            en: 'Stock-out alerts and batch tracking help you never miss a sale. Add medicines via Global Catalog.',
            ur: 'اسٹاک آؤٹ الرٹس اور بیچ ٹریکنگ آپ کی مدد کرتے ہیں کہ آپ کبھی بھی سیل سے محروم نہ ہوں۔ گلوبل کیٹلاگ کے ذریعے دوائیں شامل کریں۔'
        },
        icon: Package,
        color: 'text-amber-500',
        bg: 'bg-amber-50'
    },
    {
        id: 'done',
        title: { en: 'Ready to Launch!', ur: 'تیاری مکمل ہے!' },
        description: {
            en: 'You are all set. If you need help, click the "?" icon on any page or visit our Help Center.',
            ur: 'آپ بالکل تیار ہیں۔ اگر آپ کو مدد کی ضرورت ہو تو، کسی بھی صفحے پر "?" آئیکن پر کلک کریں یا ہمارے ہیلپ سینٹر پر جائیں۔'
        },
        icon: CheckCircle2,
        color: 'text-indigo-500',
        bg: 'bg-indigo-50'
    }
];

const OnboardingTour = ({ onComplete }) => {
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const [currentStep, setCurrentStep] = useState(0);
    const modalRef = useRef(null);

    // Click outside to close
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (modalRef.current && !modalRef.current.contains(event.target)) {
                onComplete();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onComplete]);

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            handleFinish();
        }
    };

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
        }
    };

    const handleFinish = async () => {
        try {
            await api.put('/auth/profile', { hasCompletedOnboarding: true });
            onComplete();
        } catch (err) {
            console.error('Failed to save onboarding status:', err);
            onComplete(); // Still close if API fails
        }
    };

    const step = steps[currentStep];
    const Icon = step.icon;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
            >
                <motion.div
                    ref={modalRef}
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 20 }}
                    className="bg-white rounded-[3.5rem] shadow-2xl max-w-lg w-full overflow-hidden relative"
                >
                    {/* Top Accent Bar */}
                    <div className={`h-2 w-full ${step.bg.replace('bg-', 'bg-').split('-')[0]}-${step.color.split('-')[1]}`} />

                    <button
                        onClick={onComplete}
                        className="absolute top-8 right-8 p-2 text-slate-300 hover:text-slate-900 transition-colors"
                    >
                        <X className="w-6 h-6" />
                    </button>

                    <div className="p-12 text-center space-y-8">
                        {/* Animated Icon Container */}
                        <motion.div
                            key={currentStep}
                            initial={{ rotate: -20, scale: 0.5 }}
                            animate={{ rotate: 0, scale: 1 }}
                            className={`w-24 h-24 ${step.bg} ${step.color} rounded-[2rem] flex items-center justify-center mx-auto shadow-xl shadow-current/10`}
                        >
                            <Icon className="w-10 h-10" />
                        </motion.div>

                        <div className="space-y-4">
                            <h3 className={`text-3xl font-black text-slate-900 ${isRtl ? 'font-urdu' : ''}`}>
                                {step.title[isRtl ? 'ur' : 'en']}
                            </h3>
                            <p className={`text-slate-500 font-medium leading-relaxed ${isRtl ? 'font-urdu' : ''}`}>
                                {step.description[isRtl ? 'ur' : 'en']}
                            </p>
                        </div>

                        {/* Progress Dots */}
                        <div className="flex justify-center gap-2">
                            {steps.map((_, idx) => (
                                <div
                                    key={idx}
                                    className={`h-1.5 rounded-full transition-all duration-500 ${idx === currentStep ? 'w-8 bg-slate-900' : 'w-2 bg-slate-200'}`}
                                />
                            ))}
                        </div>

                        <div className="flex items-center justify-between pt-4">
                            <button
                                onClick={handleBack}
                                disabled={currentStep === 0}
                                className={`flex items-center gap-2 font-black text-xs uppercase tracking-widest transition-all ${currentStep === 0 ? 'opacity-0' : 'text-slate-400 hover:text-slate-900'}`}
                            >
                                <ChevronLeft className="w-4 h-4" />
                                {isRtl ? 'پیچھے' : 'Back'}
                            </button>

                            <button
                                onClick={handleNext}
                                className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black text-sm flex items-center gap-2 hover:bg-shifa-blue transition-all shadow-xl shadow-slate-900/10"
                            >
                                {currentStep === steps.length - 1 ? (isRtl ? 'شروع کریں' : 'Get Started') : (isRtl ? 'اگلا' : 'Next Step')}
                                {currentStep < steps.length - 1 && <ChevronRight className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>

                    {/* Fun Background Decoration */}
                    <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-slate-50 rounded-full blur-3xl pointer-events-none opacity-50" />
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};

export default OnboardingTour;
