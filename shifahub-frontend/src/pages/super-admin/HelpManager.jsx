import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    BookOpen,
    Plus,
    Edit2,
    Trash2,
    Search,
    HelpCircle,
    CheckCircle,
    XCircle,
    Save,
    Layout,
    Globe,
    Languages
} from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const HelpManager = () => {
    const queryClient = useQueryClient();
    const [searchQuery, setSearchQuery] = useState('');
    const [activeType, setActiveType] = useState('articles'); // 'articles' or 'faqs'
    const [editingItem, setEditingItem] = useState(null);
    const [showModal, setShowModal] = useState(false);

    // Queries
    const { data: articles, isLoading: articlesLoading } = useQuery({
        queryKey: ['admin-help-articles'],
        queryFn: async () => {
            const res = await api.get('/help/admin/articles');
            return res.data;
        }
    });

    const { data: faqs, isLoading: faqsLoading } = useQuery({
        queryKey: ['admin-faqs'],
        queryFn: async () => {
            const res = await api.get('/help/faqs'); // Using public for now, can extend if needed
            return res.data;
        }
    });

    // Mutations
    const articleMutation = useMutation({
        mutationFn: (data) => data._id ? api.put(`/help/articles/${data._id}`, data) : api.post('/help/articles', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-help-articles']);
            toast.success('Article saved successfully');
            setShowModal(false);
            setEditingItem(null);
        }
    });

    const faqMutation = useMutation({
        mutationFn: (data) => data._id ? api.put(`/help/faqs/${data._id}`, data) : api.post('/help/faqs', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['admin-faqs']);
            toast.success('FAQ saved successfully');
            setShowModal(false);
            setEditingItem(null);
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (item) => activeType === 'articles' ? api.delete(`/help/articles/${item._id}`) : api.delete(`/help/faqs/${item._id}`),
        onSuccess: () => {
            queryClient.invalidateQueries(activeType === 'articles' ? ['admin-help-articles'] : ['admin-faqs']);
            toast.success('Item deleted');
        }
    });

    const handleEdit = (item) => {
        setEditingItem(item);
        setShowModal(true);
    };

    const handleCreate = () => {
        setEditingItem(activeType === 'articles' ? {
            title: { en: '', ur: '' },
            content: { en: '', ur: '' },
            category: 'general',
            audience: 'all',
            isPublished: true
        } : {
            question: { en: '', ur: '' },
            answer: { en: '', ur: '' },
            category: 'general',
            isPublished: true
        });
        setShowModal(true);
    };

    const saveItem = (e) => {
        e.preventDefault();
        if (activeType === 'articles') articleMutation.mutate(editingItem);
        else faqMutation.mutate(editingItem);
    };

    return (
        <div className="space-y-8 pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <BookOpen className="w-10 h-10 text-shifa-blue" />
                        Knowledge Base CMS
                    </h1>
                    <p className="text-slate-500 font-medium mt-1">
                        Manage help articles, platform guides, and FAQs.
                    </p>
                </div>
                <button
                    onClick={handleCreate}
                    className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10"
                >
                    <Plus className="w-5 h-5" />
                    NEW {activeType === 'articles' ? 'ARTICLE' : 'FAQ'}
                </button>
            </div>

            {/* Toggle Tabs */}
            <div className="flex bg-slate-100 p-1.5 rounded-2xl w-fit">
                <button
                    onClick={() => setActiveType('articles')}
                    className={`px-8 py-3 rounded-xl font-black text-sm transition-all ${activeType === 'articles' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    Help Articles
                </button>
                <button
                    onClick={() => setActiveType('faqs')}
                    className={`px-8 py-3 rounded-xl font-black text-sm transition-all ${activeType === 'faqs' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    FAQs
                </button>
            </div>

            {/* Content List */}
            <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-8 border-b border-slate-50 flex items-center gap-4">
                    <Search className="w-5 h-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder={`Search ${activeType}...`}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="flex-1 bg-transparent border-none font-bold text-slate-700 outline-none"
                    />
                </div>

                <div className="divide-y divide-slate-50">
                    {(activeType === 'articles' ? articles : faqs)?.map((item) => (
                        <div key={item._id} className="p-8 flex items-center justify-between group hover:bg-slate-50/50 transition-all">
                            <div className="space-y-1">
                                <h3 className="font-black text-slate-800 text-lg">
                                    {activeType === 'articles' ? item.title.en : item.question.en}
                                </h3>
                                <div className="flex items-center gap-4">
                                    <span className="text-[10px] font-black text-shifa-blue bg-blue-50 px-2 py-0.5 rounded-full uppercase tracking-widest">
                                        {item.category}
                                    </span>
                                    {activeType === 'articles' && (
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                            Audience: {item.audience}
                                        </span>
                                    )}
                                    <div className="flex items-center gap-1">
                                        {item.isPublished ? <CheckCircle className="w-3 h-3 text-emerald-500" /> : <XCircle className="w-3 h-3 text-rose-500" />}
                                        <span className={`text-[10px] font-black uppercase tracking-widest ${item.isPublished ? 'text-emerald-500' : 'text-rose-500'}`}>
                                            {item.isPublished ? 'Published' : 'Draft'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                                <button
                                    onClick={() => handleEdit(item)}
                                    className="p-3 bg-white border border-slate-100 rounded-xl text-slate-600 hover:text-shifa-blue hover:border-shifa-blue/20 transition-all"
                                >
                                    <Edit2 className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={() => deleteMutation.mutate(item)}
                                    className="p-3 bg-white border border-slate-100 rounded-xl text-slate-600 hover:text-rose-500 hover:border-rose-500/20 transition-all"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    ))}
                    {((activeType === 'articles' ? articles : faqs)?.length === 0) && (
                        <div className="p-12 text-center text-slate-400 font-bold italic">
                            No {activeType} found. Create one to get started!
                        </div>
                    )}
                </div>
            </div>

            {/* Editor Modal */}
            <AnimatePresence>
                {showModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowModal(false)}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative w-full max-w-4xl max-h-[90vh] bg-white rounded-[3rem] shadow-2xl overflow-hidden flex flex-col"
                        >
                            <form onSubmit={saveItem} className="h-full flex flex-col">
                                <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-shifa-blue/10 text-shifa-blue rounded-2xl flex items-center justify-center">
                                            <Edit2 className="w-6 h-6" />
                                        </div>
                                        <h2 className="text-2xl font-black text-slate-900">
                                            {editingItem?._id ? 'Edit' : 'Create'} {activeType === 'articles' ? 'Article' : 'FAQ'}
                                        </h2>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowModal(false)}
                                        className="p-3 bg-slate-100 text-slate-400 rounded-2xl hover:text-slate-600 transition-all"
                                    >
                                        <XCircle className="w-6 h-6" />
                                    </button>
                                </div>

                                <div className="flex-1 overflow-y-auto p-8 space-y-8">
                                    {/* Bilingual Fields */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-6">
                                            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                                <Globe className="w-4 h-4" />
                                                English Content
                                            </h3>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-slate-400 ml-1">TITLE / QUESTION (EN)</label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={activeType === 'articles' ? editingItem.title.en : editingItem.question.en}
                                                    onChange={(e) => setEditingItem({
                                                        ...editingItem,
                                                        [activeType === 'articles' ? 'title' : 'question']: { ...editingItem[activeType === 'articles' ? 'title' : 'question'], en: e.target.value }
                                                    })}
                                                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-slate-400 ml-1">BODY (EN)</label>
                                                <textarea
                                                    required
                                                    value={activeType === 'articles' ? editingItem.content.en : editingItem.answer.en}
                                                    onChange={(e) => setEditingItem({
                                                        ...editingItem,
                                                        [activeType === 'articles' ? 'content' : 'answer']: { ...editingItem[activeType === 'articles' ? 'content' : 'answer'], en: e.target.value }
                                                    })}
                                                    className="w-full bg-slate-50 border border-slate-100 rounded-[2rem] px-6 py-6 text-sm font-bold min-h-[200px]"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-6">
                                            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                                <Languages className="w-4 h-4" />
                                                Urdu Content
                                            </h3>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-slate-400 ml-1">TITLE / QUESTION (UR)</label>
                                                <input
                                                    type="text"
                                                    required
                                                    dir="rtl"
                                                    value={activeType === 'articles' ? editingItem.title.ur : editingItem.question.ur}
                                                    onChange={(e) => setEditingItem({
                                                        ...editingItem,
                                                        [activeType === 'articles' ? 'title' : 'question']: { ...editingItem[activeType === 'articles' ? 'title' : 'question'], ur: e.target.value }
                                                    })}
                                                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold font-urdu"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-slate-400 ml-1">BODY (UR)</label>
                                                <textarea
                                                    required
                                                    dir="rtl"
                                                    value={activeType === 'articles' ? editingItem.content.ur : editingItem.answer.ur}
                                                    onChange={(e) => setEditingItem({
                                                        ...editingItem,
                                                        [activeType === 'articles' ? 'content' : 'answer']: { ...editingItem[activeType === 'articles' ? 'content' : 'answer'], ur: e.target.value }
                                                    })}
                                                    className="w-full bg-slate-50 border border-slate-100 rounded-[2rem] px-6 py-6 text-sm font-bold font-urdu min-h-[200px]"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Meta Fields */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-slate-100">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Category</label>
                                            <select
                                                value={editingItem.category}
                                                onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                                                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold"
                                            >
                                                <option value="general">General</option>
                                                <option value="billing">Billing</option>
                                                <option value="inventory">Inventory</option>
                                                <option value="security">Security</option>
                                                <option value="technical">Technical</option>
                                            </select>
                                        </div>
                                        {activeType === 'articles' && (
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Audience</label>
                                                <select
                                                    value={editingItem.audience}
                                                    onChange={(e) => setEditingItem({ ...editingItem, audience: e.target.value })}
                                                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold"
                                                >
                                                    <option value="all">All</option>
                                                    <option value="owner">Store Owners</option>
                                                    <option value="staff">Staff</option>
                                                </select>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-4 mt-8">
                                            <button
                                                type="button"
                                                onClick={() => setEditingItem({ ...editingItem, isPublished: !editingItem.isPublished })}
                                                className={`flex-1 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${editingItem.isPublished ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-100 text-slate-500'}`}
                                            >
                                                {editingItem.isPublished ? 'Published' : 'Draft Mode'}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setShowModal(false)}
                                        className="px-8 py-4 text-slate-500 font-black text-sm hover:text-slate-700"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-12 py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:scale-105 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-2"
                                    >
                                        <Save className="w-5 h-5" />
                                        Save Changes
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default HelpManager;
