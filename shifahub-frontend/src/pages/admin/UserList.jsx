import React, { useState, useEffect } from 'react';
import { User, Mail, Shield, Building, Edit, Trash2, Search, X, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

const UserList = () => {
    const [users, setUsers] = useState([]);
    const [stores, setStores] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [newUser, setNewUser] = useState({
        name: '',
        email: '',
        password: '',
        role: 'staff',
        storeId: ''
    });
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const fetchData = async () => {
        try {
            const [userRes, storeRes] = await Promise.all([
                api.get(`/super-admin/users?page=${page}&limit=10&search=${searchTerm}`),
                api.get('/super-admin/stores?limit=100') // Fetch all stores for the dropdown
            ]);
            setUsers(userRes.data.users || []);
            setTotalPages(userRes.data.totalPages || 1);
            setStores(storeRes.data.stores || []);
        } catch (err) {
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [page, searchTerm]);

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this user?')) {
            try {
                await api.delete(`/super-admin/users/${id}`);
                setUsers(users.filter(user => user._id !== id));
                toast.success('User deleted successfully');
            } catch (err) {
                toast.error('Failed to delete user');
            }
        }
    };

    const handleEditClick = (user) => {
        setEditingUser({ ...user });
        setIsEditModalOpen(true);
    };

    const handleUpdateUser = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/super-admin/users/${editingUser._id}`, editingUser);
            setIsEditModalOpen(false);
            fetchData();
            toast.success('User updated successfully');
        } catch (err) {
            toast.error('Failed to update user');
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        try {
            await api.post('/super-admin/users', newUser);
            setIsCreateModalOpen(false);
            setNewUser({ name: '', email: '', password: '', role: 'staff', storeId: '' });
            fetchData();
            toast.success('User created successfully');
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Failed to create user');
        }
    };

    const filteredUsers = users.filter(user =>
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[calc(100vh-200px)]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-shifa-blue"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6 p-1">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">User Directory</h1>
                    <p className="text-slate-500 font-medium mt-1">Manage all system administrators, store owners and staff.</p>
                </div>
                <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-2"
                >
                    <Plus className="w-5 h-5" />
                    Add User
                </button>
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-2 flex flex-col md:flex-row gap-2 justify-between">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by name, email or role..."
                        className="w-full pl-12 pr-4 py-4 bg-transparent rounded-2xl focus:ring-4 focus:ring-shifa-blue/5 outline-none transition-all font-medium text-slate-700"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="space-y-10 mt-8">
                {
                    Object.entries(
                        filteredUsers.reduce((acc, user) => {
                            const storeName = user.storeId?.name || (user.role === 'superAdmin' ? 'System Administration' : 'Freelance / Unassigned');
                            if (!acc[storeName]) acc[storeName] = [];
                            acc[storeName].push(user);
                            return acc;
                        }, {})
                    ).map(([storeName, groupUsers]) => (
                        <div key={storeName} className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-50 overflow-hidden">
                            <div className="px-8 py-6 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-slate-400">
                                        <Building className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-lg font-black text-slate-800">{storeName}</h3>
                                </div>
                                <span className="bg-white text-slate-500 text-[10px] font-black px-3 py-1.5 rounded-full border border-slate-100 uppercase tracking-widest shadow-sm">
                                    {groupUsers.length} Members
                                </span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-white">
                                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-50">Identity</th>
                                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-50">Access Level</th>
                                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-50 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {groupUsers.map((user, index) => (
                                            <motion.tr
                                                key={user._id}
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                className="hover:bg-slate-50/50 transition-colors group"
                                            >
                                                <td className="px-8 py-5">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 font-black text-xl border border-slate-200 group-hover:bg-shifa-blue group-hover:text-white group-hover:border-shifa-blue transition-all">
                                                            {user.name.charAt(0).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-black text-slate-900 group-hover:text-shifa-blue transition-colors">{user.name}</p>
                                                            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold mt-0.5">
                                                                <Mail className="w-3 h-3" />
                                                                {user.email}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-5">
                                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${user.role === 'superAdmin'
                                                        ? 'bg-rose-50 text-rose-600 border-rose-100'
                                                        : user.role === 'owner'
                                                            ? 'bg-blue-50 text-blue-600 border-blue-100'
                                                            : 'bg-slate-50 text-slate-600 border-slate-100'
                                                        }`}>
                                                        <Shield className="w-3.5 h-3.5" />
                                                        {user.role}
                                                    </span>
                                                </td>
                                                <td className="px-8 py-5 text-right text-sm font-medium">
                                                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                                                        <button
                                                            onClick={() => handleEditClick(user)}
                                                            className="p-3 bg-white shadow-lg shadow-slate-200/50 text-slate-400 hover:text-shifa-blue hover:scale-110 rounded-2xl transition-all border border-slate-100"
                                                            title="Modify Access"
                                                        >
                                                            <Edit className="w-5 h-5" />
                                                        </button>
                                                        {user.role !== 'superAdmin' && (
                                                            <button
                                                                onClick={() => handleDelete(user._id)}
                                                                className="p-3 bg-white shadow-lg shadow-slate-200/50 text-slate-400 hover:text-rose-600 hover:scale-110 rounded-2xl transition-all border border-slate-100"
                                                                title="Revoke Access"
                                                            >
                                                                <Trash2 className="w-5 h-5" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </motion.tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ))
                }

                {
                    filteredUsers.length === 0 && (
                        <div className="text-center py-20 bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
                            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Search className="w-10 h-10 text-slate-300" />
                            </div>
                            <h3 className="text-xl font-black text-slate-800">No matches found</h3>
                            <p className="text-slate-400 font-bold mt-1">Try searching for a different name or email.</p>
                        </div>
                    )
                }
            </div>

            {/* Pagination UI */}
            {totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-8 pb-10">
                    <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-6 py-3 bg-white border border-slate-200 rounded-2xl font-black text-xs disabled:opacity-50 hover:bg-slate-50 transition-all"
                    >
                        Previous
                    </button>
                    <span className="font-black text-slate-400 text-xs uppercase tracking-widest">
                        Page {page} of {totalPages}
                    </span>
                    <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="px-6 py-3 bg-white border border-slate-200 rounded-2xl font-black text-xs disabled:opacity-50 hover:bg-slate-50 transition-all"
                    >
                        Next
                    </button>
                </div>
            )}

            {/* Create User Modal */}
            <AnimatePresence>
                {isCreateModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-white rounded-[3rem] shadow-2xl w-full max-w-xl overflow-hidden"
                        >
                            <div className="p-10 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Add New User</h2>
                                    <p className="text-slate-500 font-bold mt-1">Register a new professional onto the platform.</p>
                                </div>
                                <button onClick={() => setIsCreateModalOpen(false)} className="p-3 hover:bg-white rounded-2xl transition-all shadow-sm border border-transparent hover:border-slate-200">
                                    <X className="w-6 h-6 text-slate-400" />
                                </button>
                            </div>
                            <form onSubmit={handleCreateUser} className="p-10 space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-700 ml-1 uppercase tracking-widest text-[10px]">Full Name</label>
                                        <input
                                            type="text"
                                            value={newUser.name}
                                            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                                            className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue transition-all outline-none font-bold text-slate-800 placeholder:text-slate-300"
                                            placeholder="Enter full name"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-700 ml-1 uppercase tracking-widest text-[10px]">Email Address</label>
                                        <input
                                            type="email"
                                            value={newUser.email}
                                            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                                            className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue transition-all outline-none font-bold text-slate-800 placeholder:text-slate-300"
                                            placeholder="user@shifahub.com"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-700 ml-1 uppercase tracking-widest text-[10px]">Initial Password</label>
                                        <input
                                            type="password"
                                            value={newUser.password}
                                            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                                            className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue transition-all outline-none font-bold text-slate-800 placeholder:text-slate-300"
                                            placeholder="••••••••"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-700 ml-1 uppercase tracking-widest text-[10px]">Administrative Role</label>
                                        <select
                                            value={newUser.role}
                                            onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                                            className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue transition-all outline-none font-bold text-slate-800"
                                        >
                                            <option value="staff">Global Staff</option>
                                            <option value="owner">Independent Owner</option>
                                            <option value="superAdmin">Super Administrator</option>
                                        </select>
                                    </div>
                                </div>

                                {newUser.role !== 'superAdmin' && (
                                    <div className="space-y-2">
                                        <label className="text-sm font-black text-slate-700 ml-1 uppercase tracking-widest text-[10px]">Assign to Store</label>
                                        <select
                                            value={newUser.storeId}
                                            onChange={(e) => setNewUser({ ...newUser, storeId: e.target.value })}
                                            className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue transition-all outline-none font-bold text-slate-800"
                                            required={newUser.role !== 'superAdmin'}
                                        >
                                            <option value="">Select a Store</option>
                                            {stores.map(store => (
                                                <option key={store._id} value={store._id}>{store.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                                <div className="pt-6 flex gap-4">
                                    <button
                                        type="submit"
                                        className="flex-1 bg-shifa-blue text-white font-black py-5 rounded-[1.5rem] hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 active:scale-95"
                                    >
                                        Confirm Registration
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsCreateModalOpen(false)}
                                        className="flex-1 bg-white text-slate-500 font-black py-5 rounded-[1.5rem] hover:bg-slate-50 border border-slate-200 transition-all active:scale-95"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Edit User Modal */}
            <AnimatePresence>
                {isEditModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-white rounded-[3rem] shadow-2xl w-full max-w-lg overflow-hidden"
                        >
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Modify Access</h2>
                                    <p className="text-xs text-slate-400 font-bold mt-0.5">Updating {editingUser.email}</p>
                                </div>
                                <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-white rounded-xl transition-all shadow-sm border border-transparent hover:border-slate-200">
                                    <X className="w-5 h-5 text-slate-400" />
                                </button>
                            </div>
                            <form onSubmit={handleUpdateUser} className="p-8 space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Full Name</label>
                                    <input
                                        type="text"
                                        value={editingUser.name}
                                        onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                                        className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue transition-all outline-none font-bold text-slate-800"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Email Address</label>
                                    <input
                                        type="email"
                                        value={editingUser.email}
                                        onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                                        className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue transition-all outline-none font-bold text-slate-800"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Administrative Role</label>
                                    <select
                                        value={editingUser.role}
                                        onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                                        className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-shifa-blue/10 focus:border-shifa-blue transition-all outline-none font-black text-slate-700"
                                    >
                                        <option value="owner">Owner</option>
                                        <option value="staff">Staff</option>
                                        <option value="superAdmin">Super Admin</option>
                                    </select>
                                </div>
                                <div className="pt-4 flex gap-3">
                                    <button
                                        type="submit"
                                        className="flex-1 bg-shifa-blue text-white font-black py-4 rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 active:scale-95"
                                    >
                                        Save Updates
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsEditModalOpen(false)}
                                        className="flex-1 bg-white text-slate-500 font-black py-4 rounded-2xl hover:bg-slate-50 border border-slate-200 transition-all active:scale-95"
                                    >
                                        Discard
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default UserList;
