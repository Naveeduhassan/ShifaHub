import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Save, AlertCircle, CheckCircle2, FileText, Shield, CreditCard, Activity, Eye, Edit3 } from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const LegalManager = () => {
    const queryClient = useQueryClient();
    const [selectedType, setSelectedType] = useState('terms');
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [isPreviewMode, setIsPreviewMode] = useState(false);

    const { data: policy, isLoading } = useQuery({
        queryKey: ['policy-admin', selectedType],
        queryFn: async () => {
            try {
                const res = await api.get(`/super-admin/legal/${selectedType}`);
                setTitle(res.data.title);
                setContent(res.data.content);
                return res.data;
            } catch (err) {
                // Return default if not found
                setTitle(selectedType.toUpperCase());
                setContent('Enter policy content here...');
                return null;
            }
        }
    });

    const updateMutation = useMutation({
        mutationFn: (data) => api.put('/super-admin/legal', { type: selectedType, ...data }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['policy-admin', selectedType] });
            toast.success('Policy updated successfully!');
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Failed to update policy');
        }
    });

    const handleSave = () => {
        if (!title || !content) {
            toast.error('Title and Content are required');
            return;
        }
        updateMutation.mutate({ title, content });
    };

    const policyTabs = [
        { id: 'terms', label: 'Terms', icon: FileText },
        { id: 'privacy', label: 'Privacy', icon: Shield },
        { id: 'refund', label: 'Refund', icon: CreditCard },
        { id: 'sla', label: 'SLA', icon: Activity },
    ];

    if (isLoading) return <div className="p-12 text-center text-slate-400 font-bold">Loading Editor...</div>;

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Legal CMS</h1>
                    <p className="text-slate-500 font-medium mt-1">Manage platform policies and official agreements.</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setIsPreviewMode(!isPreviewMode)}
                        className={`px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 transition-all ${isPreviewMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
                    >
                        {isPreviewMode ? <Edit3 className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        {isPreviewMode ? 'Edit Mode' : 'Live Preview'}
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={updateMutation.isPending}
                        className="px-8 py-3 bg-shifa-blue text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-xl shadow-shifa-blue/20 hover:scale-105 transition-all disabled:opacity-50"
                    >
                        {updateMutation.isPending ? 'Saving...' : <><Save className="w-4 h-4" /> Save Changes</>}
                    </button>
                </div>
            </div>

            {/* Policy Tabs */}
            <div className="flex flex-wrap gap-2">
                {policyTabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setSelectedType(tab.id)}
                        className={`px-6 py-4 rounded-2xl font-black flex items-center gap-3 transition-all ${selectedType === tab.id ? 'bg-slate-900 text-white shadow-lg' : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-100'}`}
                    >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-8">
                <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden min-h-[600px] flex flex-col">
                    <div className="p-8 border-b border-slate-100">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block px-1">Policy Title</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full text-2xl font-black text-slate-900 focus:outline-none placeholder:text-slate-200"
                            placeholder="e.g. Terms of Service"
                            disabled={isPreviewMode}
                        />
                    </div>

                    <div className="flex-1 flex flex-col p-8">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block px-1">
                            {isPreviewMode ? 'Real-time Preview' : 'Content (HTML Supported)'}
                        </label>

                        {isPreviewMode ? (
                            <div
                                className="prose prose-slate max-w-none flex-1 overflow-auto bg-slate-50/50 p-8 rounded-3xl"
                                dangerouslySetInnerHTML={{ __html: content }}
                            />
                        ) : (
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                className="w-full flex-1 font-mono text-sm bg-slate-50 border-0 rounded-3xl p-8 focus:ring-0 resize-none text-slate-700"
                                placeholder="<h3>Heading</h3><p>Text...</p>"
                            />
                        )}
                    </div>

                    <div className="p-6 bg-slate-50/80 border-t border-slate-100 flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest px-10">
                        <AlertCircle className="w-4 h-4" />
                        Changes will be published globally to all pharmacies and the public website immediately after saving.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LegalManager;
