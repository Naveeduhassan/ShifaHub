import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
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
    BookOpen
} from 'lucide-react';

const HelpCenter = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const [activeTab, setActiveTab] = useState('owner'); // 'admin' or 'owner'

    // Roman Urdu Helper Component
    const RomanUrduTip = ({ text }) => (
        <div className="mt-2 p-3 bg-shifa-blue/5 border border-shifa-blue/10 rounded-xl flex items-start gap-3">
            <div className="p-1 bg-shifa-blue/10 rounded-full shrink-0">
                <HelpCircle className="w-3 h-3 text-shifa-blue" />
            </div>
            <p className="text-sm font-medium text-shifa-blue/80 italic">"{text}"</p>
        </div>
    );

    const GuideSection = ({ icon: Icon, title, points, difficultWord, urduExample }) => (
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center">
                    <Icon className="w-5 h-5 text-slate-600" />
                </div>
                <h3 className="text-lg font-black text-slate-800">{title}</h3>
            </div>

            <ul className="space-y-2 mb-4">
                {points.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-slate-600 font-medium">
                        <span className="w-1.5 h-1.5 bg-slate-300 rounded-full mt-1.5 shrink-0" />
                        {point}
                    </li>
                ))}
            </ul>

            {difficultWord && (
                <div className="mb-3">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Meaning:</span>
                    <p className="text-sm font-bold text-slate-700">{difficultWord}</p>
                </div>
            )}

            {urduExample && <RomanUrduTip text={urduExample} />}
        </div>
    );

    const adminSections = [
        {
            icon: BarChart3,
            title: "1. Login & Dashboard",
            points: ["Total stores count", "Active / inactive subscriptions", "Monthly revenue overview", "System alerts (expiry, limits)"],
            urduExample: "Jaise school ka principal dashboard dekhta hai ke kitne teachers aur students active hain."
        },
        {
            icon: Store,
            title: "2. Store Management",
            points: ["Create / approve new stores", "Suspend or delete stores", "Assign store owners"],
            urduExample: "Agar koi store rules follow na kare to temporarily band kiya ja sakta hai."
        },
        {
            icon: CreditCard,
            title: "3. Subscription Plans",
            points: ["Create plans (Basic / Pro / Enterprise)", "Set pricing (e.g. 1800 – 12000 PKR)", "Set feature limits (products, staff)"],
            difficultWord: "Subscription = Monthly Fee (Mahana fees)",
            urduExample: "Mobile package jaisa – jitna zyada package, utni zyada facilities."
        },
        {
            icon: DollarSign,
            title: "4. Payment & Billing",
            points: ["View all payments", "Track failed payments", "Generate system invoices", "Add NTN on invoice"],
            urduExample: "Dukaan ka monthly hisaab kitab."
        },
        {
            icon: Users,
            title: "5. User & Role Control",
            points: ["Super Admin (Full Power)", "Store Owner (Limited)", "Staff (Restricted)"],
            urduExample: "Admin decide karta hai ke kon kya dekh sakta hai."
        },
        {
            icon: Settings,
            title: "6. Global UI Settings",
            points: ["Allow Sidebar vs Navbar toggle", "Permit theme color changes", "Enable logo uploads"],
            urduExample: "Apuri app ki shakal o surat control karna."
        }
    ];

    const ownerSections = [
        {
            icon: BarChart3,
            title: "1. Owner Dashboard",
            points: ["Today's sales summary", "Low stock alerts", "Subscription validity status"],
            urduExample: "Jaise apni dukaan ka counter."
        },
        {
            icon: Store,
            title: "2. Store Profile",
            points: ["Update store name", "Set address & phone", "Add NTN (Optional)", "Upload Receipt Logo"],
            urduExample: "Apni dukaan ki pehchaan."
        },
        {
            icon: Database,
            title: "3. Products / Inventory",
            points: ["Add new medicines", "Update prices", "Manage Stock In / Stock Out"],
            difficultWord: "Inventory = Maal ka record",
            urduExample: "Kitna maal aaya aur kitna bik gaya."
        },
        {
            icon: CreditCard,
            title: "4. Sales & POS",
            points: ["Barcode scanning support", "Quick billing process", "Thermal receipt printing"],
            urduExample: "Gahak ko jaldi farigh karna."
        },
        {
            icon: Users,
            title: "5. Staff Management",
            points: ["Add new cashiers", "Limit their access", "Remove staff"],
            urduExample: "Staff kabhi bhi settings ya billing edit nahi kar sakta."
        },
        {
            icon: Users,
            title: "6. Customer Management",
            points: ["Maintain customer list", "View purchase history", "Track due payments (Udhaar)"],
            urduExample: "Pakke grahakon ka khata."
        },
        {
            icon: FileText,
            title: "7. Reports",
            points: ["Daily sales report", "Monthly profit calculation", "Best selling products"],
            urduExample: "Karobaar ka munafa nuksaan."
        },
        {
            icon: Settings,
            title: "8. Owner Settings",
            points: ["Toggle Sidebar / Navbar layout", "Change theme colors", "Customize invoice footer"],
            urduExample: "Apni marzi ki setting."
        }
    ];

    const auth = JSON.parse(atob(localStorage.getItem('token')?.split('.')[1] || ''));
    const isSuperAdmin = auth?.role === 'superAdmin';

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`max-w-7xl mx-auto space-y-8 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <BookOpen className="text-shifa-blue w-10 h-10" />
                        {t('helpCenter') || "Help Center"}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1 ml-1">
                        Step-by-step guide to using ShifaHub efficiently.
                    </p>
                </div>

                <div className="flex p-1 bg-slate-100 rounded-2xl">
                    <button
                        onClick={() => setActiveTab('owner')}
                        className={`px-6 py-3 rounded-xl font-black text-sm transition-all ${activeTab === 'owner' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        Store Owner Guide
                    </button>

                    {isSuperAdmin && (
                        <button
                            onClick={() => setActiveTab('admin')}
                            className={`px-6 py-3 rounded-xl font-black text-sm transition-all ${activeTab === 'admin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            Super Admin Guide
                        </button>
                    )}
                </div>
            </div>

            {/* Content Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(activeTab === 'owner' ? ownerSections : adminSections).map((section, idx) => (
                    <GuideSection key={idx} {...section} />
                ))}
            </div>

            {/* Security Note */}
            <div className="bg-slate-900 text-white p-8 rounded-[3rem] mt-12 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-32 -mt-32" />

                <div className="relative z-10">
                    <h2 className="text-2xl font-black mb-6 flex items-center gap-3">
                        <Shield className="w-8 h-8 text-emerald-400" />
                        Important Security Rules
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-sm border border-white/10">
                            <p className="text-red-400 font-black text-lg mb-1">Store Owner ❌</p>
                            <p className="text-slate-300 font-medium text-sm">Cannot access system core or other stores.</p>
                        </div>
                        <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-sm border border-white/10">
                            <p className="text-orange-400 font-black text-lg mb-1">Staff ❌</p>
                            <p className="text-slate-300 font-medium text-sm">Cannot access settings, billing, or reports.</p>
                        </div>
                        <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-sm border border-white/10">
                            <p className="text-emerald-400 font-black text-lg mb-1">Super Admin ✔️</p>
                            <p className="text-slate-300 font-medium text-sm">Controls everything, manages all stores.</p>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default HelpCenter;
