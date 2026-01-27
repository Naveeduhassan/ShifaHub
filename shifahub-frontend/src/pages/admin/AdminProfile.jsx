// src/pages/admin/AdminProfile.jsx
import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    User,
    Mail,
    Lock,
    Save,
    Shield,
    Key,
    UserCircle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const AdminProfile = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const queryClient = useQueryClient();

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    const [passwordError, setPasswordError] = useState('');

    // Fetch current user info
    const { data: user, isLoading } = useQuery({
        queryKey: ['auth-user'],
        queryFn: async () => {
            const res = await api.get('/auth/me');
            return res.data;
        }
    });

    useEffect(() => {
        if (user) {
            setFormData(prev => ({
                ...prev,
                name: user.name || '',
                email: user.email || ''
            }));
        }
    }, [user]);

    const updateProfileMutation = useMutation({
        mutationFn: (data) => api.put('/auth/profile', data),
        onSuccess: () => {
            queryClient.invalidateQueries(['auth-user']);
            toast.success(isRtl ? 'پروفائل سکس فلی اپ ڈیٹ ہو گئی ہے' : 'Profile updated successfully!');
            setFormData(prev => ({
                ...prev,
                currentPassword: '',
                newPassword: '',
                confirmPassword: ''
            }));
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Update failed');
        }
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        setPasswordError('');

        if (formData.newPassword) {
            if (formData.newPassword !== formData.confirmPassword) {
                setPasswordError(isRtl ? 'پاس ورڈز میچ نہیں کرتے' : 'Passwords do not match');
                return;
            }
            if (!formData.currentPassword) {
                setPasswordError(isRtl ? 'موجودہ پاس ورڈ ضروری ہے' : 'Current password is required to change password');
                return;
            }
        }

        updateProfileMutation.mutate({
            name: formData.name,
            email: formData.email,
            currentPassword: formData.currentPassword || undefined,
            newPassword: formData.newPassword || undefined
        });
    };

    if (isLoading) {
        return <div className="p-8 text-center text-slate-500 font-medium font-urdu">Loading Profile...</div>;
    }

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`space-y-8 ${isRtl ? 'font-urdu' : ''} max-w-4xl mx-auto`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <UserCircle className="text-shifa-blue w-10 h-10" />
                        {isRtl ? 'ایڈمن پروفائل' : 'Admin Profile'}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1 ml-1">
                        {isRtl ? 'اپنا نام، ای میل اور پاس ورڈ تبدیل کریں' : 'Manage your technical credentials and global profile'}
                    </p>
                </div>
            </div>

            <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-2xl space-y-10 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-shifa-blue/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

                <form onSubmit={handleSubmit} className="space-y-8 relative z-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Name */}
                        <div className="space-y-3">
                            <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                {isRtl ? 'مکمل نام' : 'Full Name'}
                            </label>
                            <Input
                                icon={User}
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="Enter your name"
                                required
                            />
                        </div>

                        {/* Email */}
                        <div className="space-y-3">
                            <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                {isRtl ? 'ای میل ایڈریس' : 'Email Address'}
                            </label>
                            <Input
                                icon={Mail}
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                placeholder="admin@shifahub.pk"
                                required
                            />
                        </div>

                        <div className="md:col-span-2">
                            <div className="h-px bg-slate-100 w-full my-4" />
                            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2 mb-6">
                                <Key className="w-5 h-5 text-shifa-blue" />
                                {isRtl ? 'پاس ورڈ تبدیل کریں' : 'Security / Change Password'}
                            </h3>
                        </div>

                        {/* Current Password */}
                        <div className="space-y-3">
                            <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                {isRtl ? 'موجودہ پاس ورڈ' : 'Current Password'}
                            </label>
                            <Input
                                icon={Shield}
                                type="password"
                                value={formData.currentPassword}
                                onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                                placeholder="Required to change password"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:col-span-2">
                            {/* New Password */}
                            <div className="space-y-3">
                                <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                    {isRtl ? 'نیا پاس ورڈ' : 'New Password'}
                                </label>
                                <Input
                                    icon={Lock}
                                    type="password"
                                    value={formData.newPassword}
                                    onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                                    placeholder="Min. 6 characters"
                                />
                            </div>

                            {/* Confirm Password */}
                            <div className="space-y-3">
                                <label className="text-sm font-black text-slate-700 uppercase tracking-widest leading-none block px-1">
                                    {isRtl ? 'پاس ورڈ کی تصدیق' : 'Confirm Password'}
                                </label>
                                <Input
                                    icon={Lock}
                                    type="password"
                                    value={formData.confirmPassword}
                                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                    placeholder="Match your new password"
                                />
                            </div>
                        </div>
                    </div>

                    {passwordError && (
                        <div className="p-4 bg-rose-50 text-rose-600 rounded-2xl text-sm font-bold flex items-center gap-2 animate-shake">
                            <Shield className="w-4 h-4" />
                            {passwordError}
                        </div>
                    )}

                    <div className="pt-6 flex justify-end">
                        <Button
                            type="submit"
                            loading={updateProfileMutation.isPending}
                            className="bg-slate-900 text-white px-12 py-5 rounded-2xl font-black shadow-2xl hover:bg-slate-800 transition-all gap-3"
                        >
                            <Save className="w-5 h-5" />
                            {isRtl ? 'پروفائل محفوظ کریں' : 'Update Profile'}
                        </Button>
                    </div>
                </form>
            </div>
        </motion.div>
    );
};

export default AdminProfile;
