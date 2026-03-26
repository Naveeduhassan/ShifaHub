import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, X, ExternalLink, BookOpen } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../../utils/axios';
import { useTranslation } from 'react-i18next';

const ContextualHelp = ({ articleId, title }) => {
    const [isOpen, setIsOpen] = useState(false);
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    const { data: article, isLoading } = useQuery({
        queryKey: ['help-article', articleId],
        queryFn: async () => {
            const res = await api.get(`/help/articles`);
            // Find specific article by title or some slug if ID is not direct
            // For now, let's assume articleId is a string we match against titles or slugs
            return res.data.find(a => a.title.en === articleId || a._id === articleId);
        },
        enabled: isOpen
    });

    return (
        <>
            <button
                onClick={() => setIsOpen(true)}
                className="p-1.5 text-slate-400 hover:text-shifa-blue hover:bg-shifa-blue/5 rounded-lg transition-all"
                title="Need help?"
            >
                <HelpCircle className="w-5 h-5" />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[110] flex justify-end bg-slate-900/20 backdrop-blur-[2px]"
                        onClick={() => setIsOpen(false)}
                    >
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="bg-white w-full max-w-md h-full shadow-2xl p-8 flex flex-col overflow-hidden"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between mb-8">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-blue-50 text-shifa-blue rounded-xl">
                                        <BookOpen className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-xl font-black text-slate-900 tracking-tight">Help Guide</h3>
                                </div>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                                >
                                    <X className="w-5 h-5 text-slate-400" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto space-y-6 scrollbar-hide">
                                {isLoading ? (
                                    <div className="space-y-4">
                                        <div className="h-8 bg-slate-100 rounded-lg animate-pulse w-3/4" />
                                        <div className="h-32 bg-slate-50 rounded-2xl animate-pulse" />
                                    </div>
                                ) : article ? (
                                    <div className={`space-y-6 ${isRtl ? 'font-urdu' : ''}`}>
                                        <h2 className="text-2xl font-black text-slate-900">
                                            {article.title[isRtl ? 'ur' : 'en']}
                                        </h2>
                                        <div className="prose prose-slate prose-sm font-medium text-slate-600 leading-relaxed">
                                            {article.content[isRtl ? 'ur' : 'en']}
                                        </div>

                                        <div className="pt-6 border-t border-slate-100">
                                            <a
                                                href="/help"
                                                className="flex items-center justify-center gap-2 w-full py-4 bg-slate-50 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-all border border-slate-100"
                                            >
                                                Visit Help Center
                                                <ExternalLink className="w-4 h-4" />
                                            </a>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-20 space-y-4">
                                        <p className="text-slate-400 font-bold italic">This help topic is unavailable.</p>
                                    </div>
                                )}
                            </div>

                            {/* Footer */}
                            <div className="mt-8 pt-8 border-t border-slate-50 text-center">
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                                    ShifaHub Support Team
                                </p>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default ContextualHelp;
