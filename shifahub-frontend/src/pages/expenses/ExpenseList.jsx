import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    Search,
    Filter,
    MoreVertical,
    Briefcase,
    TrendingUp,
    Calendar,
    DollarSign,
    Trash2,
    X,
    FileText
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';

const ExpenseList = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        amount: '',
        category: 'Other',
        date: new Date().toISOString().split('T')[0],
        notes: ''
    });
    const [summary, setSummary] = useState({ totalAmount: 0 });

    const categories = ['Rent', 'Electricity', 'Salaries', 'Maintenance', 'Marketing', 'Internet', 'Refreshment', 'Other'];

    const fetchExpenses = async () => {
        try {
            setLoading(true);
            const res = await api.get('/expenses');
            setExpenses(res.data.expenses);
            setSummary({ totalAmount: res.data.totalAmount });
            setLoading(false);
        } catch (error) {
            console.error('Failed to fetch expenses', error);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchExpenses();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/expenses', formData);
            fetchExpenses();
            setIsModalOpen(false);
            setFormData({
                title: '',
                amount: '',
                category: 'Other',
                date: new Date().toISOString().split('T')[0],
                notes: ''
            });
        } catch (error) {
            console.error('Failed to add expense', error);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this expense?')) return;
        try {
            await api.delete(`/expenses/${id}`);
            fetchExpenses();
        } catch (error) {
            console.error('Failed to delete expense', error);
        }
    };

    return (
        <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-8 min-h-screen">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-4">
                        <div className="p-3 bg-indigo-100 rounded-[1.5rem] text-shifa-indigo transform rotate-3 transition-transform hover:rotate-6 shadow-sm">
                            <Briefcase className="w-8 h-8" strokeWidth={2.5} />
                        </div>
                        {t('expenses.title', 'Store Expenses')}
                    </h1>
                    <p className="text-slate-500 font-medium mt-2 ml-1 text-lg">Manage your business operational costs</p>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex-1 md:flex-none bg-slate-900 hover:bg-slate-800 text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-slate-200 hover:shadow-2xl hover:shadow-slate-300 transition-all flex items-center justify-center gap-3 group active:scale-95"
                    >
                        <div className="bg-white/20 p-1.5 rounded-lg group-hover:bg-white/30 transition-colors">
                            <Plus className="w-5 h-5" strokeWidth={3} />
                        </div>
                        {t('expenses.add', 'Add Expense')}
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-red-50 text-red-500 rounded-2xl">
                            <DollarSign className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-slate-400 font-bold uppercase text-xs tracking-wider">Total Expenses</p>
                            <p className="text-3xl font-black text-slate-900 mt-1">PKR {summary.totalAmount.toLocaleString()}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Expense List */}
            <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 border-b border-slate-100">
                            <tr>
                                <th className="p-6 text-slate-400 font-bold uppercase text-xs tracking-wider">Date</th>
                                <th className="p-6 text-slate-400 font-bold uppercase text-xs tracking-wider">Title</th>
                                <th className="p-6 text-slate-400 font-bold uppercase text-xs tracking-wider">Category</th>
                                <th className="p-6 text-end text-slate-400 font-bold uppercase text-xs tracking-wider">Amount</th>
                                <th className="p-6 text-end text-slate-400 font-bold uppercase text-xs tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {expenses.map(expense => (
                                <tr key={expense._id} className="group hover:bg-slate-50/50 transition-colors">
                                    <td className="p-6">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-slate-100 text-slate-400 rounded-xl group-hover:bg-white group-hover:shadow-sm transition-all">
                                                <Calendar className="w-4 h-4" />
                                            </div>
                                            <span className="font-bold text-slate-700">{new Date(expense.date).toLocaleDateString()}</span>
                                        </div>
                                    </td>
                                    <td className="p-6">
                                        <span className="font-bold text-slate-900 block">{expense.title}</span>
                                        {expense.notes && <span className="text-xs text-slate-400 truncate max-w-[200px] block">{expense.notes}</span>}
                                    </td>
                                    <td className="p-6">
                                        <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wide">
                                            {expense.category}
                                        </span>
                                    </td>
                                    <td className="p-6 text-end">
                                        <span className="font-black text-slate-900">PKR {expense.amount.toLocaleString()}</span>
                                    </td>
                                    <td className="p-6 text-end">
                                        <button onClick={() => handleDelete(expense._id)} className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-xl transition-colors">
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {expenses.length === 0 && !loading && (
                                <tr>
                                    <td colSpan="5" className="p-12 text-center">
                                        <div className="flex flex-col items-center justify-center text-slate-300">
                                            <FileText className="w-16 h-16 mb-4" />
                                            <p className="font-bold text-lg">No expenses recorded yet.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add Expense Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden"
                            dir={isRtl ? 'rtl' : 'ltr'}
                        >
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h2 className="text-2xl font-black text-slate-900">{t('expenses.add', 'Add Expense')}</h2>
                                    <p className="text-slate-500 text-sm font-medium mt-1">Record a new business expense</p>
                                </div>
                                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-xl transition-colors">
                                    <X className="w-6 h-6 text-slate-500" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="p-8 space-y-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-slate-700 ml-1">Title *</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.title}
                                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none transition-all font-medium"
                                        placeholder="e.g., Shop Rent"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 ml-1">Amount *</label>
                                        <input
                                            type="number"
                                            required
                                            value={formData.amount}
                                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none transition-all font-medium"
                                            placeholder="0.00"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-700 ml-1">Category</label>
                                        <select
                                            value={formData.category}
                                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none transition-all font-medium text-slate-600 cursor-pointer"
                                        >
                                            {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-slate-700 ml-1">Date</label>
                                    <input
                                        type="date"
                                        value={formData.date}
                                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none transition-all font-medium text-slate-600"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-slate-700 ml-1">Notes</label>
                                    <textarea
                                        rows="3"
                                        value={formData.notes}
                                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none transition-all font-medium resize-none"
                                        placeholder="Optional details..."
                                    />
                                </div>

                                <button type="submit" className="w-full bg-shifa-indigo hover:bg-indigo-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-indigo-200 transition-all transform active:scale-95">
                                    Save Expense
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ExpenseList;
