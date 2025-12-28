// src/layouts/AdminLayout.jsx
import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import { logout } from '../utils/auth';

const AdminLayout = () => {
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    // Handle language change from other tabs
    useEffect(() => {
        const handleStorage = (e) => {
            if (e.key === 'language') {
                i18n.changeLanguage(e.newValue);
            }
        };
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, [i18n]);

    const toggleLanguage = () => {
        const newLang = i18n.language === 'ur' ? 'en' : 'ur';
        i18n.changeLanguage(newLang);
        localStorage.setItem('language', newLang);
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'language',
            newValue: newLang
        }));
    };

    return (
        <div className={`flex h-screen bg-gray-50 ${isRtl ? 'font-urdu' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
            <Sidebar isAdmin={true} />

            <div className="flex-1 flex flex-col overflow-hidden">
                <Header onLogout={logout} isAdmin={true} />

                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 p-6">
                    <div className="container mx-auto">
                        <Outlet />
                    </div>
                </main>

                <button
                    onClick={toggleLanguage}
                    className={`fixed bottom-4 ${isRtl ? 'right-4' : 'left-4'} z-50 p-3 bg-white rounded-2xl shadow-2xl text-xs font-black text-shifa-blue border border-slate-100 flex items-center gap-2 hover:bg-slate-50 transition-all`}
                >
                    <span className="w-2 h-2 rounded-full bg-shifa-green animate-pulse" />
                    {i18n.language === 'ur' ? 'English' : 'اردو'}
                </button>
            </div>
        </div>
    );
};

export default AdminLayout;