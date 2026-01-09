import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ShieldAlert, Search, FileText, User, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import Input from '../../components/ui/Input';

const AuditLogs = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const [filterAction, setFilterAction] = useState('');

    const { data: logs, isLoading } = useQuery({
        queryKey: ['auditLogs', filterAction],
        queryFn: async () => {
            const res = await api.get(`/audit${filterAction ? `?action=${filterAction}` : ''}`);
            return res.data.logs || [];
        }
    });

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-6 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <ShieldAlert className="text-shifa-blue w-10 h-10" />
                        {isRtl ? 'آڈٹ لاگز' : 'Audit Logs'}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1 ml-1">
                        {isRtl ? 'اسٹاف اور ایڈمن کی سرگرمیاں ٹریک کریں' : 'Track staff and admin activities'}
                    </p>
                </div>

                <div className="w-full md:w-64">
                    <select
                        className="w-full p-3 bg-white rounded-xl border border-slate-200"
                        value={filterAction}
                        onChange={(e) => setFilterAction(e.target.value)}
                    >
                        <option value="">All Actions</option>
                        <option value="SALE_CREATED">Sale Created</option>
                        <option value="RETURN_PROCESSED">Return Processed</option>
                        <option value="LOGIN">Login</option>
                        <option value="PRICE_UPDATED">Price Updated</option>
                        <option value="STAFF_CREATED">Staff Created</option>
                    </select>
                </div>
            </div>

            <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 border-b border-slate-100">
                            <tr>
                                <th className="p-6 font-black text-slate-400 uppercase tracking-widest text-xs">Time</th>
                                <th className="p-6 font-black text-slate-400 uppercase tracking-widest text-xs">Action</th>
                                <th className="p-6 font-black text-slate-400 uppercase tracking-widest text-xs">Staff</th>
                                <th className="p-6 font-black text-slate-400 uppercase tracking-widest text-xs">Details</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {isLoading ? (
                                <tr><td colSpan="4" className="p-8 text-center text-slate-400">Loading logs...</td></tr>
                            ) : logs?.length === 0 ? (
                                <tr><td colSpan="4" className="p-8 text-center text-slate-400">No activity logs found.</td></tr>
                            ) : (
                                logs?.map(log => (
                                    <tr key={log._id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="p-6 text-slate-500 font-medium whitespace-nowrap">
                                            <div className="flex items-center gap-2">
                                                <Clock className="w-4 h-4 text-slate-300" />
                                                {new Date(log.timestamp).toLocaleString()}
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <span className={`px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider ${log.action.includes('SALE') ? 'bg-green-100 text-green-600' :
                                                log.action.includes('RETURN') ? 'bg-red-100 text-red-600' :
                                                    log.action.includes('PRICE') ? 'bg-blue-100 text-blue-600' :
                                                        log.action.includes('STAFF') ? 'bg-purple-100 text-purple-600' :
                                                            'bg-slate-100 text-slate-600'
                                                }`}>
                                                {log.action.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="p-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-shifa-blue/10 flex items-center justify-center">
                                                    <User className="w-4 h-4 text-shifa-blue" />
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-900">{log.staffId?.name || 'Unknown'}</p>
                                                    <p className="text-[10px] text-slate-400 font-mono uppercase">
                                                        {log.staffId?.employeeId || log.staffId?.role}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <p className="text-sm text-slate-600 font-medium">{log.details}</p>
                                            <p className="text-[10px] text-slate-400 mt-1 font-mono">IP: {log.ipAddress}</p>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </motion.div>
    );
};

export default AuditLogs;
