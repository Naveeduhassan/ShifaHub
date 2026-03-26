import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    Search,
    ShoppingCart,
    Pill,
    BarChart3,
    ShieldAlert,
    Database,
    Users,
    Settings,
    Command,
    ArrowRight
} from 'lucide-react';

const CommandPalette = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const inputRef = useRef(null);

    // Global keyboard shortcut (Ctrl+K or Cmd+K)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                setIsOpen((prev) => !prev);
            }
            if (e.key === 'Escape' && isOpen) {
                setIsOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);

    // Focus input when opened
    useEffect(() => {
        if (isOpen && inputRef.current) {
            setTimeout(() => inputRef.current.focus(), 50);
        } else {
            setQuery(''); // reset search on close
        }
    }, [isOpen]);

    const commands = [
        { id: 'sales', title: isRtl ? 'نئی سیل (Sale)' : 'New Sale / POS', icon: ShoppingCart, path: '/dashboard/sales', category: 'Actions' },
        { id: 'medicines', title: isRtl ? 'ادویات کا ذخیرہ' : 'Manage Medicines', icon: Pill, path: '/dashboard/medicines', category: 'Actions' },
        { id: 'reports_hub', title: isRtl ? 'ایگزیکٹو ڈیش بورڈ' : 'Executive Dashboard', icon: BarChart3, path: '/dashboard/reports', category: 'Intelligence' },
        { id: 'sales_analytics', title: isRtl ? 'سیلز اور منافع رپورٹ' : 'Sales Analytics', icon: BarChart3, path: '/dashboard/reports/sales-analytics', category: 'Intelligence' },
        { id: 'inventory_intel', title: isRtl ? 'اسٹاک رپورٹ' : 'Inventory Intelligence', icon: Database, path: '/dashboard/reports/inventory-intelligence', category: 'Intelligence' },
        { id: 'financial_health', title: isRtl ? 'مالیاتی صحت' : 'Financial Health', icon: ShieldAlert, path: '/dashboard/reports/financial-health', category: 'Intelligence' },
        { id: 'customers', title: isRtl ? 'کسٹمرز کی فہرست' : 'Manage Customers', icon: Users, path: '/dashboard/customers', category: 'Contacts' },
        { id: 'settings', title: isRtl ? 'سافٹ ویئر سیٹنگز' : 'System Settings', icon: Settings, path: '/dashboard/settings', category: 'System' },
    ];

    const filteredCommands = commands.filter((cmd) =>
        cmd.title.toLowerCase().includes(query.toLowerCase()) ||
        cmd.category.toLowerCase().includes(query.toLowerCase())
    );

    const handleSelect = (path) => {
        navigate(path);
        setIsOpen(false);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsOpen(false)}
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100]"
                    />

                    {/* Palette */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -20 }}
                        transition={{ duration: 0.15 }}
                        className="fixed top-[15%] left-1/2 -translate-x-1/2 w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden z-[101]"
                        dir={isRtl ? 'rtl' : 'ltr'}
                    >
                        {/* Search Input Search */}
                        <div className="flex items-center px-6 border-b border-slate-100 bg-slate-50/50">
                            <Search className="w-6 h-6 text-slate-400" />
                            <input
                                ref={inputRef}
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={isRtl ? 'کہاں جانا چاہتے ہیں؟ تلاش کریں...' : 'Search for actions, reports, or contacts...'}
                                className="w-full bg-transparent border-none outline-none py-6 px-4 text-xl font-medium text-slate-800 placeholder-slate-400"
                            />
                            <div className="flex items-center gap-1 bg-slate-100 text-slate-400 px-2 py-1 rounded-md text-xs font-black tracking-widest uppercase">
                                <Command className="w-3 h-3" /> ESC
                            </div>
                        </div>

                        {/* Search Results */}
                        <div className="max-h-[60vh] overflow-y-auto p-4 custom-scrollbar">
                            {filteredCommands.length === 0 ? (
                                <div className="text-center py-12 text-slate-400 font-medium">
                                    {isRtl ? 'کوئی نتیجہ نہیں ملا' : 'No matching actions found.'}
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    {filteredCommands.map((cmd) => (
                                        <button
                                            key={cmd.id}
                                            onClick={() => handleSelect(cmd.path)}
                                            className={`w-full flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-colors group ${isRtl ? 'flex-row-reverse' : ''}`}
                                        >
                                            <div className={`flex items-center gap-4 ${isRtl ? 'flex-row-reverse' : ''}`}>
                                                <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                                                    <cmd.icon className="w-5 h-5" />
                                                </div>
                                                <div className="text-left">
                                                    <p className="font-bold text-slate-800">{cmd.title}</p>
                                                    <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black mt-0.5">{cmd.category}</p>
                                                </div>
                                            </div>
                                            <ArrowRight className={`w-5 h-5 text-slate-300 group-hover:text-indigo-500 transition-all group-hover:translate-x-1 ${isRtl ? 'rotate-180 group-hover:-translate-x-1' : ''}`} />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Footer Hints */}
                        <div className="bg-slate-50 border-t border-slate-100 p-4 flex items-center justify-between text-xs font-medium text-slate-500">
                            <div className="flex items-center gap-2">
                                <span className="bg-white px-2 py-1 rounded border border-slate-200">↑↓</span> to navigate
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="bg-white px-2 py-1 rounded border border-slate-200">↵</span> to select
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default CommandPalette;
