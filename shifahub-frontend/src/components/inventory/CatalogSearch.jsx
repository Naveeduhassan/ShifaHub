// src/components/inventory/CatalogSearch.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Search, Package, CheckCircle2, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../utils/axios';

const CatalogSearch = ({ onSelect, onManualEntry, selectedItem }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedQuery, setDebouncedQuery] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const searchRef = useRef(null);

    // Debounce search query
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedQuery(searchQuery);
        }, 500);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Fetch catalog search results
    const { data: searchResults, isLoading } = useQuery({
        queryKey: ['catalogSearch', debouncedQuery],
        queryFn: async () => {
            if (!debouncedQuery || debouncedQuery.length < 2) {
                return { results: [] };
            }
            const res = await api.get('/medicine/catalog-search', {
                params: { query: debouncedQuery, includeGlobal: 'true' }
            });
            return res.data;
        },
        enabled: debouncedQuery.length >= 2
    });

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (item) => {
        onSelect(item);
        setSearchQuery(item.name);
        setIsOpen(false);
    };

    const handleClear = () => {
        setSearchQuery('');
        setDebouncedQuery('');
        onSelect(null);
        setIsOpen(false);
    };

    return (
        <div className="space-y-4" ref={searchRef}>
            {/* Search Input */}
            <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
                    Search Global Catalog
                </label>
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setIsOpen(true);
                        }}
                        onFocus={() => setIsOpen(true)}
                        placeholder="Type medicine name, code, or manufacturer..."
                        className="w-full pl-12 pr-12 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 focus:ring-4 focus:ring-shifa-blue/5 transition-all font-bold"
                        disabled={selectedItem}
                    />
                    {selectedItem && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            <X className="w-4 h-4 text-slate-400" />
                        </button>
                    )}
                </div>
            </div>

            {/* Selected Item Badge */}
            {selectedItem && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-3 p-4 bg-shifa-green/10 border border-shifa-green/20 rounded-2xl"
                >
                    <CheckCircle2 className="w-5 h-5 text-shifa-green flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900 truncate">{selectedItem.name}</p>
                        <p className="text-sm text-slate-500">
                            {selectedItem.manufacturer} • {selectedItem.medicineCode}
                        </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                        selectedItem.source === 'store' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-blue-100 text-blue-700'
                    }`}>
                        {selectedItem.source}
                    </span>
                </motion.div>
            )}

            {/* Search Results Dropdown */}
            <AnimatePresence>
                {isOpen && searchQuery.length >= 2 && !selectedItem && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden max-h-96 overflow-y-auto"
                    >
                        {isLoading ? (
                            <div className="p-6 text-center">
                                <div className="inline-block w-6 h-6 border-3 border-shifa-blue border-t-transparent rounded-full animate-spin"></div>
                                <p className="mt-2 text-sm text-slate-500 font-medium">Searching catalog...</p>
                            </div>
                        ) : searchResults?.results?.length > 0 ? (
                            <div className="divide-y divide-slate-100">
                                {searchResults.results.map((item) => (
                                    <button
                                        key={item._id}
                                        type="button"
                                        onClick={() => handleSelect(item)}
                                        className="w-full p-4 hover:bg-slate-50 transition-colors text-left flex items-center gap-3 group"
                                    >
                                        <Package className="w-5 h-5 text-slate-400 group-hover:text-shifa-blue transition-colors flex-shrink-0" />
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-slate-900 truncate group-hover:text-shifa-blue transition-colors">
                                                {item.name}
                                            </p>
                                            <p className="text-sm text-slate-500 truncate">
                                                {item.manufacturer} • {item.medicineCode}
                                            </p>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider flex-shrink-0 ${
                                            item.source === 'store' 
                                                ? 'bg-green-100 text-green-700' 
                                                : 'bg-blue-100 text-blue-700'
                                        }`}>
                                            {item.source}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        ) : debouncedQuery.length >= 2 ? (
                            <div className="p-6 text-center">
                                <p className="text-slate-500 font-medium mb-4">No medicines found in catalog</p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        onManualEntry();
                                        setIsOpen(false);
                                    }}
                                    className="px-6 py-2 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-colors"
                                >
                                    Enter Manually
                                </button>
                            </div>
                        ) : null}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Manual Entry Link */}
            {!selectedItem && (
                <button
                    type="button"
                    onClick={() => {
                        onManualEntry();
                        setIsOpen(false);
                    }}
                    className="text-sm text-shifa-blue hover:text-shifa-blue/80 font-bold transition-colors"
                >
                    Or enter medicine details manually →
                </button>
            )}
        </div>
    );
};

export default CatalogSearch;
