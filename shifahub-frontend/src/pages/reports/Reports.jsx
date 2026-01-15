// src/pages/reports/Reports.jsx
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    BarChart3,
    TrendingUp,
    TrendingDown,
    Calendar,
    DollarSign,
    Package,
    AlertTriangle,
    Award,
    Download
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Skeleton from '../../components/ui/Skeleton';

import moment from 'moment';
import InventoryReports from '../inventory/InventoryReports';

const Reports = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const [dateRange, setDateRange] = React.useState('30'); // Default to 30 days to ensure data is visible
    const [customStart, setCustomStart] = React.useState(new Date().toISOString().split('T')[0]);
    const [customEnd, setCustomEnd] = React.useState(new Date().toISOString().split('T')[0]);
    const [activeTab, setActiveTab] = useState('sales'); // 'sales', 'inventory'

    // Fetch store settings for default range
    const { data: store } = useQuery({
        queryKey: ['my-store'],
        queryFn: async () => {
            const res = await api.get('/store/me');
            return res.data;
        }
    });

    // Handle default range from store settings (React Query v5 compliant)
    React.useEffect(() => {
        if (store?.defaultReportRange) {
            setDateRange(store.defaultReportRange);
        }
    }, [store]);

    // Fetch daily/range sales report
    const { data: dailyReport, isLoading: dailyLoading } = useQuery({
        queryKey: ['sales-report', dateRange, customStart, customEnd],
        queryFn: async () => {
            let url = '/report/daily-sales';
            if (dateRange === 'custom') {
                url += `?startDate=${customStart}&endDate=${customEnd}`;
            } else if (dateRange === '1') {
                url += `?date=${new Date().toISOString().split('T')[0]}`;
            } else if (dateRange === 'this-month') {
                const start = moment().startOf('month').format('YYYY-MM-DD');
                const end = moment().endOf('month').format('YYYY-MM-DD');
                url += `?startDate=${start}&endDate=${end}`;
            } else if (dateRange === 'last-month') {
                const start = moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD');
                const end = moment().subtract(1, 'month').endOf('month').format('YYYY-MM-DD');
                url += `?startDate=${start}&endDate=${end}`;
            } else {
                const end = new Date();
                const start = new Date();
                start.setDate(end.getDate() - parseInt(dateRange) + 1);
                url += `?startDate=${start.toISOString().split('T')[0]}&endDate=${end.toISOString().split('T')[0]}`;
            }
            const res = await api.get(url);
            return res.data;
        }
    });

    // Fetch profit/loss report
    const { data: profitReport, isLoading: profitLoading } = useQuery({
        queryKey: ['profit-loss', dateRange, customStart, customEnd],
        queryFn: async () => {
            let url = '/report/profit-loss';
            if (dateRange === 'custom') {
                url += `?startDate=${customStart}&endDate=${customEnd}`;
            } else if (dateRange === 'this-month') {
                const start = moment().startOf('month').format('YYYY-MM-DD');
                const end = moment().endOf('month').format('YYYY-MM-DD');
                url += `?startDate=${start}&endDate=${end}`;
            } else if (dateRange === 'last-month') {
                const start = moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD');
                const end = moment().subtract(1, 'month').endOf('month').format('YYYY-MM-DD');
                url += `?startDate=${start}&endDate=${end}`;
            } else if (dateRange !== '1') {
                const end = new Date();
                const start = new Date();
                start.setDate(end.getDate() - parseInt(dateRange) + 1);
                url += `?startDate=${start.toISOString().split('T')[0]}&endDate=${end.toISOString().split('T')[0]}`;
            }
            const res = await api.get(url);
            return res.data;
        }
    });

    // Fetch expiry loss report
    const { data: expiryReport, isLoading: expiryLoading } = useQuery({
        queryKey: ['expiry-loss', dateRange, customStart, customEnd],
        queryFn: async () => {
            let url = '/report/expiry-loss';
            if (dateRange === 'custom') {
                url += `?startDate=${customStart}&endDate=${customEnd}`;
            } else if (dateRange === 'this-month') {
                const start = moment().startOf('month').format('YYYY-MM-DD');
                const end = moment().endOf('month').format('YYYY-MM-DD');
                url += `?startDate=${start}&endDate=${end}`;
            } else if (dateRange === 'last-month') {
                const start = moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD');
                const end = moment().subtract(1, 'month').endOf('month').format('YYYY-MM-DD');
                url += `?startDate=${start}&endDate=${end}`;
            } else if (dateRange !== '1') {
                const end = new Date();
                const start = new Date();
                start.setDate(end.getDate() - parseInt(dateRange) + 1);
                url += `?startDate=${start.toISOString().split('T')[0]}&endDate=${end.toISOString().split('T')[0]}`;
            }
            const res = await api.get(url);
            return res.data;
        }
    });

    // Fetch top selling medicines
    const { data: topSelling, isLoading: topSellingLoading } = useQuery({
        queryKey: ['top-selling', dateRange, customStart, customEnd],
        queryFn: async () => {
            let url = '/report/top-selling?limit=5';
            if (dateRange === 'custom') {
                url += `&startDate=${customStart}&endDate=${customEnd}`;
            } else if (dateRange === 'this-month') {
                const start = moment().startOf('month').format('YYYY-MM-DD');
                const end = moment().endOf('month').format('YYYY-MM-DD');
                url += `&startDate=${start}&endDate=${end}`;
            } else if (dateRange === 'last-month') {
                const start = moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD');
                const end = moment().subtract(1, 'month').endOf('month').format('YYYY-MM-DD');
                url += `&startDate=${start}&endDate=${end}`;
            } else if (dateRange !== '1') {
                const end = new Date();
                const start = new Date();
                start.setDate(end.getDate() - parseInt(dateRange) + 1);
                url += `&startDate=${start.toISOString().split('T')[0]}&endDate=${end.toISOString().split('T')[0]}`;
            }
            const res = await api.get(url);
            return res.data;
        }
    });

    const isAnyLoading = dailyLoading || profitLoading || expiryLoading || topSellingLoading;

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-PK', {
            style: 'currency',
            currency: 'PKR',
            minimumFractionDigits: 0
        }).format(amount);
    };

    const downloadReport = () => {
        const doc = new jsPDF();
        const primaryColor = [13, 110, 253]; // Shifa Blue
        const secondaryColor = [71, 85, 105]; // Slate 600
        const pageWidth = doc.internal.pageSize.getWidth();

        let rangeText = '';
        if (dateRange === 'custom') {
            rangeText = `${customStart} to ${customEnd}`;
        } else if (dateRange === 'this-month') {
            rangeText = 'This Month';
        } else if (dateRange === 'last-month') {
            rangeText = 'Last Month';
        } else if (dateRange === '1') {
            rangeText = 'Today';
        } else {
            rangeText = `Last ${dateRange} Days`;
        }

        // 1. Premium Header Bar
        doc.setFillColor(...primaryColor);
        doc.rect(0, 0, pageWidth, 40, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(24);
        doc.setFont('helvetica', 'bold');
        doc.text('SHIFAHUB BUSINESS REPORT', 14, 25);

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text('OFFICIAL PERFORMANCE ANALYSIS', 14, 32);

        // 2. Store Info Block
        doc.setTextColor(40);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text(store?.name || 'SHIFA PHARMACY', 14, 55);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Report Period: ${rangeText}`, 14, 62);
        doc.text(`Generated On: ${new Date().toLocaleString()}`, 14, 67);
        doc.text(`Generated By: ShifaHub Pro System`, 14, 72);

        // Horizontal Line
        doc.setDrawColor(230);
        doc.line(14, 78, pageWidth - 14, 78);

        // 3. Financial Summary Grid
        doc.setTextColor(...primaryColor);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('FINANCIAL PERFORMANCE SUMMARY', 14, 90);

        const summaryData = [
            ['Total Revenue (Sales)', formatCurrency(dailyReport?.summary?.totalSales || 0)],
            ['Gross Profit', formatCurrency(dailyReport?.summary?.grossProfit || 0)],
            ['Operating Expenses (OpEx)', formatCurrency(dailyReport?.summary?.totalExpenses || 0)],
            ['Net Profit / Loss', formatCurrency(dailyReport?.summary?.netProfit || 0)],
            ['Profit Margin', `${dailyReport?.summary?.netProfit ? ((dailyReport.summary.netProfit / (dailyReport.summary.totalSales || 1)) * 100).toFixed(2) : 0}%`],
            ['Total Tax Collected', formatCurrency(dailyReport?.summary?.totalTax || 0)],
            ['Discounts Provided', formatCurrency(dailyReport?.summary?.totalDiscount || 0)],
            ['Total Transactions', (dailyReport?.summary?.totalTransactions || 0).toString()]
        ];

        autoTable(doc, {
            startY: 95,
            head: [['Operational Metric', 'Amount / Value']],
            body: summaryData,
            theme: 'striped',
            headStyles: { fillColor: primaryColor, fontSize: 10, cellPadding: 4 },
            bodyStyles: { fontSize: 9, cellPadding: 4 },
            columnStyles: {
                0: { cellWidth: 100, fontStyle: 'bold' },
                1: { halign: 'right' }
            }
        });

        // 4. Inventory Insights
        let currentY = doc.lastAutoTable.finalY + 20;
        doc.setTextColor(220, 38, 38); // Red-800
        doc.setFontSize(14);
        doc.text('INVENTORY LOSS ANALYSIS', 14, currentY);

        autoTable(doc, {
            startY: currentY + 5,
            head: [['Loss Category', 'Details']],
            body: [
                ['Expired Batches Count', (expiryReport?.summary?.totalExpiredItems || 0).toString()],
                ['Total Units Lost (Quantity)', (expiryReport?.summary?.totalUnits || 0).toString()],
                ['Estimated Financial Loss', formatCurrency(expiryReport?.summary?.totalLoss || 0)]
            ],
            theme: 'grid',
            headStyles: { fillColor: [220, 38, 38] },
            bodyStyles: { fontSize: 9 },
            columnStyles: { 0: { fontStyle: 'bold' }, 1: { halign: 'right' } }
        });

        // 5. Product Performance
        currentY = doc.lastAutoTable.finalY + 20;
        doc.setTextColor(22, 163, 74); // Green-600
        doc.setFontSize(14);
        doc.text('TOP PERFORMING PRODUCTS', 14, currentY);

        autoTable(doc, {
            startY: currentY + 5,
            head: [['Product Name', 'Category', 'Units Sold', 'Revenue']],
            body: topSelling?.topSellingMedicines?.length > 0
                ? topSelling.topSellingMedicines.map(m => [
                    m.name,
                    m.category,
                    m.totalQuantity.toString(),
                    formatCurrency(m.totalRevenue)
                ])
                : [['No data available', '-', '-', '-']],
            theme: 'striped',
            headStyles: { fillColor: [22, 163, 74] },
            bodyStyles: { fontSize: 9 }
        });

        // 6. Professional Footer
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(150);
            doc.text(`ShifaHub Pro | Electronic Report Confirmation`, 14, 285);
            doc.text(`Page ${i} of ${pageCount}`, pageWidth - 30, 285);
            doc.setDrawColor(240);
            doc.line(14, 280, pageWidth - 14, 280);
        }

        doc.save(`ShifaHub_Report_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    const rangeOptions = [
        { value: '1', label: isRtl ? 'آج' : 'Daily' },
        { value: '7', label: isRtl ? '7 دن' : '7 Days' },
        { value: '30', label: isRtl ? '30 دن' : '30 Days' },
        { value: 'this-month', label: isRtl ? 'اس مہینے' : 'This Month' },
        { value: 'last-month', label: isRtl ? 'پچھلا مہینہ' : 'Last Month' },
        { value: 'custom', label: isRtl ? 'مخصوص' : 'Custom' },
    ];

    const handleRangeChange = (val) => {
        if (val === 'this-month' || val === 'last-month') {
            setDateRange(val);
        } else if (val === 'custom') {
            setDateRange('custom');
        } else {
            setDateRange(val);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`space-y-8 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <BarChart3 className="text-shifa-blue w-10 h-10" />
                        {isRtl ? 'رپورٹس اور تجزیہ' : 'Reports & Analytics'}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1 ml-1">
                        {isRtl ? 'اپنے کاروبار کی کارکردگی کا جائزہ لیں' : 'Track your business performance'}
                    </p>
                </div>
                {/* Tabs */}
                <div className="flex bg-slate-100 p-1.5 rounded-2xl">
                    <button
                        onClick={() => setActiveTab('sales')}
                        className={`px-6 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'sales' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        {isRtl ? 'فروخت کی رپورٹس' : 'Sales Analytics'}
                    </button>
                    <button
                        onClick={() => setActiveTab('inventory')}
                        className={`px-6 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'inventory' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        {isRtl ? 'انوینٹری کی رپورٹس' : 'Inventory Reports'}
                    </button>
                </div>
            </div>

            {activeTab === 'inventory' ? (
                <InventoryReports />
            ) : (
                <>
                    {/* Sales Report Content */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        {/* Existing Download Button Logic moved here if specific to sales */}
                        <div className="flex-1"></div> {/* Spacer */}
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={downloadReport}
                            disabled={isAnyLoading}
                            className="bg-slate-900 text-white font-black px-6 py-3.5 rounded-2xl shadow-xl shadow-slate-900/10 flex items-center gap-2 hover:bg-slate-800 transition-all disabled:opacity-50"
                        >
                            <Download className="w-5 h-5" />
                            {isRtl ? 'مکمل رپورٹ ڈاؤن لوڈ کریں' : 'Download Sales Report'}
                        </motion.button>
                    </div>

                    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div className="flex items-center gap-3">
                            <Calendar className="text-shifa-blue w-7 h-7" />
                            <h2 className="text-xl font-black text-slate-800">
                                {isRtl ? 'رپورٹ کا دورانیہ منتخب کریں' : 'Select Report Period'}
                            </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <div className="flex bg-slate-100 p-1.5 rounded-2xl">
                                {rangeOptions.map((opt) => (
                                    <button
                                        key={opt.value}
                                        onClick={() => handleRangeChange(opt.value)}
                                        className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${((dateRange === opt.value) || (opt.value === 'custom' && dateRange === 'custom'))
                                            ? 'bg-white text-shifa-blue shadow-sm'
                                            : 'text-slate-500 hover:text-slate-700'
                                            }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>

                            {dateRange === 'custom' && (
                                <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-4">
                                    <input
                                        type="date"
                                        value={customStart}
                                        onChange={(e) => setCustomStart(e.target.value)}
                                        className="px-3 py-2 border border-slate-200 rounded-xl font-bold text-xs text-slate-700"
                                    />
                                    <span className="text-slate-400 font-bold px-1">To</span>
                                    <input
                                        type="date"
                                        value={customEnd}
                                        onChange={(e) => setCustomEnd(e.target.value)}
                                        className="px-3 py-2 border border-slate-200 rounded-xl font-bold text-xs text-slate-700"
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
                        {[
                            { label: isRtl ? 'کل فروخت' : 'Total Revenue', value: dailyReport?.summary?.totalSales, color: 'text-shifa-blue', bg: 'bg-shifa-blue/10', border: 'border-shifa-blue/20' },
                            { label: isRtl ? 'خام منافع' : 'Gross Profit', value: dailyReport?.summary?.grossProfit, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
                            { label: isRtl ? 'اخراجات' : 'Expenses', value: dailyReport?.summary?.totalExpenses, color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-100' },
                            { label: isRtl ? 'خالص منافع' : 'Net Profit', value: dailyReport?.summary?.netProfit, color: 'text-shifa-green', bg: 'bg-shifa-green/10', border: 'border-shifa-green/20' },
                            { label: isRtl ? 'رعایت' : 'Discounts', value: dailyReport?.summary?.totalDiscount, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100' }
                        ].map((stat, i) => (
                            <motion.div
                                key={i}
                                whileHover={{ y: -5 }}
                                className={`p-6 ${stat.bg} ${stat.border} rounded-[2.5rem] border group hover:shadow-lg transition-all`}
                            >
                                <p className="text-[10px] font-bold text-slate-600 mb-2 uppercase tracking-tight">{stat.label}</p>
                                {dailyLoading ? (
                                    <Skeleton width="100%" height="2rem" />
                                ) : (
                                    <p className={`text-xl font-black ${stat.color}`}>
                                        {stat.isCurrency === false ? (stat.value || 0) : formatCurrency(stat.value || 0)}
                                    </p>
                                )}
                            </motion.div>
                        ))}
                    </div>


                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/30">
                            <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3 mb-6">
                                <TrendingUp className="text-shifa-green w-7 h-7" />
                                {isRtl ? 'منافع کی تفصیلات' : 'Profitability Details'}
                            </h2>

                            {profitLoading ? (
                                <div className="space-y-4">
                                    {[1, 2, 3].map(i => (
                                        <div key={i} className="flex justify-between items-center p-5 bg-slate-50 rounded-2xl">
                                            <Skeleton width="100px" height="1rem" />
                                            <Skeleton width="120px" height="1.5rem" />
                                        </div>
                                    ))}
                                </div>
                            ) : (

                                <div className="space-y-4">
                                    <div className="flex justify-between items-center p-5 bg-slate-50 rounded-2xl">
                                        <span className="font-bold text-slate-600">{isRtl ? 'کل آمدنی' : 'Total Revenue'}</span>
                                        <span className="font-black text-shifa-blue text-xl">{formatCurrency(profitReport?.summary?.totalRevenue || 0)}</span>
                                    </div>
                                    <div className="flex justify-between items-center p-5 bg-slate-50 rounded-2xl">
                                        <span className="font-bold text-slate-600">{isRtl ? 'کل لاگت' : 'Total Cost'}</span>
                                        <span className="font-black text-orange-600 text-xl">{formatCurrency(profitReport?.summary?.totalCost || 0)}</span>
                                    </div>
                                    <div className="flex justify-between items-center p-5 bg-shifa-blue/5 rounded-2xl border-2 border-shifa-blue/10">
                                        <span className="font-bold text-slate-700">{isRtl ? 'منافع کا مارجن' : 'Profit Margin'}</span>
                                        <span className="font-black text-shifa-blue text-2xl">{profitReport?.summary?.profitMargin?.toFixed(2) || 0}%</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/30">
                            <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3 mb-6">
                                <AlertTriangle className="text-red-500 w-7 h-7" />
                                {isRtl ? 'اسٹاک کا نقصان' : 'Inventory Loss (Expiry)'}
                            </h2>

                            {expiryLoading ? (
                                <div className="space-y-4">
                                    {[1, 2, 3].map(i => (
                                        <div key={i} className="flex justify-between items-center p-5 bg-slate-50 rounded-2xl">
                                            <Skeleton width="100px" height="1rem" />
                                            <Skeleton width="120px" height="1.5rem" />
                                        </div>
                                    ))}
                                </div>
                            ) : (

                                <div className="space-y-4">
                                    <div className="flex justify-between items-center p-5 bg-red-50 rounded-2xl border border-red-100">
                                        <span className="font-bold text-slate-600">{isRtl ? 'کل نقصان' : 'Financial Loss'}</span>
                                        <span className="font-black text-red-600 text-2xl">{formatCurrency(expiryReport?.summary?.totalLoss || 0)}</span>
                                    </div>
                                    <div className="flex justify-between items-center p-5 bg-slate-50 rounded-2xl">
                                        <span className="font-bold text-slate-600">{isRtl ? 'ختم شدہ اشیاء' : 'Unique Items'}</span>
                                        <span className="font-black text-slate-700 text-xl">{expiryReport?.summary?.totalExpiredItems || 0}</span>
                                    </div>
                                    <div className="flex justify-between items-center p-5 bg-slate-50 rounded-2xl">
                                        <span className="font-bold text-slate-600">{isRtl ? 'کل یونٹس' : 'Total Quantity'}</span>
                                        <span className="font-black text-slate-700 text-xl">{expiryReport?.summary?.totalUnits || 0}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/30">
                        <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3 mb-6">
                            <Award className="text-yellow-500 w-7 h-7" />
                            {isRtl ? 'بہترین فروخت ہونے والی ادویات' : 'Top Selling Products'}
                        </h2>

                        {topSellingLoading ? (
                            <div className="space-y-3">
                                {[1, 2, 3, 4, 5].map(i => (
                                    <div key={i} className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl">
                                        <div className="flex items-center gap-4">
                                            <Skeleton width="3rem" height="3rem" borderRadius="0.75rem" />
                                            <div>
                                                <Skeleton width="150px" height="1.2rem" className="mb-2" />
                                                <Skeleton width="100px" height="0.8rem" />
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <Skeleton width="100px" height="1.5rem" className="mb-2 ml-auto" />
                                            <Skeleton width="80px" height="0.8rem" className="ml-auto" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : topSelling?.topSellingMedicines?.length > 0 ? (

                            <div className="space-y-3">
                                {topSelling.topSellingMedicines.map((medicine, index) => (
                                    <motion.div
                                        key={index}
                                        whileHover={{ x: 10 }}
                                        className="flex items-center justify-between p-5 bg-slate-50 hover:bg-slate-100 rounded-2xl transition-all"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                                <span className="font-black text-shifa-blue text-lg">#{index + 1}</span>
                                            </div>
                                            <div>
                                                <p className="font-black text-slate-900">{medicine.name}</p>
                                                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">{medicine.category}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-black text-shifa-blue text-lg">{formatCurrency(medicine.totalRevenue)}</p>
                                            <p className="text-xs text-slate-500 font-black uppercase">{medicine.totalQuantity} {isRtl ? 'یونٹس' : 'units sold'}</p>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-10">
                                <Package className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                                <p className="text-slate-400 font-bold">{isRtl ? 'کوئی ڈیٹا دستیاب نہیں' : 'No sales data for this period'}</p>
                            </div>
                        )}
                    </div>
                </>
            )}
        </motion.div>
    );
};

export default Reports;
