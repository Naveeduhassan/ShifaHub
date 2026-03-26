// src/pages/dashboard/Notifications.jsx
import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Bell,
    CheckCircle2,
    Clock,
    AlertTriangle,
    Info,
    Trash2,
    Check,
    Calendar
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';

const Notifications = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const queryClient = useQueryClient();

    const { data: notifications = [], isLoading } = useQuery({
        queryKey: ['notifications'],
        queryFn: async () => {
            try {
                const res = await api.get('/notifications');
                return res.data.notifications || [];
            } catch (err) {
                console.warn('Failed to fetch notifications:', err);
                return [];
            }
        }
    });

    const markReadMutation = useMutation({
        mutationFn: (id) => api.patch(`/notifications/${id}/read`),
        onSuccess: () => queryClient.invalidateQueries(['notifications', 'unread-count', 'notifications'])
    });

    const markAllReadMutation = useMutation({
        mutationFn: () => api.patch('/notifications/mark-all-read'),
        onSuccess: () => queryClient.invalidateQueries(['notifications', 'unread-count', 'notifications'])
    });

    const deleteNotifMutation = useMutation({
        mutationFn: (id) => api.delete(`/notifications/${id}`),
        onSuccess: () => queryClient.invalidateQueries(['notifications', 'unread-count', 'notifications'])
    });

    const clearAllReadMutation = useMutation({
        mutationFn: () => api.delete('/notifications?type=read'),
        onSuccess: () => queryClient.invalidateQueries(['notifications', 'unread-count', 'notifications'])
    });

    const getIcon = (type) => {
        switch (type) {
            case 'expiry': return <AlertTriangle className="text-amber-500 w-6 h-6" />;
            case 'low-stock': return <Bell className="text-red-500 w-6 h-6" />;
            case 'subscription_expiring': return <Calendar className="text-shifa-blue w-6 h-6" />;
            case 'backup_reminder': return <Clock className="text-amber-500 w-6 h-6" />;
            case 'info': return <Info className="text-shifa-green w-6 h-6" />;
            case 'system': return <Info className="text-shifa-blue w-6 h-6" />;
            default: return <Bell className="text-slate-400 w-6 h-6" />;
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-8 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Bell className="text-shifa-blue w-10 h-10" />
                        {t('notifications')}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1 ml-1 flex items-center gap-2">
                        {isRtl ? 'آپ کے اسٹور کی اہم اطلاعات' : 'Important updates for your store'}
                        <span className="w-1.5 h-1.5 rounded-full bg-shifa-green" />
                        <span className="text-shifa-green font-bold">{notifications?.filter(n => !n.read).length || 0} {isRtl ? 'غیر پڑھی گئی' : 'Unread'}</span>
                    </p>
                </div>

                <div className="flex flex-wrap gap-4">
                    <button
                        onClick={() => markAllReadMutation.mutate()}
                        disabled={!notifications?.some(n => !n.read)}
                        className="bg-white border border-slate-200 text-slate-600 font-bold px-6 py-3.5 rounded-2xl shadow-sm flex items-center gap-2 hover:bg-slate-50 transition-all disabled:opacity-50"
                    >
                        <Check className="w-5 h-5" />
                        {isRtl ? 'سب کو پڑھا ہوا نشان زد کریں' : 'Mark all Read'}
                    </button>
                    <button
                        onClick={() => clearAllReadMutation.mutate()}
                        disabled={!notifications?.some(n => n.read)}
                        className="bg-red-50 text-red-500 font-bold px-6 py-3.5 rounded-2xl flex items-center gap-2 hover:bg-red-100 transition-all disabled:opacity-50"
                    >
                        <Trash2 className="w-5 h-5" />
                        {isRtl ? 'پڑھی ہوئی حذف کریں' : 'Clear Read'}
                    </button>
                </div>
            </div>

            <div className="max-w-4xl space-y-4">
                {isLoading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="bg-white p-6 rounded-3xl animate-pulse h-24 border border-slate-100" />
                    ))
                ) : notifications?.length > 0 ? (
                    <AnimatePresence>
                        {notifications.map((notif) => (
                            <motion.div
                                key={notif._id}
                                layout
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, x: -20 }}
                                className={`group p-6 rounded-[2.5rem] border transition-all relative overflow-hidden ${notif.read
                                    ? 'bg-slate-50/50 border-slate-100 text-slate-500'
                                    : 'bg-white border-shifa-blue/10 shadow-xl shadow-shifa-blue/5 text-slate-900 ring-1 ring-shifa-blue/5'
                                    }`}
                            >
                                {!notif.read && <div className="absolute top-0 left-0 w-1.5 h-full bg-shifa-blue" />}

                                <div className="flex items-start gap-6 relative z-10">
                                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${notif.read ? 'bg-slate-100' : 'bg-shifa-blue/10'}`}>
                                        {getIcon(notif.type)}
                                    </div>

                                    <div className="flex-1">
                                        <div className="flex items-center justify-between mb-2">
                                            <h3 className={`font-black tracking-tight ${notif.read ? 'text-slate-600' : 'text-slate-900'}`}>{notif.title}</h3>
                                            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                                                <Clock className="w-3.5 h-3.5" />
                                                {new Date(notif.createdAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                        <p className="font-medium text-sm leading-relaxed">{notif.message}</p>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        {!notif.read && (
                                            <button
                                                onClick={() => markReadMutation.mutate(notif._id)}
                                                className="p-3 bg-shifa-blue/5 text-shifa-blue rounded-xl opacity-0 group-hover:opacity-100 transition-opacity hover:bg-shifa-blue hover:text-white"
                                                title="Mark as read"
                                            >
                                                <CheckCircle2 className="w-5 h-5" />
                                            </button>
                                        )}
                                        <button
                                            onClick={() => deleteNotifMutation.mutate(notif._id)}
                                            className="p-3 bg-red-50 text-red-500 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white"
                                            title="Delete notification"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                ) : (
                    <div className="bg-white p-12 rounded-[3rem] border border-dashed border-slate-200 text-center">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Bell className="text-slate-300 w-10 h-10" />
                        </div>
                        <h3 className="text-xl font-black text-slate-800">{isRtl ? 'کوئی نئی اطلاع نہیں' : 'No new notifications'}</h3>
                        <p className="text-slate-400 font-bold mt-2">{isRtl ? 'جب کوئی اپ ڈیٹ آئے گی تو وہ یہاں نظر آئے گی۔' : 'Everything looks good! Enjoy your day.'}</p>
                    </div>
                )}
            </div>
        </motion.div>
    );
};

export default Notifications;
