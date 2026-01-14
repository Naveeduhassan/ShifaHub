import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Mail,
    Phone,
    Calendar,
    Trash2,
    Reply,
    Search,
    Filter,
    MessageSquare,
    CheckCircle2,
    Clock,
    ChevronRight,
    X,
    Send
} from 'lucide-react';
import api from '../../utils/axios';

const ContactMessages = () => {
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [selectedMessage, setSelectedMessage] = useState(null);
    const [replyText, setReplyText] = useState('');
    const [isReplying, setIsReplying] = useState(false);

    const { isLoading, error, data: messages = [] } = useQuery({
        queryKey: ['contactMessages'],
        queryFn: async () => {
            const res = await api.get('/super-admin/contacts');
            return res.data;
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/super-admin/contacts/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['contactMessages'] });
        }
    });

    const replyMutation = useMutation({
        mutationFn: ({ id, replyText }) => api.put(`/super-admin/contacts/${id}/reply`, { replyText }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['contactMessages'] });
            setIsReplying(false);
            setReplyText('');
            setSelectedMessage(null);
        }
    });

    const filteredMessages = messages.filter(m => {
        const matchesSearch =
            m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            m.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            m.subject.toLowerCase().includes(searchTerm.toLowerCase());

        if (filterStatus === 'all') return matchesSearch;
        return matchesSearch && m.status === filterStatus;
    });

    const handleReply = () => {
        if (!replyText.trim()) return;
        replyMutation.mutate({ id: selectedMessage._id, replyText });
    };

    if (isLoading) return <div className="p-10 text-center">Loading messages...</div>;

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Support Inbox</h1>
                    <p className="text-slate-500 font-medium">Respond to inquiries and feedback from users.</p>
                </div>
            </div>

            <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by name, email or subject..."
                        className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-shifa-blue/5 outline-none transition-all font-medium"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex items-center gap-2 bg-white p-2 border border-slate-200 rounded-2xl shadow-sm">
                    {['all', 'pending', 'replied'].map(status => (
                        <button
                            key={status}
                            onClick={() => setFilterStatus(status)}
                            className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${filterStatus === status ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {filteredMessages.map(msg => (
                    <motion.div
                        layout
                        key={msg._id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`bg-white border ${msg.status === 'pending' ? 'border-l-4 border-l-shifa-blue border-slate-200' : 'border-slate-100'} rounded-[2rem] p-6 hover:shadow-xl hover:shadow-slate-200/50 transition-all cursor-pointer group`}
                        onClick={() => setSelectedMessage(msg)}
                    >
                        <div className="flex items-start justify-between">
                            <div className="flex items-start gap-4 text-left">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-black ${msg.status === 'pending' ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-400'}`}>
                                    {msg.name.charAt(0)}
                                </div>
                                <div className="text-left">
                                    <div className="flex items-center gap-2 mb-1">
                                        <h3 className="font-black text-slate-900">{msg.name}</h3>
                                        <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${msg.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                            {msg.status}
                                        </span>
                                    </div>
                                    <p className="text-sm font-bold text-slate-400 flex items-center gap-4">
                                        <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{msg.email}</span>
                                        {msg.phone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{msg.phone}</span>}
                                        <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{new Date(msg.createdAt).toLocaleDateString()}</span>
                                    </p>
                                    <p className="mt-3 text-slate-700 font-bold bg-slate-50/50 p-4 rounded-2xl border border-slate-100 group-hover:bg-shifa-blue/5 group-hover:border-shifa-blue/10 transition-colors">
                                        <span className="text-shifa-blue/50 mr-2">Subject:</span> {msg.subject}
                                    </p>
                                </div>
                            </div>
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                    onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(msg._id); }}
                                    className="p-3 bg-white shadow-lg text-slate-400 hover:text-rose-600 rounded-xl border border-slate-100 hover:scale-110 transition-all"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                                <button className="p-3 bg-slate-900 text-white rounded-xl hover:scale-110 transition-all shadow-lg">
                                    <ChevronRight className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </motion.div>
                ))}

                {filteredMessages.length === 0 && (
                    <div className="py-20 text-center bg-white rounded-[3rem] border border-slate-100">
                        <MessageSquare className="w-16 h-16 text-slate-100 mx-auto mb-4" />
                        <p className="text-slate-400 font-bold">No messages found in this category.</p>
                    </div>
                )}
            </div>

            {/* View/Reply Modal */}
            <AnimatePresence>
                {selectedMessage && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedMessage(null)}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
                        >
                            <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-shifa-gradient rounded-2xl flex items-center justify-center text-white">
                                        <MessageSquare className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-900">Message from {selectedMessage.name}</h2>
                                        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">{selectedMessage.subject}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setSelectedMessage(null)}
                                    className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                                >
                                    <X className="w-6 h-6 text-slate-400" />
                                </button>
                            </div>

                            <div className="p-8 overflow-y-auto space-y-8 text-left">
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Email Address</p>
                                            <p className="font-bold text-slate-900">{selectedMessage.email}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phone Number</p>
                                            <p className="font-bold text-slate-900">{selectedMessage.phone || 'Not provided'}</p>
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Message</p>
                                        <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 text-slate-700 font-medium leading-relaxed">
                                            {selectedMessage.message}
                                        </div>
                                    </div>
                                </div>

                                {selectedMessage.status === 'replied' ? (
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-2 text-shifa-green">
                                            <CheckCircle2 className="w-5 h-5" />
                                            <span className="font-black text-xs uppercase tracking-widest">Admin Replied</span>
                                        </div>
                                        <div className="p-6 bg-shifa-green/5 rounded-2xl border border-shifa-green/10 text-slate-700 font-medium leading-relaxed italic">
                                            {selectedMessage.replyText}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {!isReplying ? (
                                            <button
                                                onClick={() => setIsReplying(true)}
                                                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10"
                                            >
                                                <Reply className="w-5 h-5" />
                                                Reply to User
                                            </button>
                                        ) : (
                                            <div className="space-y-6 bg-slate-50 p-8 rounded-[2rem] border border-slate-200">
                                                <div className="space-y-4">
                                                    <div className="flex items-center gap-3 pb-3 border-b border-slate-200 text-xs font-black uppercase tracking-widest text-slate-400">
                                                        <span className="w-12">To:</span>
                                                        <span className="text-slate-900 lowercase">{selectedMessage.email}</span>
                                                    </div>
                                                    <div className="flex items-center gap-3 pb-3 border-b border-slate-200 text-xs font-black uppercase tracking-widest text-slate-400">
                                                        <span className="w-12">From:</span>
                                                        <span className="text-shifa-blue">support@shifahub.pk</span>
                                                    </div>
                                                    <div className="flex items-center gap-3 pb-3 border-b border-slate-200 text-xs font-black uppercase tracking-widest text-slate-400">
                                                        <span className="w-12">Subject:</span>
                                                        <span className="text-slate-900">Re: {selectedMessage.subject}</span>
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                    <textarea
                                                        rows="6"
                                                        value={replyText}
                                                        onChange={(e) => setReplyText(e.target.value)}
                                                        className="w-full p-0 bg-transparent border-none focus:ring-0 outline-none transition-all font-medium resize-none text-slate-900 placeholder:text-slate-400"
                                                        placeholder="Write your email reply here..."
                                                        autoFocus
                                                    />
                                                </div>

                                                <div className="flex gap-3 pt-4">
                                                    <button
                                                        onClick={() => { setIsReplying(false); setReplyText(''); }}
                                                        className="px-6 py-4 bg-white text-slate-600 border border-slate-200 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all"
                                                    >
                                                        Discard
                                                    </button>
                                                    <button
                                                        onClick={handleReply}
                                                        disabled={replyMutation.isLoading || !replyText.trim()}
                                                        className="flex-1 py-4 bg-shifa-gradient text-white rounded-2xl font-black flex items-center justify-center gap-2 hover:shadow-xl hover:shadow-shifa-blue/20 transition-all disabled:opacity-50"
                                                    >
                                                        {replyMutation.isLoading ? (
                                                            <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                                                        ) : (
                                                            <>
                                                                <Send className="w-5 h-5" />
                                                                <span className="uppercase tracking-widest text-xs">Send Email Reply</span>
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ContactMessages;
