import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Pill, Search, CheckCircle2, Factory, Globe, ArrowRight, Loader2 } from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const CatalogImport = () => {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const [selectedCompanies, setSelectedCompanies] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');

    const { data: companies, isLoading } = useQuery({
        queryKey: ['global-companies'],
        queryFn: async () => {
            const res = await api.get('/super-admin/catalog/companies');
            return res.data;
        }
    });

    const importMutation = useMutation({
        mutationFn: (companyIds) => api.post('/medicine/catalog/import', { companyIds }),
        onSuccess: () => {
            queryClient.invalidateQueries(['medicines']);
            toast.success('Catalog imported successfully!');
            navigate('/dashboard/inventory');
        },
        onError: (err) => toast.error(err.response?.data?.msg || 'Import failed')
    });

    const toggleCompany = (id) => {
        setSelectedCompanies(prev =>
            prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
        );
    };

    const filteredCompanies = companies?.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.code.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-5xl mx-auto space-y-8 p-6"
        >
            <div className="text-center space-y-4">
                <div className="inline-flex items-center justify-center p-4 bg-amber-100 rounded-3xl mb-2">
                    <Globe className="w-10 h-10 text-amber-600" />
                </div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">Global Catalog Import</h1>
                <p className="text-slate-500 font-medium max-w-2xl mx-auto">
                    Select companies to import their entire medicine catalog into your store.
                    This will automatically create suppliers and medicines with default tax rates.
                </p>
            </div>

            <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search pharmaceutical companies or codes..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-12 pr-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-amber-500/20 transition-all outline-none font-medium"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {isLoading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-48 bg-slate-100 animate-pulse rounded-3xl" />
                    ))
                ) : filteredCompanies?.map(company => (
                    <motion.div
                        key={company._id}
                        whileHover={{ y: -5 }}
                        onClick={() => toggleCompany(company._id)}
                        className={`p-6 rounded-4xl border-2 transition-all cursor-pointer relative overflow-hidden group
                            ${selectedCompanies.includes(company._id)
                                ? 'border-amber-500 bg-amber-50/30'
                                : 'border-slate-100 bg-white hover:border-amber-200'}`}
                    >
                        {selectedCompanies.includes(company._id) && (
                            <div className="absolute top-4 right-4 text-amber-600">
                                <CheckCircle2 className="w-6 h-6" />
                            </div>
                        )}
                        <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-amber-100 transition-colors">
                            <Factory className="w-7 h-7 text-slate-400 group-hover:text-amber-600" />
                        </div>
                        <h3 className="font-black text-slate-900 text-lg mb-1">{company.name}</h3>
                        <p className="text-slate-400 font-bold text-xs tracking-widest uppercase">{company.code}</p>
                        <div className="mt-4 flex items-center text-xs font-bold text-slate-500 gap-1">
                            <Globe className="w-3 h-3" /> {company.country}
                        </div>
                    </motion.div>
                ))}
            </div>

            {selectedCompanies.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="fixed bottom-10 left-1/2 -translate-x-1/2 w-full max-w-lg px-6"
                >
                    <button
                        onClick={() => importMutation.mutate(selectedCompanies)}
                        disabled={importMutation.isPending}
                        className="w-full bg-slate-900 text-white py-5 rounded-3xl shadow-2xl shadow-slate-900/40 font-black text-lg flex items-center justify-center gap-3 hover:scale-105 active:scale-95 transition-all"
                    >
                        {importMutation.isPending ? (
                            <Loader2 className="w-6 h-6 animate-spin" />
                        ) : (
                            <>
                                Import {selectedCompanies.length} Companies
                                <ArrowRight className="w-6 h-6" />
                            </>
                        )}
                    </button>
                </motion.div>
            )}
        </motion.div>
    );
};

export default CatalogImport;
