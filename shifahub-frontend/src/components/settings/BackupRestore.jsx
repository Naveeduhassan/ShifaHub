import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Database,
    RotateCcw,
    AlertTriangle,
    FileJson,
    Clock,
    Download,
    CheckCircle2,
    XCircle,
    Info,
    Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const BackupRestore = ({ isRtl }) => {
    const queryClient = useQueryClient();
    const [showConfirm, setShowConfirm] = useState(false);
    const [selectedBackup, setSelectedBackup] = useState(null);
    const [confirmText, setConfirmText] = useState('');

    // 1. Fetch Backups
    const { data: backupsData, isLoading, refetch } = useQuery({
        queryKey: ['backups'],
        queryFn: async () => {
            const res = await api.get('/backups');
            return res.data;
        }
    });

    // 2. Create Manual Backup Mutation
    const createBackupMutation = useMutation({
        mutationFn: () => api.post('/backups/create'),
        onSuccess: (data) => {
            toast.success(data.data.msg || 'Backup created successfully!');
            refetch();
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Failed to create backup');
        }
    });

    // 3. Restore Mutation
    const restoreMutation = useMutation({
        mutationFn: (fileName) => api.post('/backups/restore', { fileName }),
        onSuccess: (data) => {
            toast.success(data.data.msg);
            setTimeout(() => window.location.reload(), 1500);
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Restoration failed');
            setShowConfirm(false);
        }
    });

    const handleOpenRestore = (backup) => {
        setSelectedBackup(backup);
        setConfirmText('');
        setShowConfirm(true);
    };

    const handleConfirmRestore = () => {
        if (confirmText !== 'RESTORE') return;
        restoreMutation.mutate(selectedBackup.fileName);
    };

    const handleDownload = (fileName) => {
        window.open(`${api.defaults.baseURL}/backups/download/${fileName}`, '_blank');
    };

    const formatSize = (bytes) => {
        const kb = bytes / 1024;
        return kb < 1024 ? `${kb.toFixed(1)} KB` : `${(kb / 1024).toFixed(1)} MB`;
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleString(isRtl ? 'ur-PK' : 'en-US', {
            dateStyle: 'medium',
            timeStyle: 'short'
        });
    };

    return (
        <div className="space-y-8">
            {/* Warning Header */}
            <div className={`p-6 rounded-[2rem] bg-amber-50 border border-amber-100 flex items-start gap-4 ${isRtl ? 'flex-row-reverse' : ''}`}>
                <div className="p-3 bg-amber-500 rounded-2xl text-white">
                    <AlertTriangle className="w-6 h-6" />
                </div>
                <div className={`space-y-1 ${isRtl ? 'text-right' : ''}`}>
                    <h3 className="text-lg font-black text-amber-900">
                        {isRtl ? 'ڈیٹا کی بحالی (Restore)' : 'System Data Restoration'}
                    </h3>
                    <p className="text-amber-700/80 font-bold text-sm leading-relaxed">
                        {isRtl ? 'ڈیٹا بحال کرنے سے موجودہ تمام ڈیٹا ڈیلیٹ ہو جائے گا اور پرانا بیک اپ والا ڈیٹا واپس آ جائے گا۔ براہ کرم سوچ سمجھ کر استعمال کریں۔'
                            : 'Restoring a backup will permanently delete all current data and replace it with the selected backup version. Proceed with extreme caution.'}
                    </p>
                </div>
            </div>

            {/* Create Manual Backup Button */}
            <div className="flex justify-end">
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => createBackupMutation.mutate()}
                    disabled={createBackupMutation.isPending}
                    className="bg-shifa-blue text-white px-6 py-3 rounded-2xl font-black text-sm shadow-xl shadow-shifa-blue/20 flex items-center gap-2 hover:bg-shifa-blue-dark transition-all disabled:opacity-70"
                >
                    {createBackupMutation.isPending ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                        <Plus className="w-4 h-4" />
                    )}
                    {isRtl ? 'نیا بیک اپ بنائیں' : 'Create Backup Now'}
                </motion.button>
            </div>

            {/* Backup List */}
            <div className="space-y-4">
                <div className={`flex items-center justify-between mb-2 ${isRtl ? 'flex-row-reverse' : ''}`}>
                    <h4 className="text-sm font-black text-slate-500 uppercase tracking-widest px-2">
                        {isRtl ? 'دستیاب بیک اپس' : 'Available Backups'}
                    </h4>
                    <button
                        onClick={() => refetch()}
                        className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-shifa-blue"
                    >
                        <RotateCcw className="w-4 h-4" />
                    </button>
                </div>

                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <div className="w-8 h-8 border-4 border-shifa-blue border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : backupsData?.backups?.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-100 rounded-[2rem] p-12 text-center">
                        <Database className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-500 font-bold">
                            {isRtl ? 'کوئی بیک اپ نہیں ملا' : 'No backups found yet.'}
                        </p>
                        <p className="text-slate-400 text-xs mt-1">
                            {isRtl ? 'پہلا بیک اپ اگلے اتوار کو خود بخود بن جائے گا۔' : 'Create a manual backup or wait for the automated weekly backup this Sunday.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4">
                        {backupsData.backups.map((backup) => (
                            <div
                                key={backup.fileName}
                                className={`bg-white border border-slate-100 p-5 rounded-3xl flex items-center justify-between hover:border-shifa-blue/30 transition-all group shadow-sm hover:shadow-md ${isRtl ? 'flex-row-reverse' : ''}`}
                            >
                                <div className={`flex items-center gap-4 ${isRtl ? 'flex-row-reverse' : ''}`}>
                                    <div className="p-3 bg-slate-50 rounded-2xl group-hover:bg-blue-50 transition-colors">
                                        <FileJson className="w-6 h-6 text-slate-400 group-hover:text-shifa-blue" />
                                    </div>
                                    <div className={isRtl ? 'text-right' : ''}>
                                        <h5 className="font-black text-slate-800 text-sm">
                                            {formatDate(backup.createdAt)}
                                        </h5>
                                        <div className={`flex items-center gap-2 mt-1 ${isRtl ? 'flex-row-reverse' : ''}`}>
                                            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-black uppercase">
                                                {formatSize(backup.size)}
                                            </span>
                                            <span className="text-[10px] text-slate-400 font-bold">
                                                {backup.fileName.includes('manual') ? (isRtl ? '(دستی)' : '(Manual)') : (isRtl ? '(خودکار)' : '(Auto)')}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className={`flex gap-2 ${isRtl ? 'flex-row-reverse' : ''}`}>
                                    <button
                                        onClick={() => handleDownload(backup.fileName)}
                                        className="p-3 bg-slate-50 text-slate-600 rounded-2xl hover:bg-slate-100 transition-all shadow-sm flex items-center gap-2 font-black text-xs px-4"
                                        title={isRtl ? 'ڈاؤن لوڈ کریں' : 'Download'}
                                    >
                                        <Download className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => handleOpenRestore(backup)}
                                        className="p-3 bg-red-50 text-red-500 rounded-2xl hover:bg-red-500 hover:text-white transition-all shadow-sm flex items-center gap-2 font-black text-xs px-4"
                                    >
                                        <RotateCcw className="w-4 h-4" />
                                        {isRtl ? 'بحال کریں' : 'Restore'}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Restore Confirmation Modal */}
            <AnimatePresence>
                {showConfirm && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white rounded-[3rem] w-full max-w-md p-10 shadow-2xl space-y-8"
                        >
                            <div className="text-center space-y-4">
                                <div className="p-4 bg-red-50 text-red-500 rounded-full w-20 h-20 mx-auto flex items-center justify-center">
                                    <AlertTriangle className="w-10 h-10" />
                                </div>
                                <div className="space-y-2">
                                    <h2 className={`text-2xl font-black text-slate-900 ${isRtl ? 'font-urdu' : ''}`}>
                                        {isRtl ? 'کیا آپ واقعی بحال کرنا چاہتے ہیں؟' : 'Are you absolutely sure?'}
                                    </h2>
                                    <p className={`text-slate-500 font-bold text-sm ${isRtl ? 'font-urdu' : ''}`}>
                                        {isRtl ? 'اس عمل سے آپ کا موجودہ تمام ڈیٹا ضائع ہو جائے گا اور بیک اپ والا ڈیٹا واپس آ جائے گا۔ یہ عمل واپس نہیں کیا جا سکتا۔'
                                            : 'This action is irreversible. It will overwrite all current medicines, sales, and records with the data from this backup.'}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className={`text-[10px] font-black text-slate-400 uppercase tracking-widest block text-center ${isRtl ? 'font-urdu' : ''}`}>
                                    {isRtl ? 'تصدیق کے لیے "RESTORE" لکھیں' : 'Type "RESTORE" to confirm'}
                                </label>
                                <input
                                    type="text"
                                    value={confirmText}
                                    onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
                                    className="w-full text-center py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-slate-800 focus:bg-white focus:border-red-500/30 focus:outline-none transition-all font-black tracking-[0.2em]"
                                    placeholder="RESTORE"
                                />
                            </div>

                            <div className="flex gap-4 pt-2">
                                <button
                                    onClick={() => setShowConfirm(false)}
                                    className={`flex-1 py-4 rounded-2xl font-black text-slate-500 bg-slate-50 hover:bg-slate-100 transition-all ${isRtl ? 'font-urdu' : ''}`}
                                >
                                    {isRtl ? 'منسوخ کریں' : 'Cancel'}
                                </button>
                                <button
                                    disabled={confirmText !== 'RESTORE' || restoreMutation.isPending}
                                    onClick={handleConfirmRestore}
                                    className={`flex-1 py-4 rounded-2xl font-black text-white bg-red-500 hover:bg-red-600 shadow-xl shadow-red-500/20 transition-all disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2 ${isRtl ? 'font-urdu' : ''}`}
                                >
                                    {restoreMutation.isPending ? (
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <RotateCcw className="w-4 h-4" />
                                    )}
                                    {isRtl ? 'بحال کر دیں' : 'Proceed Restore'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default BackupRestore;
