import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { FileText, Shield, CreditCard, Activity, ArrowLeft } from 'lucide-react';

const LegalLayout = ({ children, title, lastUpdated }) => {
    const navigate = useNavigate();
    const location = useLocation();

    const menuItems = [
        { path: '/terms', label: 'Terms of Service', icon: FileText },
        { path: '/privacy', label: 'Privacy Policy', icon: Shield },
        { path: '/refund', label: 'Refund Policy', icon: CreditCard },
        { path: '/sla', label: 'Service Level Agreement', icon: Activity },
    ];

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <header className="bg-white border-b border-slate-100 sticky top-0 z-50">
                <div className="container mx-auto px-6 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate(-1)}
                            className="p-2 hover:bg-slate-50 rounded-xl transition-all text-slate-400 hover:text-shifa-blue"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <h1 className="text-xl font-black text-slate-900 tracking-tight">Shifa<span className="text-shifa-blue">Hub</span> Legal</h1>
                    </div>
                </div>
            </header>

            <main className="container mx-auto px-6 py-12 lg:py-20">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-12">
                    {/* Sidebar Navigation */}
                    <div className="lg:col-span-1 space-y-4">
                        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm sticky top-32">
                            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 px-2">Legal Resources</h3>
                            <nav className="space-y-2">
                                {menuItems.map((item) => (
                                    <button
                                        key={item.path}
                                        onClick={() => navigate(item.path)}
                                        className={`w-full flex items-center gap-3 p-4 rounded-xl font-bold transition-all ${location.pathname === item.path
                                                ? 'bg-shifa-blue text-white shadow-lg'
                                                : 'text-slate-500 hover:bg-slate-50'
                                            }`}
                                    >
                                        <item.icon className="w-5 h-5" />
                                        <span className="text-sm">{item.label}</span>
                                    </button>
                                ))}
                            </nav>
                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="lg:col-span-3 space-y-8">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white p-10 md:p-16 rounded-[3rem] border border-slate-100 shadow-2xl shadow-slate-200/50"
                        >
                            <div className="mb-12 border-b border-slate-100 pb-12">
                                <h2 className="text-4xl font-black text-slate-900 leading-tight mb-4">{title}</h2>
                                <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">
                                    Last Updated: {lastUpdated}
                                </p>
                            </div>

                            <article className="prose prose-slate prose-headings:font-black prose-headings:text-slate-900 prose-p:text-slate-600 prose-p:font-medium prose-p:leading-relaxed max-w-none">
                                {children}
                            </article>
                        </motion.div>
                    </div>
                </div>
            </main>

            {/* Simple Footer */}
            <footer className="py-20 border-t border-slate-100 text-center">
                <p className="text-slate-400 text-sm font-medium">&copy; {new Date().getFullYear()} ShifaHub SaaS Platform. All rights reserved.</p>
            </footer>
        </div>
    );
};

export default LegalLayout;
