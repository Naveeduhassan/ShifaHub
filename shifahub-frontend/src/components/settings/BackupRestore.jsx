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
    Plus,
    RefreshCw,
    Settings,
    Tag,
    Bell,
    Trash2,
    Upload,
    TrendingUp,
    ShieldCheck,
    ShieldAlert,
    GitCompare,
    FileUp,
    X,
    Package,
    ShoppingBag,
    Users,
    Wallet,
    Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell
} from 'recharts';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const BackupRestore = ({ isRtl }) => {
    const [restoreStep, setRestoreStep] = useState('idle'); // idle, snapshot, restoring, success
    const [backupLabel, setBackupLabel] = useState('');
    const [showSettings, setShowSettings] = useState(false);

    // Missing States that might be needed by the existing JSX logic
    const [showConfirm, setShowConfirm] = useState(false);
    const [selectedBackup, setSelectedBackup] = useState(null);
    const [confirmText, setConfirmText] = useState('');
    const [isCompareMode, setIsCompareMode] = useState(false);
    const [isUploadMode, setIsUploadMode] = useState(false);
    const [selectedUploadFile, setSelectedUploadFile] = useState(null);
    const [verificationStatus, setVerificationStatus] = useState({});
    const [comparisonSelection, setComparisonSelection] = useState([]);
    const [comparisonResult, setComparisonResult] = useState(null);

    // 1. Fetch Backups
    const { data: backupsData, isLoading, refetch } = useQuery({
        queryKey: ['backups'],
        queryFn: async () => {
            const res = await api.get('/backups');
            return res.data;
        }
    });

    // 1.1 Fetch Store Settings (for frequency/notifications)
    const { data: storeData, refetch: refetchStore } = useQuery({
        queryKey: ['store-me'],
        queryFn: async () => {
            const res = await api.get('/store/me');
            return res.data;
        }
    });

    // Success Sound Function
    const playSuccessSound = () => {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3');
        audio.volume = 0.4;
        audio.play().catch(e => console.log('Audio play failed:', e));
    };

    // 2. Create Manual Backup Mutation
    const createBackupMutation = useMutation({
        mutationFn: (label) => api.post('/backups/create', { label }),
        onSuccess: (data) => {
            playSuccessSound();
            toast.success(data.data.msg || 'Backup created successfully!');
            setBackupLabel('');
            refetch();
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Failed to create backup');
        }
    });

    // 2.1 Update Settings Mutation
    const updateSettingsMutation = useMutation({
        mutationFn: (settings) => api.put('/store/me', { backupSettings: settings }),
        onSuccess: () => {
            toast.success('Backup settings updated');
            refetchStore();
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Failed to update settings');
        }
    });

    // 3. Restore Mutation
    const restoreMutation = useMutation({
        mutationFn: (fileName) => api.post('/backups/restore', { fileName }),
        onSuccess: (data) => {
            setRestoreStep('success');
            playSuccessSound();
            toast.success(data.data.msg);
            setTimeout(() => window.location.reload(), 2000);
        },
        onError: (err) => {
            setRestoreStep('idle');
            toast.error(err.response?.data?.msg || 'Restoration failed');
            setShowConfirm(false);
        }
    });

    // 3.1 Delete Mutation
    const deleteMutation = useMutation({
        mutationFn: (fileName) => api.delete(`/backups/${fileName}`),
        onSuccess: (data) => {
            toast.success(data.data.msg || 'Backup deleted');
            refetch();
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Failed to delete backup');
        }
    });

    const handleDelete = (fileName) => {
        if (window.confirm(isRtl ? 'کیا آپ واقعی اس بیک اپ کو حذف کرنا چاہتے ہیں؟' : 'Are you sure you want to delete this backup?')) {
            deleteMutation.mutate(fileName);
        }
    };

    // 3.2 Upload Mutation
    const uploadMutation = useMutation({
        mutationFn: (formData) => api.post('/backups/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        }),
        onSuccess: (data) => {
            toast.success(data.data.msg);
            setIsUploadMode(false);
            setSelectedUploadFile(null);
            refetch();
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Upload failed');
        }
    });

    // 3.3 Verify Integrity Mutation
    const verifyMutation = useMutation({
        mutationFn: (fileName) => api.get(`/backups/verify/${fileName}`),
        onSuccess: (data, fileName) => {
            setVerificationStatus(prev => ({ ...prev, [fileName]: data.data.status }));
            if (data.data.status === 'valid') toast.success('Integrity Verified ✓');
            else toast.error(data.data.msg);
        },
        onError: (err, fileName) => {
            setVerificationStatus(prev => ({ ...prev, [fileName]: 'invalid' }));
            toast.error(err.response?.data?.msg || 'Verification failed');
        }
    });

    // 3.4 Compare Mutation
    const compareMutation = useMutation({
        mutationFn: (files) => api.post('/backups/compare', { fileA: files[0], fileB: files[1] }),
        onSuccess: (data) => {
            setComparisonResult(data.data);
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Comparison failed');
        }
    });

    const handleCompareSelection = (fileName) => {
        setComparisonSelection(prev => {
            if (prev.includes(fileName)) return prev.filter(f => f !== fileName);
            if (prev.length < 2) return [...prev, fileName];
            return [prev[1], fileName]; // FIFO selection
        });
    };

    const triggerVerify = (fileName) => {
        setVerificationStatus(prev => ({ ...prev, [fileName]: 'checking' }));
        verifyMutation.mutate(fileName);
    };

    const handleOpenRestore = (backup) => {
        setSelectedBackup(backup);
        setConfirmText('');
        setRestoreStep('idle');
        setShowConfirm(true);
    };

    const handleConfirmRestore = async () => {
        if (confirmText !== 'RESTORE') return;
        setRestoreStep('snapshot');

        // The backend now handles the snapshot automatically inside the restore route
        setTimeout(() => {
            setRestoreStep('restoring');
            restoreMutation.mutate(selectedBackup.fileName);
        }, 1500);
    };

    const handleDownload = async (fileName) => {
        try {
            const response = await api.get(`/backups/download/${fileName}`, {
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', fileName);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);

            toast.success(isRtl ? 'ڈاؤن لوڈ شروع ہو گیا ہے' : 'Download started');
        } catch (err) {
            console.error('Download Error:', err);
            toast.error(err.response?.data?.msg || (isRtl ? 'ڈاؤن لوڈ کرنے میں ناکامی' : 'Failed to download backup'));
        }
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
        <div className={`space-y-6 ${isRtl ? 'font-urdu' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
            {/* Header: Status & Actions */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-shifa-blue/5 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none" />

                <div className="flex gap-6 items-center relative z-10">
                    <div className="w-16 h-16 bg-shifa-blue text-white rounded-2xl flex items-center justify-center shadow-2xl shadow-shifa-blue/20 shrink-0">
                        <Database className="w-8 h-8" />
                    </div>
                    <div>
                        <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                            {isRtl ? 'بیک اپ اور بحالی' : 'System Snapshots'}
                        </h2>
                        <div className="flex items-center gap-3 mt-1">
                            <p className="text-slate-500 font-medium text-sm">
                                {isRtl ? 'اپنے فارمیسی کے ڈیٹا کی حفاظت اور بحالی یہاں سے کریں۔' : 'Manage your pharmacy snapshots and recovery points.'}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 relative z-10 w-full lg:w-auto">
                    {backupsData?.backups?.length > 0 && (
                        <button
                            onClick={() => handleOpenRestore(backupsData.backups[0])}
                            className="flex-1 lg:flex-none px-6 py-4 bg-rose-50 text-rose-600 rounded-2xl hover:bg-rose-600 hover:text-white transition-all flex items-center justify-center gap-3 font-black text-xs border border-rose-100 shadow-sm"
                        >
                            <RotateCcw className="w-4 h-4" />
                            {isRtl ? 'تازہ ترین بحال کریں' : 'EMERGENCY RESTORE'}
                        </button>
                    )}

                    <div className="flex flex-1 lg:flex-none items-center gap-2 bg-slate-50 p-2 rounded-[2rem] border border-slate-100 min-w-[280px]">
                        <div className="relative group flex-1">
                            <Tag className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-shifa-blue transition-colors" />
                            <input
                                type="text"
                                placeholder={isRtl ? 'نام...' : 'Label...'}
                                value={backupLabel}
                                onChange={(e) => setBackupLabel(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 text-xs font-bold bg-transparent border-none outline-none text-slate-700 placeholder:text-slate-300"
                            />
                        </div>
                        <button
                            onClick={() => createBackupMutation.mutate(backupLabel)}
                            disabled={createBackupMutation.isPending}
                            className="bg-slate-900 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-shifa-blue transition-all disabled:opacity-50"
                        >
                            {createBackupMutation.isPending ? 'Saving...' : (isRtl ? 'بیک اپ لیں' : 'Create Snapshot')}
                        </button>
                    </div>

                    <button
                        onClick={() => setShowSettings(!showSettings)}
                        className={`p-4 rounded-2xl border transition-all ${showSettings ? 'bg-shifa-blue text-white border-shifa-blue' : 'bg-white text-slate-400 border-slate-200 hover:border-shifa-blue/30 hover:text-shifa-blue'}`}
                    >
                        <Settings className="w-5 h-5" />
                    </button>
                </div>
            </div>
            <div className="flex items-center gap-3">
                <button
                    onClick={() => setIsCompareMode(!isCompareMode)}
                    className={`p-4 rounded-2xl border transition-all flex items-center gap-2 font-black text-xs px-6 ${isCompareMode ? 'bg-indigo-600 text-white border-indigo-600 shadow-xl shadow-indigo-600/20' : 'bg-white text-slate-400 border-slate-200 hover:border-indigo-600/30 hover:text-indigo-600'}`}
                >
                    <GitCompare className="w-5 h-5" />
                    {isRtl ? 'بیک اپس کا موازنہ' : 'Snapshots Comparison'}
                </button>
                <button
                    onClick={() => setIsUploadMode(!isUploadMode)}
                    className={`p-4 rounded-2xl border transition-all flex items-center gap-2 font-black text-xs px-6 ${isUploadMode ? 'bg-amber-500 text-white border-amber-500 shadow-xl shadow-amber-500/20' : 'bg-white text-slate-400 border-slate-200 hover:border-amber-500/30 hover:text-amber-500'}`}
                >
                    <Upload className="w-5 h-5" />
                    {isRtl ? 'مقامی فائل سے اپلوڈ' : 'Upload Local Snapshot'}
                </button>
            </div>

            {/* Expandable Settings Panel */}
            <AnimatePresence>
                {showSettings && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="bg-slate-900 rounded-[2rem] p-8 text-white mb-6 shadow-2xl shadow-slate-900/10">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 text-shifa-blue">
                                        <Clock className="w-4 h-4" />
                                        <h4 className="font-black text-xs uppercase tracking-widest">Backup Frequency</h4>
                                    </div>
                                    <div className="flex gap-2 p-1 bg-white/5 rounded-2xl border border-white/5">
                                        {['daily', '3-day', 'weekly'].map((f) => (
                                            <button
                                                key={f}
                                                onClick={() => updateSettingsMutation.mutate({ ...storeData?.backupSettings, frequency: f })}
                                                className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${storeData?.backupSettings?.frequency === f ? 'bg-shifa-blue text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                                            >
                                                {f}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 text-indigo-400">
                                        <Bell className="w-4 h-4" />
                                        <h4 className="font-black text-xs uppercase tracking-widest">Direct Alerts</h4>
                                    </div>
                                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                                        <span className="text-xs font-bold text-slate-300 italic">Failure Notification</span>
                                        <button
                                            onClick={() => updateSettingsMutation.mutate({
                                                ...storeData?.backupSettings,
                                                notifyOnFailure: !storeData?.backupSettings?.notifyOnFailure
                                            })}
                                            className={`relative w-12 h-6 rounded-full transition-colors ${storeData?.backupSettings?.notifyOnFailure !== false ? 'bg-rose-500' : 'bg-slate-700'}`}
                                        >
                                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${storeData?.backupSettings?.notifyOnFailure !== false ? 'left-7' : 'left-1'}`} />
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-4 flex flex-col justify-center">
                                    <p className="text-[10px] text-slate-500 font-bold leading-relaxed">
                                        System backups ensure you can always recover from accidental deletions. Daily backups are recommended for active stores.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence >

            {/* Batch 3: Storage Trend Chart */}
            {
                backupsData?.backups?.length > 1 && (
                    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h3 className="text-xl font-black text-slate-900 tracking-tight">Storage Evolution</h3>
                                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Last 10 Snapshots Size History</p>
                            </div>
                            <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-shifa-blue rounded-full text-[10px] font-black uppercase">
                                <TrendingUp className="w-3 h-3" />
                                Trend Analysis Active
                            </div>
                        </div>
                        <div className="h-[200px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={[...backupsData.backups].reverse().slice(-10)}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis
                                        dataKey="createdAt"
                                        tickFormatter={(str) => new Date(str).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 9, fontWeight: 900, fill: '#94a3b8' }}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 9, fontWeight: 900, fill: '#94a3b8' }}
                                        tickFormatter={(val) => `${(val / 1024).toFixed(0)}K`}
                                    />
                                    <Tooltip
                                        content={({ active, payload }) => {
                                            if (active && payload && payload.length) {
                                                return (
                                                    <div className="bg-slate-900 text-white p-3 rounded-xl border border-white/10 shadow-2xl">
                                                        <p className="text-[10px] font-black uppercase tracking-widest text-shifa-blue mb-1">
                                                            {new Date(payload[0].payload.createdAt).toLocaleDateString()}
                                                        </p>
                                                        <p className="text-sm font-black">
                                                            {formatSize(payload[0].value)}
                                                        </p>
                                                        <p className="text-[9px] text-slate-400 font-bold mt-1 italic">
                                                            {payload[0].payload.metadata?.label || 'No Label'}
                                                        </p>
                                                    </div>
                                                );
                                            }
                                            return null;
                                        }}
                                    />
                                    <Bar
                                        dataKey="size"
                                        radius={[8, 8, 8, 8]}
                                        barSize={32}
                                    >
                                        {backupsData.backups.slice(0, 10).map((entry, index) => (
                                            <Cell
                                                key={`cell-${index}`}
                                                fill={index === 0 ? '#3b82f6' : '#e2e8f0'}
                                                className="transition-all duration-300 hover:fill-blue-400"
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )
            }

            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm min-h-[400px]">
                <div className="flex items-center justify-between mb-8 overflow-x-auto">
                    <h3 className={`text-2xl font-black text-slate-900 tracking-tight whitespace-nowrap ${isRtl ? 'font-urdu' : ''}`}>
                        {isCompareMode ? (isRtl ? 'موازنہ کے لیے منتخب کریں' : 'Select for Comparison') : (isRtl ? 'بیک اپ ریکارڈز' : 'Snapshot Records')}
                        <span className="ml-3 text-xs bg-slate-100 text-slate-400 px-3 py-1 rounded-full font-black uppercase tracking-widest">
                            {backupsData?.backups?.length || 0} Total
                        </span>
                    </h3>
                    <div className="flex items-center gap-3">
                        {isCompareMode && (
                            <button
                                disabled={comparisonSelection.length !== 2 || compareMutation.isPending}
                                onClick={() => compareMutation.mutate(comparisonSelection)}
                                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2"
                            >
                                {compareMutation.isPending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <GitCompare className="w-4 h-4" />}
                                {isRtl ? 'موازنہ کریں' : 'Run Diff'}
                            </button>
                        )}
                        <button
                            onClick={() => refetch()}
                            className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-shifa-blue"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {isCompareMode && (
                    <div className="mb-6 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center gap-3 text-indigo-900 text-xs font-bold animate-pulse">
                        <Info className="w-4 h-4" />
                        {isRtl ? 'موازنہ کے لیے کوئی سے دو بیک اپ منتخب کریں۔' : 'Select exactly two snapshots to generate a structural diff report.'}
                    </div>
                )}

                {isLoading ? (
                    <div className="grid grid-cols-1 gap-4">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="h-20 bg-slate-50 rounded-2xl animate-pulse" />
                        ))}
                    </div>
                ) : !backupsData || backupsData.backups.length === 0 ? (
                    <div className="text-center py-20 flex flex-col items-center gap-4">
                        <Database className="w-16 h-16 text-slate-100" />
                        <p className="text-slate-400 font-bold italic">{isRtl ? 'کوئی بیک اپ نہیں ملا' : 'No snapshots found yet.'}</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4">
                        {backupsData.backups.map((backup) => (
                            <div
                                key={backup.fileName}
                                onClick={() => isCompareMode && handleCompareSelection(backup.fileName)}
                                className={`bg-white border p-5 rounded-3xl flex items-center justify-between hover:border-shifa-blue/30 transition-all group shadow-sm hover:shadow-md cursor-default ${isRtl ? 'flex-row-reverse' : ''} ${comparisonSelection.includes(backup.fileName) ? 'ring-2 ring-indigo-500 border-indigo-500 bg-indigo-50/10' : 'border-slate-100'}`}
                            >
                                <div className={`flex items-center gap-4 ${isRtl ? 'flex-row-reverse' : ''}`}>
                                    {isCompareMode && (
                                        <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${comparisonSelection.includes(backup.fileName) ? 'bg-indigo-600 border-indigo-600' : 'border-slate-200 bg-white'}`}>
                                            {comparisonSelection.includes(backup.fileName) && <CheckCircle2 className="w-4 h-4 text-white" />}
                                        </div>
                                    )}
                                    <div className="p-3 bg-slate-50 rounded-2xl group-hover:bg-blue-50 transition-colors">
                                        <FileJson className="w-6 h-6 text-slate-400 group-hover:text-shifa-blue" />
                                    </div>
                                    <div className={isRtl ? 'text-right' : ''}>
                                        <h5 className="font-black text-slate-800 text-sm flex items-center gap-2">
                                            {formatDate(backup.createdAt)}
                                            {backup.metadata?.label && (
                                                <span className="flex items-center gap-1 px-2 py-0.5 bg-shifa-blue/5 text-shifa-blue rounded-full text-[9px] font-black border border-shifa-blue/10">
                                                    <Tag className="w-2.5 h-2.5" />
                                                    {backup.metadata.label}
                                                </span>
                                            )}
                                        </h5>
                                        <div className={`flex flex-wrap items-center gap-2 mt-1 ${isRtl ? 'flex-row-reverse' : ''}`}>
                                            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-black uppercase">
                                                {formatSize(backup.size)}
                                            </span>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); triggerVerify(backup.fileName); }}
                                                className={`flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-tighter transition-all ${verificationStatus[backup.fileName] === 'valid' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                                                    verificationStatus[backup.fileName] === 'invalid' ? 'bg-rose-50 text-rose-500 border border-rose-100' :
                                                        verificationStatus[backup.fileName] === 'checking' ? 'bg-amber-50 text-amber-600 border border-amber-100 animate-pulse' :
                                                            'bg-slate-50 text-slate-400 border border-slate-100 hover:bg-slate-100 hover:text-slate-600'
                                                    }`}
                                            >
                                                {verificationStatus[backup.fileName] === 'valid' ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                                                {verificationStatus[backup.fileName] || 'Verify Integrity'}
                                            </button>
                                            <span className="text-[10px] text-slate-400 font-bold">
                                                {backup.fileName.includes('manual') ? (isRtl ? '(Manual)' : '(Manual)') :
                                                    backup.fileName.includes('pre_restore') ? (isRtl ? '(حفاظتی)' : '(Safety Snapshot)') :
                                                        backup.fileName.includes('imported') ? (isRtl ? '(Imported)' : '(Imported)') :
                                                            (isRtl ? '(Automatic)' : '(Automatic)')}
                                            </span>
                                            {backup.metadata?.counts && (
                                                <div className="flex gap-2 ml-2 border-l border-slate-100 pl-3">
                                                    <span className="text-[9px] font-black text-shifa-blue flex items-center gap-1">
                                                        <Database className="w-2.5 h-2.5" /> {backup.metadata.counts.medicines} Meds
                                                    </span>
                                                    <span className="text-[9px] font-black text-emerald-600">
                                                        {backup.metadata.counts.sales} Sales
                                                    </span>
                                                    <span className="text-[9px] font-black text-indigo-600">
                                                        {backup.metadata.counts.customers} Cust
                                                    </span>
                                                </div>
                                            )}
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
                                        onClick={() => handleDelete(backup.fileName)}
                                        className="p-3 bg-rose-50 text-rose-500 rounded-2xl hover:bg-rose-500 hover:text-white transition-all shadow-sm flex items-center gap-2 font-black text-xs px-4"
                                        title={isRtl ? 'حذف کریں' : 'Delete'}
                                    >
                                        <Trash2 className="w-4 h-4" />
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

            {/* Restore Confirmation & Progress Modal */}
            <AnimatePresence>
                {showConfirm && (
                    <div className="fixed inset-0 z-[150] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white rounded-[3rem] w-full max-w-md p-10 shadow-2xl space-y-8 relative overflow-hidden"
                        >
                            {restoreStep === 'success' && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="absolute inset-0 z-50 bg-shifa-blue flex flex-col items-center justify-center text-white"
                                >
                                    <motion.div
                                        initial={{ scale: 0, rotate: -45 }}
                                        animate={{ scale: 1, rotate: 0 }}
                                        transition={{ type: 'spring', damping: 12 }}
                                        className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mb-6"
                                    >
                                        <CheckCircle2 className="w-12 h-12 text-white" />
                                    </motion.div>
                                    <h2 className="text-4xl font-black mb-2">Restored!</h2>
                                    <p className="text-shifa-blue/10 bg-white/10 px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest">System is Live</p>
                                    <p className="mt-8 text-white/60 text-xs font-bold animate-pulse">Reloading UI components...</p>
                                </motion.div>
                            )}

                            {restoreStep === 'idle' ? (
                                <>
                                    <div className="text-center space-y-4">
                                        <div className="p-4 bg-red-50 text-red-500 rounded-full w-20 h-20 mx-auto flex items-center justify-center">
                                            <AlertTriangle className="w-10 h-10" />
                                        </div>
                                        <div className="space-y-2">
                                            <h2 className={`text-2xl font-black text-slate-900 ${isRtl ? 'font-urdu' : ''}`}>
                                                {isRtl ? 'کیا آپ واقعی بحال کرنا چاہتے ہیں؟' : 'Are you absolutely sure?'}
                                            </h2>
                                            <p className={`text-slate-500 font-bold text-sm ${isRtl ? 'font-urdu' : ''}`}>
                                                {isRtl ? 'اس عمل سے آپ کا موجودہ تمام ڈیٹا ضائع ہو جائے گا اور بیک اپ والا ڈیٹا واپس آ جائے گا۔ ایک حفاظتی بیک اپ پہلے خود بخود بنایا جائے گا۔'
                                                    : 'This will replace all current data. A safety snapshot of your current state will be created first for your security.'}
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
                                            disabled={confirmText !== 'RESTORE'}
                                            onClick={handleConfirmRestore}
                                            className={`flex-1 py-4 rounded-2xl font-black text-white bg-red-500 hover:bg-red-600 shadow-xl shadow-red-500/20 transition-all disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2 ${isRtl ? 'font-urdu' : ''}`}
                                        >
                                            <RotateCcw className="w-4 h-4" />
                                            {isRtl ? 'بحال کر دیں' : 'Proceed Restore'}
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <div className="text-center space-y-8 py-4">
                                    <div className="relative w-32 h-32 mx-auto">
                                        <div className="absolute inset-0 border-4 border-slate-100 rounded-full" />
                                        <motion.div
                                            animate={{ rotate: 360 }}
                                            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                                            className="absolute inset-0 border-4 border-shifa-blue border-t-transparent rounded-full"
                                        />
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            {restoreStep === 'snapshot' ? <Database className="w-10 h-10 text-shifa-blue" /> : <RefreshCw className="w-10 h-10 text-shifa-blue animate-spin" />}
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <h3 className="text-2xl font-black text-slate-900 leading-tight px-4">
                                            {restoreStep === 'snapshot' ? 'Shielding Current Data...' :
                                                restoreStep === 'restoring' ? (
                                                    <span className="flex flex-col gap-1">
                                                        <span>Rewriting Records...</span>
                                                        <span className="text-[10px] font-black text-shifa-blue uppercase tracking-widest bg-blue-50 py-1.5 px-3 rounded-full self-center border border-blue-100 shadow-sm animate-pulse">
                                                            {selectedBackup?.metadata?.counts ? (
                                                                `${selectedBackup.metadata.counts.medicines} Medicines · ${selectedBackup.metadata.counts.sales} Sales`
                                                            ) : 'Verifying Payloads...'}
                                                        </span>
                                                    </span>
                                                ) : 'Finalizing Environment...'}
                                        </h3>

                                        <div className="flex flex-col gap-3 max-w-[220px] mx-auto text-left">
                                            {[
                                                { label: 'Safety Snapshot', step: 'snapshot' },
                                                { label: 'Data Extraction', step: 'restoring' },
                                                { label: 'Collection Mapping', step: 'restoring' },
                                                { label: 'Integrity Verification', step: 'restoring' }
                                            ].map((item, idx) => {
                                                const isActive = restoreStep === item.step;
                                                const isDone = (restoreStep === 'restoring' && item.step === 'snapshot') || restoreStep === 'success';

                                                return (
                                                    <div key={idx} className="flex items-center gap-3">
                                                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black transition-all ${isDone ? 'bg-green-500 text-white shadow-lg shadow-green-500/20' : isActive ? 'bg-shifa-blue text-white animate-pulse' : 'bg-slate-100 text-slate-400'}`}>
                                                            {isDone ? '✓' : isActive ? '⌛' : idx + 1}
                                                        </div>
                                                        <span className={`text-[11px] font-black uppercase tracking-tight ${isActive ? 'text-slate-900' : 'text-slate-300'}`}>{item.label}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Batch 3: Upload Modal */}
            <AnimatePresence>
                {isUploadMode && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl"
                        >
                            <h2 className={`text-2xl font-black text-slate-900 mb-6 ${isRtl ? 'font-urdu' : ''}`}>
                                {isRtl ? 'بیک اپ امپورٹ کریں' : 'Import External Backup'}
                            </h2>
                            <div className="space-y-6">
                                <div className="p-8 border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center gap-4 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer relative">
                                    <input
                                        type="file"
                                        accept=".json.gz"
                                        onChange={(e) => setSelectedUploadFile(e.target.files[0])}
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                    />
                                    <FileUp className="w-12 h-12 text-slate-300" />
                                    <div className="text-center">
                                        <p className="text-sm font-black text-slate-700">
                                            {selectedUploadFile ? selectedUploadFile.name : (isRtl ? 'فائل منتخب کریں' : 'Click to select .json.gz')}
                                        </p>
                                        <p className="text-[10px] text-slate-400 font-bold mt-1">MAX SIZE: 50MB</p>
                                    </div>
                                </div>

                                <div className="flex gap-3">
                                    <button
                                        onClick={() => setIsUploadMode(false)}
                                        className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black text-sm"
                                    >
                                        {isRtl ? 'منسوخ کریں' : 'Cancel'}
                                    </button>
                                    <button
                                        disabled={!selectedUploadFile || uploadMutation.isPending}
                                        onClick={() => {
                                            const formData = new FormData();
                                            formData.append('backup', selectedUploadFile);
                                            uploadMutation.mutate(formData);
                                        }}
                                        className="flex-1 py-4 bg-amber-500 text-white rounded-2xl font-black text-sm shadow-lg shadow-amber-500/20 disabled:opacity-50"
                                    >
                                        {uploadMutation.isPending ? <RefreshCw className="w-5 h-5 animate-spin mx-auto" /> : (isRtl ? 'اپلوڈ کریں' : 'Upload & Scan')}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Batch 3: Comparison Modal */}
            <AnimatePresence>
                {comparisonResult && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-indigo-950/80 backdrop-blur-md">
                        <motion.div
                            initial={{ y: 50, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: 50, opacity: 0 }}
                            className="bg-white rounded-[3rem] w-full max-w-2xl p-10 shadow-2xl relative overflow-hidden"
                        >
                            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

                            <div className="flex items-center justify-between mb-8">
                                <div>
                                    <h2 className="text-3xl font-black text-slate-900 leading-tight">Snapshot Comparison</h2>
                                    <p className="text-sm text-slate-400 font-bold">Structural difference between two databases</p>
                                </div>
                                <button onClick={() => setComparisonResult(null)} className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:bg-slate-100 transition-colors">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-8 mb-10">
                                <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                                    <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest block mb-2">SOURCE A (Newer)</span>
                                    <p className="font-black text-slate-800 truncate">{comparisonResult.fileA.label || comparisonResult.fileA.fileName}</p>
                                    <p className="text-[10px] text-slate-400 font-bold">{new Date(comparisonResult.fileA.backupDate).toLocaleString()}</p>
                                </div>
                                <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">SOURCE B (Older)</span>
                                    <p className="font-black text-slate-800 truncate">{comparisonResult.fileB.label || comparisonResult.fileB.fileName}</p>
                                    <p className="text-[10px] text-slate-400 font-bold">{new Date(comparisonResult.fileB.backupDate).toLocaleString()}</p>
                                </div>
                            </div>

                            <div className="space-y-4 mb-8">
                                {[
                                    { label: 'Medicines', key: 'medicines', icon: Package },
                                    { label: 'Sales Records', key: 'sales', icon: ShoppingBag },
                                    { label: 'Customers', key: 'customers', icon: Users },
                                    { label: 'Expenses', key: 'expenses', icon: Wallet }
                                ].map((stat) => (
                                    <div key={stat.key} className="flex items-center justify-between p-4 px-6 hover:bg-slate-50 rounded-2xl transition-colors group">
                                        <div className="flex items-center gap-4">
                                            <stat.icon className="w-5 h-5 text-slate-300 group-hover:text-indigo-500 transition-colors" />
                                            <span className="font-bold text-slate-600">{stat.label}</span>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <p className={`text-lg font-black leading-none ${comparisonResult.diff[stat.key] > 0 ? 'text-emerald-500' : comparisonResult.diff[stat.key] < 0 ? 'text-rose-500' : 'text-slate-400'}`}>
                                                    {comparisonResult.diff[stat.key] > 0 ? `+${comparisonResult.diff[stat.key]}` : comparisonResult.diff[stat.key]}
                                                </p>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Records Diff</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="bg-indigo-50 p-6 rounded-3xl flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-white rounded-2xl shadow-sm">
                                        <Calendar className="w-6 h-6 text-indigo-600" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-black text-indigo-900 uppercase">Age Gap</p>
                                        <p className="text-sm font-bold text-indigo-700">Snapshots are {Math.round(Math.abs(comparisonResult.diff.dateDiff) / (1000 * 60 * 60 * 24))} days apart</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => {
                                        setComparisonResult(null);
                                        handleOpenRestore(backupsData.backups.find(b => b.fileName === comparisonSelection[0]));
                                    }}
                                    className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-sm shadow-xl shadow-indigo-600/20 hover:scale-105 transition-transform"
                                >
                                    Proceed with Source A
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div >
    );
};

export default BackupRestore;
