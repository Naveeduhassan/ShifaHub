import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import {
    BarChart3, TrendingUp, TrendingDown, Calendar, DollarSign,
    Target, RefreshCcw, Info, Activity, PieChart as PieIcon,
    Download, ArrowLeft, ArrowUpRight, ArrowDownRight,
    Building2, Package, Search, ChevronRight, FileText,
    Zap, ShieldCheck, Globe, Layers, BarChart as BarIcon
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, BarChart, Bar, Legend, Cell,
    ComposedChart, Line
} from 'recharts';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';

import api from '../../utils/axios';
import Skeleton from '../../components/ui/Skeleton';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ReportTabs from '../../components/reports/ReportTabs';

const SalesAnalytics = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const isRtl = i18n.language === 'ur';
    const [activeTab, setActiveTab] = useState('summary');
    const [dateRange, setDateRange] = useState('30');
    const [customDates, setCustomDates] = useState({
        start: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
        end: new Date().toISOString().split('T')[0]
    });
    const [auditGroupBy, setAuditGroupBy] = useState('medicine'); // 'medicine' or 'manufacturer'
    const [chartsReady, setChartsReady] = useState(false);

    useEffect(() => {
        setChartsReady(false);
        const timer = setTimeout(() => setChartsReady(true), 500);
        return () => clearTimeout(timer);
    }, [activeTab]);

    // 1. Data Fetching
    const { data: summaryData, isLoading: summaryLoading } = useQuery({
        queryKey: ['sales-summary', dateRange, customDates],
        queryFn: async () => {
            let url = '/report/daily-sales';
            if (dateRange === 'custom') {
                url += `?startDate=${customDates.start}&endDate=${customDates.end}`;
            } else if (dateRange === '1') {
                url += `?date=${new Date().toISOString().split('T')[0]}`;
            } else if (dateRange === 'this-month') {
                url += `?startDate=${format(startOfMonth(new Date()), 'yyyy-MM-dd')}&endDate=${format(endOfMonth(new Date()), 'yyyy-MM-dd')}`;
            } else {
                const start = format(subDays(new Date(), parseInt(dateRange) - 1), 'yyyy-MM-dd');
                const end = format(new Date(), 'yyyy-MM-dd');
                url += `?startDate=${start}&endDate=${end}`;
            }

            const res = await api.get(url);
            return res.data;
        }
    });

    const { data: profitData, isLoading: profitLoading } = useQuery({
        queryKey: ['profit-loss-detailed', dateRange, customDates],
        queryFn: async () => {
            let url = '/analytics/profit-loss';
            if (dateRange === 'custom') {
                url += `?startDate=${customDates.start}&endDate=${customDates.end}`;
            } else {
                url += `?period=${dateRange === '30' ? 'last30' : dateRange}`;
            }
            const res = await api.get(url);
            return res.data;
        }
    });

    const { data: medAuditData, isLoading: medAuditLoading } = useQuery({
        queryKey: ['advanced-sales-med', dateRange, customDates],
        queryFn: async () => {
            const params = {
                startDate: dateRange === 'custom' ? customDates.start : format(subDays(new Date(), parseInt(dateRange || 30)), 'yyyy-MM-dd'),
                endDate: dateRange === 'custom' ? customDates.end : format(new Date(), 'yyyy-MM-dd'),

                groupBy: 'medicine'
            };
            const res = await api.get(`/report/advanced-sales`, { params });
            return res.data;
        }
    });

    const { data: companyAuditData, isLoading: companyAuditLoading } = useQuery({
        queryKey: ['advanced-sales-comp', dateRange, customDates],
        queryFn: async () => {
            const params = {
                startDate: dateRange === 'custom' ? customDates.start : format(subDays(new Date(), parseInt(dateRange || 30)), 'yyyy-MM-dd'),
                endDate: dateRange === 'custom' ? customDates.end : format(new Date(), 'yyyy-MM-dd'),

                groupBy: 'manufacturer'
            };
            const res = await api.get(`/report/advanced-sales`, { params });
            return res.data;
        }
    });

    const { data: growthData, isLoading: growthLoading } = useQuery({
        queryKey: ['growth-trends'],
        queryFn: async () => {
            const [trends, vitality] = await Promise.all([
                api.get('/analytics/growth-trends'),
                api.get('/analytics/vitality')
            ]);
            return { trends: trends.data, vitality: vitality.data };
        },
        enabled: activeTab === 'growth'
    });

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-PK', {
            style: 'currency',
            currency: 'PKR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount || 0);
    };

    const generatePDF = (type = 'master') => {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const timestamp = format(new Date(), 'yyyy-MM-dd HH:mm');

        // Minimalist Header
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text('SHIFAHUB', 14, 25);
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text(`${type.toUpperCase()} ANALYTICS REPORT`, 14, 32);
        
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text(`Generated: ${timestamp}`, 14, 38);
        doc.text(`Period: ${dateRange === 'custom' ? `${customDates.start} to ${customDates.end}` : `${dateRange} Days Analysis`}`, 14, 43);

        // Header Line separator
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.line(14, 48, pageWidth - 14, 48);

        if (type === 'master') {
            // Master Summary Section
            doc.setTextColor(0, 0, 0);
            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.text('Executive Financial Summary', 14, 60);

            const summaryRows = [
                ['Total Sales Revenue', formatCurrency(summaryData?.summary?.totalSales)],
                ['Gross Profit', formatCurrency(summaryData?.summary?.grossProfit)],
                ['Operating Expenses', formatCurrency(summaryData?.summary?.totalExpenses)],
                ['Net Profit', formatCurrency(summaryData?.summary?.netProfit)],
                ['Profit Margin', `${((summaryData?.summary?.netProfit / summaryData?.summary?.totalSales) * 100 || 0).toFixed(2)}%`],
                ['Total Transactions', summaryData?.summary?.totalTransactions?.toString() || '0']
            ];

            autoTable(doc, {
                startY: 65,
                head: [['Financial Metric', 'Value']],
                body: summaryRows,
                theme: 'striped',
                headStyles: { 
                    fillColor: [248, 250, 252], 
                    textColor: [0, 0, 0],
                    fontSize: 9, 
                    cellPadding: 4,
                    lineColor: [0, 0, 0],
                    lineWidth: { bottom: 0.2 }
                },
                bodyStyles: { fontSize: 9, cellPadding: 3, textColor: [50, 50, 50] },
                margin: { left: 14, right: 14 }
            });

            // Growth Insights
            if (growthData?.vitality) {
                const nextY = (doc).lastAutoTable.finalY + 15;
                doc.setFontSize(12);
                doc.setTextColor(0, 0, 0);
                doc.text('Business Vitality Indices', 14, nextY);
                const vitalityRows = [
                    ['Inventory Turnover Ratio', growthData.vitality.turnoverRatio?.toString() || '0'],
                    ['Market Resilience Score', 'High Resilience'],
                    ['Estimated Inventory Valuation', formatCurrency(growthData.vitality.inventoryValue)]
                ];
                autoTable(doc, {
                    startY: nextY + 5,
                    body: vitalityRows,
                    theme: 'plain',
                    bodyStyles: { fontSize: 9, fontStyle: 'bold', textColor: [0, 0, 0] }
                });
            }
        }

        if (type === 'medicine' || type === 'master') {
            const startY = type === 'master' ? (doc).lastAutoTable.finalY + 15 : 60;
            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(0, 0, 0);
            doc.text('Medicine-Wise Performance Audit', 14, startY);

            const tableRows = (medAuditData?.report || []).map(row => [
                row.name.toUpperCase(),
                row.totalQuantity.toString(),
                formatCurrency(row.totalRevenue),
                formatCurrency(row.totalProfit),
                `${((row.totalProfit / row.totalRevenue) * 100 || 0).toFixed(1)}%`
            ]);

            if (tableRows.length > 0) {
                autoTable(doc, {
                    startY: startY + 5,
                    head: [['Medicine Description', 'Qty Sold', 'Revenue', 'Profit', 'Margin']],
                    body: tableRows,
                    theme: 'grid',
                    headStyles: { 
                        fillColor: [248, 250, 252], 
                        textColor: [0, 0, 0],
                        fontSize: 8,
                        fontStyle: 'bold',
                        lineColor: [0, 0, 0],
                        lineWidth: { bottom: 0.1 }
                    },
                    styles: { 
                        fontSize: 8,
                        cellPadding: 3,
                        lineColor: [230, 230, 230]
                    },
                    columnStyles: {
                        0: { fontStyle: 'bold' }
                    }
                });
            } else {
                doc.setFontSize(10);
                doc.setFont('helvetica', 'italic');
                doc.text('No medicine sales data found for the selected period.', 14, startY + 10);
            }
        }

        if (type === 'company' || type === 'master') {
            const startY = (doc).lastAutoTable?.finalY ? (doc).lastAutoTable.finalY + 15 : 60;
            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(0, 0, 0);
            doc.text('Company-Wise Contribution Audit', 14, startY);

            const tableRows = (companyAuditData?.report || []).map(row => [
                row.name.toUpperCase(),
                row.totalQuantity.toString(),
                formatCurrency(row.totalRevenue),
                formatCurrency(row.totalProfit)
            ]);

            if (tableRows.length > 0) {
                autoTable(doc, {
                    startY: startY + 5,
                    head: [['Company / Manufacturer', 'Qty Sold', 'Total Revenue', 'Total Profit']],
                    body: tableRows,
                    theme: 'striped',
                    headStyles: { 
                        fillColor: [248, 250, 252], 
                        textColor: [0, 0, 0],
                        fontSize: 8,
                        lineColor: [0, 0, 0],
                        lineWidth: { bottom: 0.1 }
                    },
                    styles: { fontSize: 8, cellPadding: 3 }
                });
            } else {
                doc.setFontSize(10);
                doc.setFont('helvetica', 'italic');
                doc.text('No company sales data found for the selected period.', 14, startY + 10);
            }
        }

        // Footer note
        const finalY = (doc).lastAutoTable?.finalY || 100;
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text('Electronic Health Records powered by ShifaHub Digital Systems', pageWidth / 2, 282, { align: 'center' });
        
        doc.setFontSize(6.5);
        doc.setTextColor(200, 200, 200);
        doc.text('SOFTWARE BY : NH TECHLABS', pageWidth / 2, 288, { align: 'center' });

        doc.save(`ShifaHub_${type.toUpperCase()}_Report_${format(new Date(), 'yyyyMMdd')}.pdf`);

    };

    const tabs = [
        { id: 'summary', label: isRtl ? 'خلاصہ' : 'Overview', icon: BarChart3 },
        { id: 'p&l', label: isRtl ? 'نفع اور نقصان' : 'P&L Analytics', icon: TrendingUp },
        { id: 'audit', label: isRtl ? 'آڈٹ' : 'Detailed Audit', icon: ShieldCheck },
        { id: 'growth', label: isRtl ? 'گروتھ' : 'Growth Trajectory', icon: Activity }
    ];

    const isLoading = summaryLoading || profitLoading || medAuditLoading || companyAuditLoading;

    if (isLoading) return <LoadingSkeleton />;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-8 pb-20 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            <ReportTabs />

            {/* Command Header */}
            <div className="bg-slate-900 p-10 rounded-[3.5rem] text-white relative shadow-2xl shadow-indigo-100">
                <div className="absolute top-0 right-0 p-20 opacity-10 blur-3xl bg-indigo-500 w-96 h-96 rounded-full -mr-48 -mt-48" />

                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                    <div className="flex items-center gap-6">
                        <button
                            onClick={() => navigate('/dashboard/reports')}
                            className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center hover:bg-white/20 transition-all border border-white/10"
                        >
                            <ArrowLeft className={`w-6 h-6 ${isRtl ? 'rotate-180' : ''}`} />
                        </button>
                        <div>
                            <h1 className="text-4xl font-black italic tracking-tight">Sales & Profitability</h1>
                            <p className="text-indigo-200/60 font-bold text-xs uppercase tracking-[0.3em] mt-1">Multi-Dimensional Performance Engine</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                        <div className="flex bg-white/10 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
                            {['1', '7', '30', 'this-month', 'custom'].map((range) => (
                                <button
                                    key={range}
                                    onClick={() => setDateRange(range)}
                                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${dateRange === range ? 'bg-indigo-600 text-white shadow-lg' : 'text-indigo-200 hover:text-white'}`}
                                >
                                    {range === '1' ? 'Today' : range === 'this-month' ? 'Month' : range === 'custom' ? 'Custom' : `${range}D`}
                                </button>
                            ))}
                        </div>

                        <div className="relative group/dl">
                            <button className="flex items-center gap-3 px-6 py-4 bg-white text-indigo-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all shadow-xl shadow-indigo-900/20">
                                <Download className="w-4 h-4" />
                                {isRtl ? 'رپورٹ ڈاؤن لوڈ کریں' : 'Export Intelligence'}
                            </button>

                            <div className="absolute top-full right-0 mt-3 w-64 bg-white rounded-3xl shadow-2xl border border-slate-100 opacity-0 invisible group-hover/dl:opacity-100 group-hover/dl:visible transition-all z-50 p-2 overflow-hidden">
                                <button onClick={() => generatePDF('master')} className="w-full text-left px-5 py-4 hover:bg-slate-50 rounded-2xl transition-all flex items-center gap-3">
                                    <Activity className="w-4 h-4 text-indigo-600" />
                                    <div className="flex flex-col">
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-tight">Master Summary</span>
                                        <span className="text-[8px] text-slate-400 font-bold tracking-widest uppercase">Full Business Vitality</span>
                                    </div>
                                </button>
                                <button onClick={() => generatePDF('medicine')} className="w-full text-left px-5 py-4 hover:bg-slate-50 rounded-2xl transition-all flex items-center gap-3">
                                    <Package className="w-4 h-4 text-emerald-600" />
                                    <div className="flex flex-col">
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-tight">Medicine Audit</span>
                                        <span className="text-[8px] text-slate-400 font-bold tracking-widest uppercase">SKU level performance</span>
                                    </div>
                                </button>
                                <button onClick={() => generatePDF('company')} className="w-full text-left px-5 py-4 hover:bg-slate-50 rounded-2xl transition-all flex items-center gap-3">
                                    <Building2 className="w-4 h-4 text-amber-600" />
                                    <div className="flex flex-col">
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-tight">Company Audit</span>
                                        <span className="text-[8px] text-slate-400 font-bold tracking-widest uppercase">Manufacturer Contribution</span>
                                    </div>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {dateRange === 'custom' && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="relative z-10 mt-8 flex gap-4 bg-white/5 p-4 rounded-2xl border border-white/10 w-fit"
                    >
                        <input type="date" value={customDates.start} onChange={e => setCustomDates(prev => ({ ...prev, start: e.target.value }))} className="bg-transparent border-none text-white font-bold text-sm focus:ring-0" />
                        <span className="text-white/20 font-black">-</span>
                        <input type="date" value={customDates.end} onChange={e => setCustomDates(prev => ({ ...prev, end: e.target.value }))} className="bg-transparent border-none text-white font-bold text-sm focus:ring-0" />
                    </motion.div>
                )}
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-3 px-8 py-4 rounded-[1.5rem] font-black text-sm transition-all whitespace-nowrap shadow-sm border ${activeTab === tab.id
                            ? 'bg-white border-indigo-100 text-indigo-600 shadow-indigo-100/50 scale-105'
                            : 'bg-slate-50 border-transparent text-slate-400 hover:bg-white hover:border-slate-100'
                            }`}
                    >
                        <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'text-indigo-600' : 'text-slate-400'}`} />
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                >
                    {activeTab === 'summary' && renderSummaryTab()}
                    {activeTab === 'p&l' && renderPLTab()}
                    {activeTab === 'audit' && renderAuditTab()}
                    {activeTab === 'growth' && renderGrowthTab()}
                </motion.div>
            </AnimatePresence>
        </motion.div>
    );

    function renderSummaryTab() {
        return (
            <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[
                        { label: 'Revenue', val: summaryData?.summary?.totalSales, icon: DollarSign, color: 'indigo' },
                        { label: 'Net Profit', val: summaryData?.summary?.netProfit, icon: TrendingUp, color: 'emerald' },
                        { label: 'Expenses', val: summaryData?.summary?.totalExpenses, icon: TrendingDown, color: 'rose' },
                        { label: 'Transactions', val: summaryData?.summary?.totalTransactions, icon: Activity, color: 'amber', isCurrency: false }
                    ].map((stat, i) => (
                        <div
                            key={i}
                            onClick={() => {
                                if (stat.label === 'Revenue') setActiveTab('summary');
                                if (stat.label === 'Net Profit' || stat.label === 'Expenses') setActiveTab('p&l');
                                if (stat.label === 'Transactions') setActiveTab('audit');
                            }}
                            className={`p-8 bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/20 group hover:-translate-y-2 transition-all cursor-pointer hover:border-indigo-200`}
                        >
                            <div className={`w-12 h-12 rounded-2xl bg-${stat.color}-50 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                                <stat.icon className={`text-${stat.color}-600 w-6 h-6`} />
                            </div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
                            <p className={`text-2xl font-black text-slate-900`}>
                                {stat.isCurrency === false ? stat.val : formatCurrency(stat.val)}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/20">
                    <h3 className="text-2xl font-black text-slate-900 mb-10 tracking-tight italic">Performance Pulse</h3>
                    <div className="h-[400px] w-full relative">
                        {chartsReady && (
                            <ResponsiveContainer width="100%" aspect={1.5} minWidth={10} minHeight={10} debounce={200}>
                                <AreaChart data={summaryData?.chartData}>
                                    <defs>
                                        <linearGradient id="colorPulse" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1} />
                                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis
                                        dataKey="date"
                                        tickFormatter={(str) => format(new Date(str), 'dd MMM')}

                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 900 }}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 900 }}
                                        tickFormatter={(val) => `Rs.${val / 1000}k`}
                                    />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.1)' }}
                                        formatter={(val) => formatCurrency(val)}
                                    />
                                    <Area type="monotone" dataKey="sales" stroke="#6366f1" strokeWidth={4} fillOpacity={1} fill="url(#colorPulse)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </div>
            </div>
        )
    }

    function renderPLTab() {
        return (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/20">
                        <h3 className="text-2xl font-black text-slate-900 mb-10 tracking-tight italic">Profitability Trends</h3>
                        <div className="h-[500px] w-full relative">
                            {chartsReady && (
                                <ResponsiveContainer width="100%" aspect={1} minWidth={10} minHeight={10} debounce={200}>
                                    <AreaChart data={profitData?.chartData}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                        <XAxis
                                            dataKey="date"
                                            tickFormatter={(str) => format(new Date(str), 'dd MMM')}

                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 900 }}
                                        />
                                        <YAxis
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 900 }}
                                        />
                                        <Tooltip formatter={(val) => formatCurrency(val)} />
                                        <Area type="monotone" dataKey="profit" name="Gross Profit" stroke="#10b981" strokeWidth={3} fill="#10b98120" />
                                        <Area type="monotone" dataKey="netProfit" name="Net Profit" stroke="#3b82f6" strokeWidth={4} fill="#3b82f640" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>
                </div>

                <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/20">
                    <h3 className="text-2xl font-black text-slate-900 mb-10 tracking-tight italic">Logic Breakdown</h3>
                    <div className="space-y-8">
                        <PLBreakdownItem label="Revenue (Gross)" val={profitData?.summary?.totalRevenue} color="indigo" />
                        <PLBreakdownItem label="COGS (Stock Cost)" val={profitData?.summary?.totalCOGS} color="orange" isNegative />
                        <PLBreakdownItem label="Operating Expenses" val={profitData?.summary?.totalExpenses} color="rose" isNegative />
                        <div className="pt-6 border-t border-slate-100">
                            <PLBreakdownItem label="Net Profit (Take Home)" val={profitData?.summary?.netProfit} color="emerald" isBold />
                        </div>
                    </div>

                    <div className="mt-12 p-8 bg-indigo-50 rounded-[2.5rem] border border-indigo-100 relative group overflow-hidden">
                        <Zap className="absolute -right-4 -bottom-4 w-24 h-24 text-indigo-500/10 group-hover:rotate-12 transition-transform" />
                        <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-2">Efficiency Index</p>
                        <p className="text-3xl font-black text-slate-900">{profitData?.summary?.netMarginPercent || 0}%</p>
                        <p className="text-xs text-slate-500 font-bold mt-2">Current Net Margin Ratio</p>
                    </div>
                </div>
            </div>
        )
    }

    function renderAuditTab() {
        return (
            <div className="space-y-8">
                <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl shadow-slate-200/20">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-12">
                        <div>
                            <h3 className="text-3xl font-black text-slate-900 tracking-tight italic leading-none">Sales Auditor</h3>
                            <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-2">{auditGroupBy === 'manufacturer' ? 'Company' : 'Medicine'}-wise Performance</p>
                        </div>

                        <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
                            <button
                                onClick={() => setAuditGroupBy('manufacturer')}
                                className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${auditGroupBy === 'manufacturer' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                By Company
                            </button>
                            <button
                                onClick={() => setAuditGroupBy('medicine')}
                                className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${auditGroupBy === 'medicine' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                By Medicine
                            </button>
                        </div>
                    </div>

                    <div className="h-[450px] w-full relative">
                        {chartsReady && (
                            <ResponsiveContainer width="100%" aspect={1.2} minWidth={10} minHeight={10} debounce={200}>
                                <BarChart data={(auditGroupBy === 'manufacturer' ? companyAuditData : medAuditData)?.report?.slice(0, 10)}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 900 }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 900 }} />
                                    <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.1)' }} />
                                    <Bar dataKey="totalRevenue" name="Revenue" radius={[12, 12, 0, 0]} barSize={40}>
                                        {(auditGroupBy === 'manufacturer' ? companyAuditData : medAuditData)?.report?.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={index === 0 ? '#6366f1' : '#e2e8f0'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>

                    <div className="overflow-x-auto mt-12 rounded-[2rem] border border-slate-50">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">{auditGroupBy === 'manufacturer' ? 'Company' : 'Product'}</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Qty Sold</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Gross Rev</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Net Profit</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {(auditGroupBy === 'manufacturer' ? companyAuditData : medAuditData)?.report?.map((row, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center">
                                                    {auditGroupBy === 'manufacturer' ? <Building2 className="w-4 h-4 text-slate-500" /> : <Package className="w-4 h-4 text-slate-500" />}
                                                </div>
                                                <span className="font-black text-slate-800 tracking-tight">{row.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 font-bold text-slate-500">{row.totalQuantity} Units</td>
                                        <td className="px-8 py-6 font-black text-slate-900">{formatCurrency(row.totalRevenue)}</td>
                                        <td className="px-8 py-6 font-black text-emerald-600">{formatCurrency(row.totalProfit)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        )
    }

    function renderGrowthTab() {
        if (!growthData) return <Skeleton height="500px" borderRadius="3rem" />;
        const trends = growthData.trends;
        const vitality = growthData.vitality;

        return (
            <div className="space-y-8">
                <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-xl shadow-slate-200/20">
                    <h3 className="text-3xl font-black text-slate-900 tracking-tight italic mb-12 flex items-center gap-4">
                        <TrendingUp className="w-8 h-8 text-indigo-600" />
                        6-Month trajectory
                    </h3>
                    <div className="h-[500px] w-full relative">
                        {chartsReady && (
                            <ResponsiveContainer width="100%" aspect={1.5} minWidth={10} minHeight={10} debounce={200}>
                                <ComposedChart data={trends}>
                                    <defs>
                                        <linearGradient id="colorGrowth" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 900 }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 900 }} />
                                    <Tooltip
                                        content={({ active, payload }) => {
                                            if (active && payload && payload.length) {
                                                const d = payload[0].payload;
                                                return (
                                                    <div className="bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl text-white min-w-[250px]">
                                                        <p className="text-sm font-black text-indigo-400 mb-4">{d.month} {d.year}</p>
                                                        <div className="space-y-2">
                                                            <div className="flex justify-between font-bold text-xs"><span className="text-slate-400">REV:</span> <span>{formatCurrency(d.revenue)}</span></div>
                                                            <div className="flex justify-between font-black text-sm"><span className="text-slate-400">PROFIT:</span> <span className="text-emerald-400">{formatCurrency(d.profit)}</span></div>
                                                        </div>
                                                    </div>
                                                )
                                            }
                                            return null;
                                        }}
                                    />
                                    <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={4} fill="url(#colorGrowth)" />
                                    <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={4} dot={{ r: 6, fill: '#10b981', stroke: '#fff', strokeWidth: 3 }} />
                                </ComposedChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-xl shadow-slate-200/20">
                        <div className="flex items-center gap-6 mb-10">
                            <div className="w-16 h-16 bg-shifa-blue/10 rounded-2xl flex items-center justify-center">
                                <RefreshCcw className="text-shifa-blue w-8 h-8" />
                            </div>
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight italic">Inventory Turnover</h3>
                                <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Asset Liquidity Index</p>
                            </div>
                        </div>

                        <div className="flex flex-col md:flex-row items-center gap-12">
                            <div className="relative w-48 h-48 flex items-center justify-center">
                                <svg className="w-full h-full transform -rotate-90">
                                    <circle cx="96" cy="96" r="88" stroke="#f1f5f9" strokeWidth="16" fill="transparent" />
                                    <circle
                                        cx="96" cy="96" r="88" stroke="#6366f1" strokeWidth="16" fill="transparent"
                                        strokeDasharray={552}
                                        strokeDashoffset={552 - (552 * Math.min(vitality?.turnoverRatio || 0, 10)) / 10}
                                        strokeLinecap="round"
                                    />
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <span className="text-5xl font-black text-slate-900 tracking-tight">{vitality?.turnoverRatio || 0}</span>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ratio</span>
                                </div>
                            </div>
                            <div className="flex-1 space-y-4">
                                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                                    <p className="text-xs text-slate-600 font-bold leading-relaxed">{vitality?.message}</p>
                                </div>
                                <div className="p-6 bg-indigo-50 rounded-3xl border border-indigo-100">
                                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">WAC Asset Valuation</p>
                                    <p className="text-2xl font-black text-indigo-900">{formatCurrency(vitality?.inventoryValue)}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-900 p-12 rounded-[4rem] text-white shadow-2xl relative overflow-hidden group">
                        <Globe className="absolute -right-12 -bottom-12 w-64 h-64 text-indigo-500/10 group-hover:rotate-12 transition-transform" />
                        <h3 className="text-4xl font-black italic tracking-tight uppercase mb-2">Market IQ</h3>
                        <p className="text-indigo-200/60 font-bold mb-10 max-w-sm">Advanced insights into store resilience and market positioning.</p>

                        <div className="space-y-6 relative z-10">
                            {[
                                { label: 'Market Resilience', p: '88%' },
                                { label: 'Inventory Efficiency', p: '92%' },
                                { label: 'Cashflow Hygiene', p: '76%' }
                            ].map((item, idx) => (
                                <div key={idx} className="space-y-2">
                                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest opacity-40"><span>{item.label}</span> <span>{item.p}</span></div>
                                    <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                                        <div className="h-full bg-indigo-500" style={{ width: item.p }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        )
    }
};

const PLBreakdownItem = ({ label, val, color, isNegative, isBold }) => (
    <div className="space-y-2 group">
        <div className="flex justify-between items-end">
            <span className={`text-xs font-bold ${isBold ? 'text-slate-800' : 'text-slate-500'}`}>{label}</span>
            <span className={`text-sm font-black ${isNegative ? 'text-slate-400' : 'text-slate-900'}`}>{isNegative ? '-' : ''}{new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(val || 0)}</span>
        </div>
        <div className="h-2 bg-slate-50 rounded-full overflow-hidden">
            <motion.div
                initial={{ width: 0 }}
                animate={{ width: val > 0 ? '100%' : '10%' }}
                className={`h-full bg-${color}-500 opacity-60 group-hover:opacity-100 transition-opacity`}
            />
        </div>
    </div>
);

const LoadingSkeleton = () => (
    <div className="space-y-8 p-10 animate-pulse">
        <div className="h-48 bg-slate-200 rounded-[3.5rem]" />
        <div className="flex gap-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-14 w-32 bg-slate-100 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-40 bg-slate-100 rounded-[2.5rem]" />)}
        </div>
        <div className="h-96 bg-white rounded-[3.5rem] border border-slate-100" />
    </div>
);

export default SalesAnalytics;
