// src/components/purchases/InvoiceGrid.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Search, Trash2, Plus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../../utils/axios';

const InvoiceGrid = ({ onItemsChange, onTotalChange }) => {
    const [rows, setRows] = useState([{
        id: Date.now(),
        itemSearch: '',
        selectedItem: null,
        itemName: '',
        batchNumber: '',
        quantity: '',
        purchasePrice: '',
        salePrice: '',
        expiryDate: '',
        subtotal: 0
    }]);

    // Calculate totals and validate whenever rows change
    useEffect(() => {
        const total = rows.reduce((sum, row) => sum + (row.subtotal || 0), 0);
        const validItems = rows.filter(row =>
            row.selectedItem &&
            row.quantity &&
            row.purchasePrice &&
            row.salePrice &&
            row.expiryDate
        );
        onTotalChange(total);
        onItemsChange(validItems);
    }, [rows]);

    // Add new row
    const addRow = () => {
        setRows([...rows, {
            id: Date.now(),
            itemSearch: '',
            selectedItem: null,
            itemName: '',
            batchNumber: '',
            quantity: '',
            purchasePrice: '',
            salePrice: '',
            expiryDate: '',
            subtotal: 0
        }]);
    };

    // Delete row
    const deleteRow = (id) => {
        if (rows.length > 1) {
            setRows(rows.filter(row => row.id !== id));
        }
    };

    // Update row field
    const updateRow = (id, field, value) => {
        setRows(rows.map(row => {
            if (row.id === id) {
                const updated = { ...row, [field]: value };

                // Calculate subtotal when quantity or purchase price changes
                if (field === 'quantity' || field === 'purchasePrice') {
                    const qty = parseFloat(field === 'quantity' ? value : updated.quantity) || 0;
                    const price = parseFloat(field === 'purchasePrice' ? value : updated.purchasePrice) || 0;
                    updated.subtotal = qty * price;
                }

                return updated;
            }
            return row;
        }));
    };

    // Handle keyboard navigation
    const handleKeyDown = (e, rowId, field) => {
        if (e.key === 'Tab' || e.key === 'Enter') {
            // Auto-add new row if on last row and moving forward
            const currentIndex = rows.findIndex(r => r.id === rowId);
            if (currentIndex === rows.length - 1 && !e.shiftKey) {
                const lastRow = rows[currentIndex];
                if (lastRow.selectedItem && lastRow.quantity && lastRow.purchasePrice && lastRow.salePrice && lastRow.expiryDate) {
                    e.preventDefault();
                    addRow();
                }
            }
        }
    };

    return (
        <div className="space-y-4">
            {/* Grid Header */}
            <div className="grid grid-cols-12 gap-2 px-4 py-2 bg-slate-50 rounded-xl font-black text-xs text-slate-400 uppercase tracking-wider">
                <div className="col-span-3">Item Search</div>
                <div className="col-span-2">Batch #</div>
                <div className="col-span-1">Qty</div>
                <div className="col-span-2">Purchase</div>
                <div className="col-span-2">Sale</div>
                <div className="col-span-1">Expiry</div>
                <div className="col-span-1 text-right">Actions</div>
            </div>

            {/* Grid Rows */}
            <div className="space-y-2">
                {rows.map((row, index) => (
                    <InvoiceGridRow
                        key={row.id}
                        row={row}
                        index={index}
                        onUpdate={updateRow}
                        onDelete={deleteRow}
                        onKeyDown={handleKeyDown}
                    />
                ))}
            </div>

            {/* Add Row Button */}
            <button
                type="button"
                onClick={addRow}
                className="w-full py-3 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 hover:border-shifa-blue hover:text-shifa-blue transition-colors font-bold flex items-center justify-center gap-2"
            >
                <Plus className="w-4 h-4" />
                Add Row
            </button>

            {/* Total */}
            <div className="flex justify-end items-center gap-4 p-4 bg-slate-50 rounded-xl">
                <span className="text-sm font-black text-slate-400 uppercase tracking-wider">Total Amount:</span>
                <span className="text-2xl font-black text-shifa-green">
                    PKR {rows.reduce((sum, row) => sum + (row.subtotal || 0), 0).toFixed(2)}
                </span>
            </div>
        </div>
    );
};

// Individual Grid Row Component
const InvoiceGridRow = ({ row, index, onUpdate, onDelete, onKeyDown }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);
    const searchRef = useRef(null);

    // Fetch search results
    const { data: searchResults } = useQuery({
        queryKey: ['invoiceItemSearch', searchQuery],
        queryFn: async () => {
            if (!searchQuery || searchQuery.length < 2) return { results: [] };
            const res = await api.get('/medicine/catalog-search', {
                params: { query: searchQuery, includeGlobal: 'true' }
            });
            return res.data;
        },
        enabled: searchQuery.length >= 2
    });

    // Handle item selection
    const handleSelectItem = (item) => {
        onUpdate(row.id, 'selectedItem', item);
        onUpdate(row.id, 'itemName', item.name);
        onUpdate(row.id, 'itemSearch', item.name);
        setSearchQuery('');
        setShowDropdown(false);
    };

    // Handle purchase price change with auto-calculation
    const handlePurchasePriceChange = async (value) => {
        onUpdate(row.id, 'purchasePrice', value);

        // Only auto-calculate if purchase price is valid and sale price is empty
        if (value && parseFloat(value) > 0 && !row.salePrice && row.selectedItem) {
            try {
                const res = await api.get('/medicine/suggested-price', {
                    params: {
                        purchasePrice: value,
                        category: row.selectedItem.category || 'Tablet'
                    }
                });

                if (res.data.suggestedPrice) {
                    onUpdate(row.id, 'salePrice', res.data.suggestedPrice);
                }
            } catch (err) {
                // Silently fail - user can manually enter sale price
                console.error('Failed to fetch suggested price:', err);
            }
        }
    };

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setShowDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="grid grid-cols-12 gap-2 p-2 bg-white border border-slate-100 rounded-xl hover:border-shifa-blue/30 transition-colors">
            {/* Item Search */}
            <div className="col-span-3 relative" ref={searchRef}>
                <input
                    type="text"
                    value={row.selectedItem ? row.itemName : searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowDropdown(true);
                    }}
                    onFocus={() => setShowDropdown(true)}
                    placeholder="Search medicine..."
                    disabled={!!row.selectedItem}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-shifa-blue focus:ring-2 focus:ring-shifa-blue/20 transition-all disabled:bg-slate-50 disabled:cursor-not-allowed"
                />
                {showDropdown && searchQuery.length >= 2 && !row.selectedItem && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-56 flex flex-col overflow-hidden">
                        <div className="overflow-y-auto flex-1">
                            {searchResults?.results?.length > 0 ? (
                                searchResults.results.map((item) => (
                                    <button
                                        key={item._id}
                                        type="button"
                                        onClick={() => handleSelectItem(item)}
                                        className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50 flex items-center justify-between"
                                    >
                                        <span className="font-medium">{item.name}</span>
                                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${item.source === 'store' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                                            }`}>
                                            {item.source}
                                        </span>
                                    </button>
                                ))
                            ) : (
                                <div className="p-4 text-center text-sm text-slate-500 bg-slate-50/50">
                                    No matches found for <span className="font-bold">"{searchQuery}"</span>
                                </div>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                handleSelectItem({
                                    _id: 'MANUAL_' + Date.now(),
                                    name: searchQuery,
                                    source: 'manual',
                                    category: 'Tablet'
                                });
                            }}
                            className="w-full p-3 text-left text-sm font-bold text-shifa-blue hover:bg-shifa-blue/10 bg-slate-50 border-t border-slate-100 flex items-center gap-2 transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Add <span className="underline">{searchQuery}</span> as Custom Item</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Batch Number */}
            <div className="col-span-2">
                <input
                    type="text"
                    value={row.batchNumber}
                    onChange={(e) => onUpdate(row.id, 'batchNumber', e.target.value)}
                    onKeyDown={(e) => onKeyDown(e, row.id, 'batchNumber')}
                    placeholder="Optional"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-shifa-blue focus:ring-2 focus:ring-shifa-blue/20 transition-all"
                />
            </div>

            {/* Quantity */}
            <div className="col-span-1">
                <input
                    type="number"
                    value={row.quantity}
                    onChange={(e) => onUpdate(row.id, 'quantity', e.target.value)}
                    onKeyDown={(e) => onKeyDown(e, row.id, 'quantity')}
                    placeholder="0"
                    min="1"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-shifa-blue focus:ring-2 focus:ring-shifa-blue/20 transition-all"
                />
            </div>

            {/* Purchase Price */}
            <div className="col-span-2">
                <input
                    type="number"
                    value={row.purchasePrice}
                    onChange={(e) => handlePurchasePriceChange(e.target.value)}
                    onKeyDown={(e) => onKeyDown(e, row.id, 'purchasePrice')}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-shifa-blue focus:ring-2 focus:ring-shifa-blue/20 transition-all"
                />
            </div>

            {/* Sale Price */}
            <div className="col-span-2">
                <input
                    type="number"
                    value={row.salePrice}
                    onChange={(e) => onUpdate(row.id, 'salePrice', e.target.value)}
                    onKeyDown={(e) => onKeyDown(e, row.id, 'salePrice')}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-shifa-blue focus:ring-2 focus:ring-shifa-blue/20 transition-all"
                />
            </div>

            {/* Expiry Date */}
            <div className="col-span-1">
                <input
                    type="date"
                    value={row.expiryDate}
                    onChange={(e) => onUpdate(row.id, 'expiryDate', e.target.value)}
                    onKeyDown={(e) => onKeyDown(e, row.id, 'expiryDate')}
                    className="w-full px-2 py-2 text-xs border border-slate-200 rounded-lg focus:border-shifa-blue focus:ring-2 focus:ring-shifa-blue/20 transition-all"
                />
            </div>

            {/* Actions */}
            <div className="col-span-1 flex items-center justify-end">
                <button
                    type="button"
                    onClick={() => onDelete(row.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};

export default InvoiceGrid;
