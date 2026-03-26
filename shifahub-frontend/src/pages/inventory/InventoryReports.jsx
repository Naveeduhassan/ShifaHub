// src/pages/inventory/InventoryReports.jsx
import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    Calendar,
    Download,
    Filter,
    Search,
    FileBarChart,
    ChevronDown,
    Printer,
    ArrowRight
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ContextualHelp from '../../components/help/ContextualHelp';

const InventoryReports = () => {
    const { t } = useTranslation();
    const [reportType, setReportType] = useState('medicine'); // medicine, company, salesman, expiry
    const [dateRange, setDateRange] = useState('monthly'); // daily, weekly, monthly, custom
    const [startDate, setStartDate] = useState(new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [filterText, setFilterText] = useState('');

    const generateDates = (range) => {
        const end = new Date();
        const start = new Date();
        if (range === 'daily') start.setHours(0, 0, 0, 0);
        else if (range === 'weekly') start.setDate(end.getDate() - 7);
        else if (range === 'monthly') start.setDate(end.getDate() - 30);
        else if (range === 'yearly') start.setDate(end.getDate() - 365);

        return { start: start.toISOString().split('T')[0], end: end.toISOString().split('T')[0] };
    };

    const handleRangeChange = (range) => {
        setDateRange(range);
        if (range !== 'custom') {
            const { start, end } = generateDates(range);
            setStartDate(start);
            setEndDate(end);
        }
    };

    const fetchReport = async () => {
        // Prepare filters
        const filters = {};
        if (filterText) {
            if (reportType === 'company') filters.company = filterText;
            if (reportType === 'salesman') filters.salesman = filterText;
        }

        const res = await api.post('/report/inventory', {
            startDate,
            endDate,
            groupBy: reportType,
            filter: filters
        });
        return res.data;
    };

    const { data, isLoading, refetch } = useQuery({
        queryKey: ['inventoryReport', reportType, startDate, endDate, filterText],
        queryFn: fetchReport
    });

    const generatePDF = () => {
        if (!data?.report) return;

        const doc = new jsPDF();
        const primaryColor = [13, 110, 253]; // Shifa Blue
        const pageWidth = doc.internal.pageSize.getWidth();
        const title = `Inventory Report - ${reportType.toUpperCase()}`;

        // 1. Premium Header Bar
        doc.setFillColor(...primaryColor);
        doc.rect(0, 0, pageWidth, 40, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.text('SHIFAHUB INVENTORY SOLUTIONS', 14, 25);

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(title, 14, 32);

        // 2. Info Block
        doc.setTextColor(40);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Generated On: ${new Date().toLocaleString()}`, 14, 50);
        doc.text(`Date Range: ${startDate} to ${endDate}`, 14, 55);
        doc.text(`Grouped By: ${reportType.charAt(0).toUpperCase() + reportType.slice(1)}`, 14, 60);

        // 3. Dynamic Summary Card
        const totalValuation = data.report.reduce((acc, g) => acc + g.totalCost, 0);
        const totalItems = data.report.reduce((acc, g) => acc + g.totalQuantity, 0);

        doc.setFillColor(248, 250, 252); // Slate-50
        doc.roundedRect(pageWidth - 85, 45, 70, 20, 3, 3, 'F');
        doc.setTextColor(100);
        doc.setFontSize(8);
        doc.text('TOTAL INVENTORY VALUATION', pageWidth - 80, 52);
        doc.setTextColor(...primaryColor);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text(`PKR ${totalValuation.toLocaleString()}`, pageWidth - 80, 60);

        // 4. Data Table
        const tableColumn = ["Medicine / Details", "Batch #", "Qty", "Cost (PKR)", "Expiry"];
        const tableRows = [];

        data.report.forEach(group => {
            // Group Header
            tableRows.push([
                { content: group._id?.toUpperCase() || 'GENERAL', colSpan: 5, styles: { fillColor: [241, 245, 249], fontStyle: 'bold', textColor: [51, 65, 85] } }
            ]);

            group.items.forEach(item => {
                const batch = item.batch || item;
                const rowData = [
                    reportType === 'medicine' ?
                        (group.genericName || '-')
                        :
                        `${item.medicine}${item.genericName ? ` (${item.genericName})` : ''}`,
                    batch.batchNumber || '-',
                    batch.quantity.toString(),
                    (batch.quantity * batch.purchasePrice).toLocaleString(),
                    batch.expiry ? new Date(batch.expiry).toLocaleDateString() : 'N/A'
                ];
                tableRows.push(rowData);
            });

            // Group Summary Row
            tableRows.push([
                { content: `Group Total`, colSpan: 2, styles: { halign: 'right', fontStyle: 'bold' } },
                { content: group.totalQuantity.toString(), styles: { fontStyle: 'bold' } },
                { content: group.totalCost.toLocaleString(), styles: { fontStyle: 'bold' } },
                { content: '', colSpan: 1 }
            ]);
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 70,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 3 },
            headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold' },
            alternateRowStyles: { fillColor: [252, 252, 252] },
            margin: { left: 14, right: 14 }
        });

        // 5. Professional Footer
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(150);
            doc.text(`Powered by ShifaHub ERP | Professional Inventory Audit`, 14, 285);
            doc.text(`Page ${i} of ${pageCount}`, pageWidth - 30, 285);
        }

        doc.save(`ShifaHub_Inventory_${reportType}_${new Date().toISOString().split('T')[0]}.pdf`);
    };


    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 max-w-7xl mx-auto"
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3">
                        <FileBarChart className="text-shifa-blue w-8 h-8" />
                        Inventory Reports
                        <ContextualHelp articleId="Understanding Inventory Reports" />
                    </h1>
                    <p className="text-slate-500 font-medium">Generate comprehensive inventory and purchase reports</p>
                </div>
                <button
                    onClick={generatePDF}
                    disabled={isLoading || !data?.report?.length}
                    className="bg-slate-900 text-white font-bold px-6 py-3 rounded-2xl shadow-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    <Printer className="w-5 h-5" />
                    Print / Export PDF
                </button>
            </div>

            {/* Controls */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Report Type</label>
                    <div className="relative">
                        <select
                            value={reportType}
                            onChange={(e) => setReportType(e.target.value)}
                            className="w-full p-3 bg-slate-50 border-none rounded-xl font-bold text-slate-700 focus:ring-2 focus:ring-shifa-blue/20 cursor-pointer appearance-none"
                        >
                            <option value="medicine">Medicine Wise</option>
                            <option value="company">Company/Supplier Wise</option>
                            <option value="salesman">Salesman Wise</option>
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                </div>

                <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Time Period</label>
                    <div className="relative">
                        <select
                            value={dateRange}
                            onChange={(e) => handleRangeChange(e.target.value)}
                            className="w-full p-3 bg-slate-50 border-none rounded-xl font-bold text-slate-700 focus:ring-2 focus:ring-shifa-blue/20 cursor-pointer appearance-none"
                        >
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                            <option value="yearly">Yearly</option>
                            <option value="custom">Custom Range</option>
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                </div>

                <div className="space-y-1 md:col-span-2 flex gap-4">
                    <div className="flex-1">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Start Date</label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => {
                                setStartDate(e.target.value);
                                setDateRange('custom');
                            }}
                            className="w-full p-3 bg-slate-50 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-shifa-blue/20"
                        />
                    </div>
                    <div className="flex-1">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">End Date</label>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => {
                                setEndDate(e.target.value);
                                setDateRange('custom');
                            }}
                            className="w-full p-3 bg-slate-50 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-shifa-blue/20"
                        />
                    </div>
                </div>

                {/* Optional Text Filter based on Type */}
                {(reportType === 'company' || reportType === 'salesman') && (
                    <div className="md:col-span-4 space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Filter by Name</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder={`Search ${reportType}...`}
                                value={filterText}
                                onChange={(e) => setFilterText(e.target.value)}
                                className="w-full p-3 pl-10 bg-slate-50 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-shifa-blue/20"
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Results Table */}
            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl overflow-hidden">
                {isLoading ? (
                    <div className="p-10 flex justify-center">
                        <div className="w-8 h-8 border-4 border-shifa-blue border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : data?.report?.length === 0 ? (
                    <div className="p-10 text-center text-slate-500 font-medium">No records found for this period.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-100">
                                <tr>
                                    <th className="p-5 font-bold text-slate-500 text-xs uppercase tracking-widest">Grouping: {reportType}</th>
                                    <th className="p-5 font-bold text-slate-500 text-xs uppercase tracking-widest">Total Quantity</th>
                                    <th className="p-5 font-bold text-slate-500 text-xs uppercase tracking-widest">Total Cost</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {data?.report.map((group, idx) => (
                                    <React.Fragment key={idx}>
                                        <tr className="bg-slate-50/30">
                                            <td className="p-5 font-black text-slate-800 text-lg">
                                                {group._id || 'N/A'}
                                                {group.genericName && <span className="block text-xs font-normal text-slate-500 mt-1">{group.manufacturer} • {group.genericName}</span>}
                                            </td>
                                            <td className="p-5 font-bold text-slate-700">{group.totalQuantity}</td>
                                            <td className="p-5 font-bold text-slate-700">PKR {group.totalCost.toLocaleString()}</td>
                                        </tr>
                                        {/* Expandable items or just list them? Let's just list simplified rows below */}
                                        {group.items.map((item, i) => {
                                            const batch = item.batch || item;
                                            const expiryDate = batch.expiry ? new Date(batch.expiry).toLocaleDateString() : 'N/A';
                                            return (
                                                <tr key={i} className="hover:bg-slate-50 transition-colors text-sm">
                                                    <td className="p-4 pl-10 text-slate-600">
                                                        <div className="flex items-center gap-2">
                                                            <ArrowRight className="w-3 h-3 text-slate-300" />
                                                            <span className="font-bold">
                                                                {reportType === 'medicine' ?
                                                                    (batch.batchNumber ? `Batch #${batch.batchNumber}` : 'Batch')
                                                                    :
                                                                    (
                                                                        <div className="flex flex-col">
                                                                            <span>{item.medicine}</span>
                                                                            {item.genericName && <span className="text-[10px] text-slate-400 font-normal">({item.genericName})</span>}
                                                                        </div>
                                                                    )
                                                                }
                                                            </span>
                                                            <span className="text-xs text-slate-400 ml-2">Exp: {expiryDate}</span>
                                                        </div>
                                                    </td>
                                                    <td className="p-4 text-slate-600">
                                                        Qty: {batch.quantity}
                                                    </td>
                                                    <td className="p-4 text-slate-600">
                                                        Cost: {(batch.quantity * batch.purchasePrice).toLocaleString()}
                                                    </td>
                                                </tr>
                                            );
                                        })}

                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </motion.div>
    );
};

export default InventoryReports;
