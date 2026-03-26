import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LayoutDashboard, BarChart3, Database, ShieldAlert, Zap } from 'lucide-react';

const ReportTabs = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    const tabs = [
        { path: '/dashboard/reports', icon: LayoutDashboard, label: isRtl ? 'کمانڈ سینٹر' : 'Command Center', end: true },
        { path: '/dashboard/reports/sales-analytics', icon: BarChart3, label: isRtl ? 'سیلز اور منافع' : 'Sales Analytics' },
        { path: '/dashboard/reports/inventory-intelligence', icon: Database, label: isRtl ? 'اسٹاک انٹیلی جنس' : 'Inventory Intel' },
        { path: '/dashboard/reports/financial-health', icon: ShieldAlert, label: isRtl ? 'مالیاتی صحت' : 'Financial Health' },
        { path: '/dashboard/reports/operational-intelligence', icon: Zap, label: isRtl ? 'ٹیم اور آڈٹ' : 'Audit Intel' },
    ];

    return (
        <div className={`sticky top-0 z-40 bg-gray-100/80 backdrop-blur-md pt-2 pb-6 -mt-6 mx-[-1.5rem] px-6 mb-6 border-b border-slate-200/50 ${isRtl ? 'font-urdu' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
            <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-2">
                {tabs.map((tab) => (
                    <NavLink
                        key={tab.path}
                        to={tab.path}
                        end={tab.end}
                        className={({ isActive }) => `
                            flex items-center gap-2 px-5 py-2.5 rounded-2xl whitespace-nowrap transition-all text-sm font-bold
                            ${isActive
                                ? 'bg-slate-900 text-white shadow-xl shadow-slate-900/20'
                                : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50 hover:text-slate-900 shadow-sm'
                            }
                            ${isRtl ? 'flex-row-reverse' : ''}
                        `}
                    >
                        <tab.icon className="w-4 h-4" />
                        <span>{tab.label}</span>
                    </NavLink>
                ))}
            </div>
        </div>
    );
};

export default ReportTabs;
