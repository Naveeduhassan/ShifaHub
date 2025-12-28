// src/pages/sales/Sales.jsx
import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ShoppingCart,
    Search,
    User,
    Plus,
    Minus,
    Trash2,
    CreditCard,
    Banknote,
    Wifi,
    WifiOff,
    CheckCircle2,
    Clock,
    Printer,
    Download,
    X,
    ChevronRight
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../utils/axios';
import { saveOfflineSale } from '../../utils/offlineDb';
import { v4 as uuidv4 } from 'uuid';

const Sales = () => {
    const { t, i18n } = useTranslation();
    const queryClient = useQueryClient();
    const isRtl = i18n.language === 'ur';

    // POS State
    const [cart, setCart] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [customerId, setCustomerId] = useState(null);
    const [customerSearch, setCustomerSearch] = useState('');
    const [debouncedCustomerSearch, setDebouncedCustomerSearch] = useState('');
    const [discount, setDiscount] = useState(0);
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [showReceipt, setShowReceipt] = useState(false);
    const [lastSale, setLastSale] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [paidAmount, setPaidAmount] = useState(''); // Fixed: Added missing state
    const [isOfflineProcessing, setIsOfflineProcessing] = useState(false); // NEW STATE ADDED

    // Fetch Medicines for Search
    const { data: medicines } = useQuery({
        queryKey: ['medicines-search', searchTerm],
        queryFn: async () => {
            if (!searchTerm) return [];
            const res = await api.get('/medicine/search', { params: { q: searchTerm } });
            return res.data.medicines;
        },
        enabled: searchTerm.length > 1
    });

    // Debounce customer search to reduce requests
    React.useEffect(() => {
        const id = setTimeout(() => setDebouncedCustomerSearch(customerSearch.trim()), 350);
        return () => clearTimeout(id);
    }, [customerSearch]);

    // Fetch Customers for Search (debounced)
    const { data: customerResults } = useQuery({
        queryKey: ['customers-search', debouncedCustomerSearch],
        queryFn: async () => {
            if (!debouncedCustomerSearch) return [];
            const res = await api.get('/customer', { params: { q: debouncedCustomerSearch } });
            return res.data.customers;
        },
        enabled: debouncedCustomerSearch.length > 0,
        retry: 1
    });

    const selectCustomer = (customer) => {
        setCustomerId(customer._id);
        setCustomerName(customer.name);
        setCustomerPhone(customer.phone);
        setCustomerSearch('');
    };

    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    const addToCart = (med) => {
        const existing = cart.find(item => item._id === med._id);
        if (existing) {
            if (existing.quantity >= med.stock) {
                alert(t('notEnoughStock'));
                return;
            }
            setCart(cart.map(item =>
                item._id === med._id ? { ...item, quantity: item.quantity + 1 } : item
            ));
        } else {
            setCart([...cart, { ...med, quantity: 1 }]);
        }
        setSearchTerm('');
    };

    const updateQuantity = (id, delta) => {
        setCart(cart.map(item => {
            if (item._id === id) {
                const newQty = Math.max(1, item.quantity + delta);
                if (newQty > item.stock) {
                    alert(t('maxStockReached'));
                    return item;
                }
                return { ...item, quantity: newQty };
            }
            return item;
        }));
    };

    const removeFromCart = (id) => {
        setCart(cart.filter(item => item._id !== id));
    };

    const totalAmount = cart.reduce((sum, item) => sum + (item.salePrice * item.quantity), 0);
    const netAmount = Math.max(0, totalAmount - (parseFloat(discount) || 0));

    const createSaleMutation = useMutation({
        mutationFn: (saleData) => api.post('/sale', saleData),
        onSuccess: (res) => {
            queryClient.invalidateQueries(['medicines']);
            setLastSale(res.data.sale);
            setShowReceipt(true);
            setCart([]);
            setCustomerPhone('');
            setCustomerName('');
            setCustomerId(null);
            setDiscount(0);
        },
        onError: (error) => {
            // Display the specific error message from the backend
            alert(`Checkout failed: ${error.response?.data?.msg || error.message}`);
        }
    });

    const handleCheckout = async () => {
        if (cart.length === 0 || isOfflineProcessing) return; // Add check for processing

        const saleData = {
            items: cart.map(item => ({ medicineId: item._id, quantity: item.quantity, name: item.name })),
            customerName: customerName || 'Guest',
            customerPhone,
            customerId,
            paidAmount: parseFloat(paidAmount) || netAmount,
            discount: parseFloat(discount) || 0,
            paymentMethod,
            paymentStatus: 'Paid'
        };

        if (isOnline) {
            createSaleMutation.mutate(saleData);
        } else {
            setIsOfflineProcessing(true); // Set processing flag
            try {
                const offlineSale = {
                    ...saleData,
                    offlineId: uuidv4(),
                    isSynced: false,
                    createdAt: new Date(),
                };
                await saveOfflineSale(offlineSale);
                alert(t('saleRecorded') + ' (Offline)');
                setCart([]);
                setCustomerPhone(''); // Reset customer info
                setCustomerName('');
                setCustomerId(null);
                setDiscount(0); // Reset discount
                setPaidAmount(''); // Reset paid amount
            } catch (error) {
                console.error('Offline Sale Error:', error); // Log the actual Dexie error
                alert('Failed to record offline sale. Please try again.');
            } finally {
                setIsOfflineProcessing(false); // Reset processing flag
            }
        }
    };

    const downloadInvoice = async () => {
        if (!lastSale) return;
        try {
            const response = await api.get(`/sale/${lastSale._id}/invoice`, {
                responseType: 'blob', // Important for handling binary data
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `invoice-${lastSale._id}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Failed to download invoice:', error);
            alert('Could not download the invoice. Please try again.');
        }
    };

    return (
        <div className={`flex flex-col lg:flex-row min-h-[calc(100vh-140px)] gap-8 m-2.5 ${isRtl ? 'font-urdu' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
            {/* Left: POS Interface */}
            <motion.div
                initial={{ opacity: 0, x: isRtl ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex-1 flex flex-col min-w-0 overflow-auto"
            >
                <div className="mb-8">
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <ShoppingCart className="text-shifa-blue w-10 h-10" />
                        {t('quickPos')}
                    </h1>
                    <div className="flex items-center gap-2 mt-2">
                        {isOnline ? (
                            <span className="flex items-center gap-1.5 text-[10px] font-black uppercase bg-green-50 text-shifa-green px-3 py-1 rounded-full border border-green-100">
                                <Wifi className="w-3 h-3" /> {t('online')}
                            </span>
                        ) : (
                            <span className="flex items-center gap-1.5 text-[10px] font-black uppercase bg-red-50 text-red-500 px-3 py-1 rounded-full border border-red-100">
                                <WifiOff className="w-3 h-3" /> {t('offline')}
                            </span>
                        )}
                    </div>
                </div>

                {/* Search & Selection */}
                <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 flex-1 flex flex-col overflow-hidden">
                    <div className="relative group mb-6">
                        <Search className={`absolute ${isRtl ? 'right-5' : 'left-5'} top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                        <input
                            type="text"
                            placeholder={t('typeMedicine')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className={`w-full ${isRtl ? 'pr-14 pl-6' : 'pl-14 pr-6'} py-5 bg-slate-50 border border-transparent rounded-3xl text-lg text-slate-800 focus:outline-none focus:bg-white focus:border-shifa-blue/20 transition-all font-bold placeholder:text-slate-400`}
                        />

                        {/* Search Results Dropdown */}
                        <AnimatePresence>
                            {medicines && medicines.length > 0 && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 10 }}
                                    className="absolute top-full left-0 right-0 mt-3 bg-white rounded-3xl border border-slate-100 shadow-2xl z-50 overflow-hidden"
                                >
                                    {medicines.map(med => (
                                        <button
                                            key={med._id}
                                            onClick={() => addToCart(med)}
                                            disabled={med.stock === 0}
                                            className="w-full flex items-center justify-between p-5 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0 group disabled:opacity-50"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center group-hover:bg-shifa-blue/10 transition-colors">
                                                    <Clock className="text-slate-400 w-5 h-5 group-hover:text-shifa-blue" />
                                                </div>
                                                <div className={isRtl ? 'text-right' : 'text-left'}>
                                                    <p className="font-black text-slate-800">{med.name}</p>
                                                    <p className="text-xs text-slate-400 font-bold">{t('batchNumber')}: #{med.batchNumber} • {t('stock')}: {med.stock}</p>
                                                </div>
                                            </div>
                                            <div className={isRtl ? 'text-left' : 'text-right'}>
                                                <p className="font-black text-slate-900 group-hover:text-shifa-blue transition-colors">PKR {med.salePrice}</p>
                                                <Plus className={`w-4 h-4 text-shifa-green ${isRtl ? 'mr-auto' : 'ml-auto'} mt-1 opacity-0 group-hover:opacity-100`} />
                                            </div>
                                        </button>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Cart Table */}
                    <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                        {cart.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-300">
                                <ShoppingCart className="w-20 h-20 mb-4 opacity-10" />
                                <p className="text-lg font-bold">{t('cartEmpty')}</p>
                                <p className="text-sm">{t('searchToItems')}</p>
                            </div>
                        ) : (
                            <table className="w-full text-left" dir={isRtl ? 'rtl' : 'ltr'}>
                                <thead className="sticky top-0 bg-white z-10">
                                    <tr className="text-slate-400 font-bold text-xs uppercase tracking-widest border-b border-slate-50">
                                        <th className={`py-4 ${isRtl ? 'text-right' : 'text-left'}`}>{t('item')}</th>
                                        <th className={`py-4 ${isRtl ? 'text-right' : 'text-left'}`}>{t('salePrice')}</th>
                                        <th className="py-4 text-center">{t('qty')}</th>
                                        <th className={`py-4 ${isRtl ? 'text-left' : 'text-right'}`}>{t('total')}</th>
                                        <th className="py-4"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {cart.map(item => (
                                        <tr key={item._id} className="group">
                                            <td className="py-5">
                                                <p className="font-black text-slate-900">{item.name}</p>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">{t('batchNumber')}: {item.batchNumber}</p>
                                            </td>
                                            <td className="py-5 font-bold text-slate-600">PKR {item.salePrice}</td>
                                            <td className="py-5">
                                                <div className="flex items-center justify-center gap-3">
                                                    <button onClick={() => updateQuantity(item._id, -1)} className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">
                                                        <Minus className="w-3 h-3" />
                                                    </button>
                                                    <span className="font-black text-slate-900 w-4 text-center">{item.quantity}</span>
                                                    <button onClick={() => updateQuantity(item._id, 1)} className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">
                                                        <Plus className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            </td>
                                            <td className={`py-5 ${isRtl ? 'text-left' : 'text-right'} font-black text-slate-900`}>PKR {(item.salePrice * item.quantity).toLocaleString()}</td>
                                            <td className={`py-5 text-right ${isRtl ? 'pr-4' : 'pl-4'}`}>
                                                <button onClick={() => removeFromCart(item._id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </motion.div>

            {/* Right: Checkout Sidebar */}
            <motion.div
                initial={{ opacity: 0, x: isRtl ? -20 : 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="w-full lg:w-96 flex flex-col gap-6 overflow-auto"
            >
                {/* Customer Details */}
                <div className="bg-slate-900 rounded-[2.5rem] shadow-2xl p-8 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-shifa-blue/20 rounded-full blur-3xl opacity-50" />
                    <div className="space-y-4 relative z-10">
                        <div className="relative group">
                            <Search className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-white transition-colors`} />
                            <input
                                type="text"
                                placeholder={isRtl ? 'کسٹمر تلاش کریں...' : 'Search Patient...'}
                                value={customerSearch}
                                onChange={(e) => setCustomerSearch(e.target.value)}
                                className={`w-full ${isRtl ? 'pr-12' : 'pl-12'} bg-white/5 border border-white/10 rounded-2xl py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-bold placeholder:text-slate-500 text-sm`}
                            />
                            {/* Customer Results */}
                            <AnimatePresence>
                                {customerResults && customerResults.length > 0 && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 10 }}
                                        className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl border border-slate-100 shadow-2xl z-60 overflow-hidden"
                                    >
                                        {customerResults.map(c => (
                                            <button
                                                key={c._id}
                                                onClick={() => selectCustomer(c)}
                                                className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                                            >
                                                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-shifa-blue">
                                                    <User className="w-4 h-4" />
                                                </div>
                                                <div className={`flex-1 ${isRtl ? 'text-right' : 'text-left'}`}>
                                                    <p className="font-black text-slate-800 text-xs">{c.name}</p>
                                                    <p className="text-[10px] text-slate-400 font-bold">{c.phone}</p>
                                                </div>
                                            </button>
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <div className="flex gap-2">
                            <input
                                type="text"
                                placeholder={t('fullName')}
                                value={customerName}
                                onChange={(e) => {
                                    setCustomerName(e.target.value);
                                    if (customerId) setCustomerId(null);
                                }}
                                className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-5 py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-bold placeholder:text-slate-500 text-sm"
                            />
                        </div>
                        <input
                            type="text"
                            placeholder={t('phoneOptional')}
                            value={customerPhone}
                            onChange={(e) => {
                                setCustomerPhone(e.target.value);
                                if (customerId) setCustomerId(null);
                            }}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-bold placeholder:text-slate-500 text-sm"
                        />
                        {customerId && (
                            <div className="space-y-4 pt-4 border-t border-white/10">
                                <div className="flex items-center gap-2 text-emerald-400 text-[10px] font-black uppercase tracking-widest px-1">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Patient Record Linked
                                </div>
                                <div className="relative">
                                    <Banknote className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-4 h-4 text-white/40`} />
                                    <input
                                        type="number"
                                        placeholder={isRtl ? 'ادائیگی کی رقم...' : 'Amount Paying Now...'}
                                        value={paidAmount}
                                        onChange={(e) => setPaidAmount(e.target.value)}
                                        className={`w-full ${isRtl ? 'pr-12' : 'pl-12'} bg-white/10 border border-white/20 rounded-2xl py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-black placeholder:text-slate-500 text-sm`}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Summary & Checkout */}
                <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 p-8 flex-1 flex flex-col">
                    <h3 className="text-xl font-black text-slate-900 mb-6">{t('paymentSummary')}</h3>

                    <div className="space-y-4 mb-8">
                        <div className="flex justify-between text-slate-500 font-bold">
                            <span>{t('subtotal')}</span>
                            <span>PKR {totalAmount.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-500 font-bold">
                            <span>{t('discount')}</span>
                            <div className="flex items-center gap-2">
                                <span className="text-xs">PKR</span>
                                <input
                                    type="number"
                                    value={discount}
                                    onChange={(e) => setDiscount(e.target.value)}
                                    className="w-20 bg-slate-50 border border-slate-100 rounded-lg px-2 py-1 text-right focus:outline-none focus:border-shifa-blue/30"
                                />
                            </div>
                        </div>
                        <div className="h-px bg-slate-100 my-2" />
                        <div className="flex justify-between items-center py-2">
                            <span className="text-2xl font-black text-slate-900 tracking-tight">{t('totalDue')}</span>
                            <span className="text-3xl font-black text-shifa-green tracking-tight">PKR {netAmount.toLocaleString()}</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <button
                            onClick={() => setPaymentMethod('cash')}
                            className={`flex flex-col items-center gap-2 p-4 rounded-3xl border-2 font-black transition-all ${paymentMethod === 'cash'
                                ? 'bg-shifa-blue/5 border-shifa-blue text-shifa-blue'
                                : 'bg-slate-50 border-transparent text-slate-400 hover:bg-slate-100'
                                }`}
                        >
                            <Banknote className="w-6 h-6" />
                            {t('cash')}
                        </button>
                        <button
                            onClick={() => setPaymentMethod('card')}
                            className={`flex flex-col items-center gap-2 p-4 rounded-3xl border-2 font-black transition-all ${paymentMethod === 'card'
                                ? 'bg-shifa-blue/5 border-shifa-blue text-shifa-blue'
                                : 'bg-slate-50 border-transparent text-slate-400 hover:bg-slate-100'
                                }`}
                        >
                            <CreditCard className="w-6 h-6" />
                            {t('card')}
                        </button>
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleCheckout}
                        disabled={cart.length === 0 || createSaleMutation.isLoading || isOfflineProcessing}
                        className="w-full mt-auto bg-shifa-gradient text-white py-5 rounded-3xl font-black text-xl shadow-xl shadow-shifa-blue/30 disabled:opacity-50 disabled:shadow-none transition-all flex items-center justify-center gap-2"
                    >
                        {console.log('Button disabled state:', { cartLength: cart.length, isLoading: createSaleMutation.isLoading, isOfflineProcessing: isOfflineProcessing })}
                        {createSaleMutation.isLoading || isOfflineProcessing ? t('loading') : t('completeCheckout')}
                        <CheckCircle2 className="w-6 h-6" />
                    </motion.button>
                </div>
            </motion.div>

            {/* Receipt Modal */}
            <AnimatePresence>
                {showReceipt && (
                    <div className="fixed inset-0 z-100 flex items-center justify-center px-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                            onClick={() => setShowReceipt(false)}
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white w-full max-w-sm rounded-[3rem] shadow-2xl relative z-101 overflow-hidden"
                        >
                            <div className="p-8 text-center flex flex-col items-center">
                                <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mb-6">
                                    <CheckCircle2 className="text-shifa-green w-10 h-10" />
                                </div>
                                <h2 className="text-3xl font-black text-slate-900 tracking-tight">{t('checkoutSuccess')}</h2>
                                <p className="text-slate-500 font-bold mt-2">{t('saleRecorded')}</p>

                                <div className="w-full bg-slate-50 rounded-3xl p-6 my-8 border border-slate-100 text-left" dir={isRtl ? 'rtl' : 'ltr'}>
                                    <div className="flex justify-between mb-4 border-b border-slate-200 pb-4">
                                        <span className="text-slate-400 font-bold text-xs uppercase">{t('invoiceId')}</span>
                                        <span className="text-slate-900 font-black">#{lastSale?._id?.slice(-6)}</span>
                                    </div>
                                    <div className="flex justify-between mb-4">
                                        <span className="text-slate-400 font-bold text-xs uppercase">{t('totalItems')}</span>
                                        <span className="text-slate-900 font-black">{lastSale?.items?.length || 0}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-400 font-bold text-xs uppercase">{t('totalDue')}</span>
                                        <span className="text-shifa-green font-black text-xl">PKR {lastSale?.total?.toLocaleString()}</span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4 w-full">
                                    <button
                                        onClick={downloadInvoice}
                                        className="flex flex-col items-center gap-2 p-5 bg-slate-50 rounded-4xl text-slate-600 font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-colors"
                                    >
                                        <Download className="w-6 h-6 text-shifa-blue" />
                                        {t('invoice')}
                                    </button>
                                    <button
                                        onClick={() => window.print()}
                                        className="flex flex-col items-center gap-2 p-5 bg-slate-50 rounded-4xl text-slate-600 font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-colors"
                                    >
                                        <Printer className="w-6 h-6 text-shifa-green" />
                                        {t('print')}
                                    </button>
                                </div>

                                <button
                                    onClick={() => setShowReceipt(false)}
                                    className="w-full mt-6 py-4 bg-slate-900 text-white rounded-2xl font-black text-sm uppercase tracking-widest"
                                >
                                    {t('newSale')}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Sales;