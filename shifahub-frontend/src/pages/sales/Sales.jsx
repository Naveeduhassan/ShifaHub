// src/pages/sales/Sales.jsx
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom'; // Keeping for now, will remove later if unused
import { generateReceiptHtml } from '../../utils/receiptGenerator';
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
    Mail,
    ChevronRight,
    Calculator,
    History,
    AlertCircle,
    ShoppingBag,
    Zap,
    FileText as FileTextIcon
} from 'lucide-react';

import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { QRCodeCanvas } from 'qrcode.react';
import toast from 'react-hot-toast';

import api from '../../utils/axios';
import SalesHistory from './SalesHistory';
import { saveOfflineSale } from '../../utils/offlineDb';
import BarcodeScanner from '../../components/shared/BarcodeScanner';
import PermissionGuard from '../../components/shared/PermissionGuard';
import { PERMISSIONS } from '../../constants/permissions';
import { printRecord } from '../../utils/receiptGenerator';
import { printStandardInvoice } from '../../utils/standardInvoiceGenerator';
import ContextualHelp from '../../components/help/ContextualHelp';


const Sales = () => {
    const { t, i18n } = useTranslation();
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const location = useLocation();
    const isRtl = i18n.language === 'ur';

    // POS State
    const [cart, setCart] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerEmail, setCustomerEmail] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [customerId, setCustomerId] = useState(null);
    const [customerSearch, setCustomerSearch] = useState('');
    const [debouncedCustomerSearch, setDebouncedCustomerSearch] = useState('');
    const [discountAmount, setDiscountAmount] = useState(0);
    const [discountPercentage, setDiscountPercentage] = useState(0);
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [showReceipt, setShowReceipt] = useState(false);
    const [lastSale, setLastSale] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [paidAmount, setPaidAmount] = useState(''); // Fixed: Added missing state
    const [isOfflineProcessing, setIsOfflineProcessing] = useState(false);
    const [autoCreateCustomer, setAutoCreateCustomer] = useState(true);
    const [activeTab, setActiveTab] = useState(location.state?.tab || 'pos');
    const [saleToPrint, setSaleToPrint] = useState(null); // Dynamic print target
    const [showScanner, setShowScanner] = useState(false);
    const [isGuestMode, setIsGuestMode] = useState(true);


    // Fetch store info for receipt header
    const { data: store } = useQuery({
        queryKey: ['my-store'],
        queryFn: async () => {
            const res = await api.get('/store/me');
            return res.data;
        }
    });

    // Batch 3: Daily Stats (Real-time counter)
    const { data: dailyStats } = useQuery({
        queryKey: ['sales-stats-today'],
        queryFn: async () => {
            const res = await api.get('/sale/stats/today');
            return res.data;
        },
        refetchInterval: 30000 // Refetch every 30s
    });

    // Batch 3: Top Sellers (Quick Add Bar)
    const { data: topSellers } = useQuery({
        queryKey: ['medicine-top-sellers'],
        queryFn: async () => {
            const res = await api.get('/medicine/top-sellers');
            return res.data;
        }
    });

    // Batch 3: Recent Customers (Local Persistence)
    const [recentCustomers, setRecentCustomers] = useState([]);
    useEffect(() => {
        const saved = localStorage.getItem('shifahub_recent_customers');
        if (saved) {
            try { setRecentCustomers(JSON.parse(saved).slice(0, 5)); } catch (e) { }
        }
    }, []);

    const addToRecentCustomers = (customer) => {
        if (!customer?._id) return;
        setRecentCustomers(prev => {
            const filtered = prev.filter(c => c._id !== customer._id);
            const updated = [customer, ...filtered].slice(0, 5);
            localStorage.setItem('shifahub_recent_customers', JSON.stringify(updated));
            return updated;
        });
    };

    // Sync tab with location state
    useEffect(() => {
        if (location.state?.tab) {
            setActiveTab(location.state.tab);
        }
    }, [location.state]);

    // Professional Details State
    const [doctorName, setDoctorName] = useState('');
    const [patientAge, setPatientAge] = useState('');
    const [patientGender, setPatientGender] = useState('');
    const [notes, setNotes] = useState('');
    const [paymentReference, setPaymentReference] = useState('');
    const [showProDetails, setShowProDetails] = useState(false); // Collapsible toggle
    const [activeQtyItem, setActiveQtyItem] = useState(null); // For Quick Quantity Numpad {id, batch, unit}

    // Fetch Medicines for Search
    const { data: medicines } = useQuery({
        queryKey: ['medicines-search', searchTerm],
        queryFn: async () => {
            if (!searchTerm) return [];
            const res = await api.get('/medicine/search', {
                params: {
                    q: searchTerm,
                    ignoreOutOfStock: store?.inventorySettings?.autoOutOfStock || false
                }
            });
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
        setCustomerEmail(customer.email || '');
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

    // Helper: Get price for a specific unit
    const getUnitPrice = (med, unit, batchPrice = null) => {
        const basePrice = batchPrice || med.currentSalePrice || med.batches?.[0]?.salePrice || 0;
        const perBox = med.packing?.perBox > 0 ? med.packing.perBox : 1;
        const perStrip = med.packing?.perStrip > 0 ? med.packing.perStrip : 1;
        const { unit: boxUnit = 'box', subUnit: stripUnit = 'strip' } = med.packing || {};

        if (unit === 'box' || unit === boxUnit) return basePrice;
        if (unit === 'strip' || unit === stripUnit) return basePrice / perBox;
        return basePrice / (perBox * perStrip); // Tablet price
    };

    const addToCart = (med, selectedUnit = null) => {
        // Find available batches sorted by expiry (FIFO)
        const availableBatches = med.batches
            ?.filter(b => b.quantity > 0)
            .sort((a, b) => new Date(a.expiry) - new Date(b.expiry)) || [];

        if (availableBatches.length === 0 && !med.batchNumber) {
            toast.error(t('outOfStock', 'Out of stock!'));
            return;
        }

        // Determine Unit to Use
        const defaultUnit = med.packing?.unit || 'box';
        const unitToUse = selectedUnit || defaultUnit;

        let batchToUse = null;
        for (const batch of availableBatches) {
            // Check if this batch has stock for at least 1 unit
            // Note: Batch quantity is stored in BASE units (Tablets)
            // But we might be transacting in boxes.
            if (batch.quantity > 0) {
                batchToUse = batch;
                break;
            }
        }

        const batchNum = batchToUse?.batchNumber || med.batchNumber || 'N/A';
        // Unique key for cart item now includes UNIT
        const existingInCart = cart.find(item => item._id === med._id && item.batchNumber === batchNum && item.unit === unitToUse);

        const unitPrice = getUnitPrice(med, unitToUse, batchToUse?.salePrice);

        if (existingInCart) {
            setCart(cart.map(item =>
                (item._id === med._id && item.batchNumber === batchNum && item.unit === unitToUse)
                    ? { ...item, quantity: item.quantity + 1 }
                    : item
            ));
            toast.success(isRtl ? `${med.name} کی مقدار بڑھا دی گئی ہے` : `${med.name} quantity updated in cart`);
        } else {
            setCart([...cart, {
                ...med,
                quantity: 1,
                unit: unitToUse, // Store selected unit
                batchNumber: batchNum,
                expiry: batchToUse?.expiry || med.expiry || null,
                salePrice: unitPrice, // Unit Price
                taxPercentage: (med.gst || 0) + (med.advanceTax || 0) + (med.saleTax || 0), // Aggregate taxes
                gst: med.gst || 0,
                advanceTax: med.advanceTax || 0,
                saleTax: med.saleTax || 0,
                batchMaxStock: batchToUse?.quantity || med.totalStock || 999
            }]);
        }
        setSearchTerm('');
    };

    // --- Persistence & Sync ---
    // Load cart on mount
    useEffect(() => {
        const savedCart = localStorage.getItem('shifahub_pending_cart');
        if (savedCart) {
            try {
                setCart(JSON.parse(savedCart));
            } catch (e) {
                console.error("Failed to parse saved cart", e);
            }
        }
    }, []);

    // Save cart on change
    useEffect(() => {
        localStorage.setItem('shifahub_pending_cart', JSON.stringify(cart));

        // Smart Pre-fill: If paidAmount is empty or matches previous netAmount, auto-update it
        // We'll calculate netAmount locally here for the sync
        const currentTotalAmount = cart.reduce((sum, item) => sum + (item.salePrice * item.quantity), 0);
        const currentTotalTax = cart.reduce((sum, item) => {
            const itemTotal = item.salePrice * item.quantity;
            const taxRate = (item.gst || 0) + (item.advanceTax || 0) + (item.saleTax || 0);
            return sum + (itemTotal * taxRate / 100);
        }, 0);
        let disc = 0;
        if (discountPercentage > 0) disc = ((currentTotalAmount + currentTotalTax) * discountPercentage) / 100;
        else disc = parseFloat(discountAmount) || 0;
        const currentNetAmount = Math.round(Math.max(0, currentTotalAmount + currentTotalTax - disc));

        if (paidAmount === '' || parseFloat(paidAmount) === 0 || isGuestMode) {
            setPaidAmount(currentNetAmount.toString());
        }
    }, [cart, discountAmount, discountPercentage, isGuestMode]);

    const handleScan = async (decodedText) => {
        try {
            // Check if it's an Invoice QR Code (ShifaHub invoice IDs are usually long UUIDs or special formats)
            // For now, let's assume if it contains 'invoice' or matches uuid format
            if (decodedText.startsWith('INV-') || decodedText.length > 20) {
                // If on Sales page, maybe we want to go to Returns or look it up?
                // For Sales page, scanning an invoice usually means viewing details or returning.
                navigate('/sales/returns', { state: { invoiceId: decodedText } });
                return;
            }

            // Otherwise treat as Barcode for medicine
            const res = await api.get('/medicine/search', { params: { q: decodedText } });
            if (res.data.medicines && res.data.medicines.length > 0) {
                const med = res.data.medicines[0];
                addToCart({ ...med, salePrice: med.currentSalePrice || med.batches?.[0]?.salePrice || 0 });
                toast.success(`${med.name} added to cart!`);
            } else {
                toast.error(isRtl ? 'میڈیسن نہیں ملی' : 'Medicine not found');
            }
        } catch (err) {
            toast.error(isRtl ? 'اسکیننگ میں غلطی' : 'Scanning error');
        }
    };


    const updateQuantity = (id, batchNumber, unit, newQty) => {
        const qty = Math.max(0, parseInt(newQty) || 0); // Ensure non-negative

        setCart(cart.map(item => {
            if (item._id === id && item.batchNumber === batchNumber && item.unit === unit) {
                // Max Stock Check logic needs to be smarter for dynamic units (TODO)
                // For now, allowing flexible sales.
                return { ...item, quantity: qty };
            }
            return item;
        }));
    };

    const updateUnit = (id, batchNumber, currentUnit, newUnit) => {
        setCart(cart.map(item => {
            if (item._id === id && item.batchNumber === batchNumber && item.unit === currentUnit) {
                // Recalculate Price
                // We need access to the original medicine object or packing details
                // Assuming item has packing details merged or available
                const unitPrice = getUnitPrice(item, newUnit, null); // We might lose batch price ref here, ideally should store batchPrice in item

                // Better approach: Re-fetch price or deduce from Box Price
                // If current price is for 'strip', and we switch to 'tablet' -> price / perStrip

                // Let's use the helper assuming 'item' has 'packing' details inside it
                // We need to ensure 'item' has packing details.

                return { ...item, unit: newUnit, salePrice: unitPrice };
            }
            return item;
        }));
    };

    const removeFromCart = (id, batchNumber, unit) => {
        setCart(cart.filter(item => !(item._id === id && item.batchNumber === batchNumber && item.unit === unit)));
    };

    const totalAmount = cart.reduce((sum, item) => sum + (item.salePrice * item.quantity), 0);
    const totalTax = cart.reduce((sum, item) => {
        const itemTotal = item.salePrice * item.quantity;
        const taxRate = (item.gst || 0) + (item.advanceTax || 0) + (item.saleTax || 0);
        return sum + (itemTotal * taxRate / 100);
    }, 0);

    // Calculate discount based on percentage if provided, otherwise use amount
    let discount = 0;
    if (discountPercentage > 0) {
        discount = ((totalAmount + totalTax) * discountPercentage) / 100;
    } else {
        discount = parseFloat(discountAmount) || 0;
    }

    // Final Payable Amount (Rounded for professional cash handling)
    const netAmount = Math.round(Math.max(0, totalAmount + totalTax - discount));

    // Keyboard Shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            // F1 or / to focus search
            if (e.key === 'F1' || (e.key === '/' && document.activeElement.tagName !== 'INPUT')) {
                e.preventDefault();
                document.querySelector('input[placeholder*="Search"]')?.focus();
            }
            // F12 to checkout
            if (e.key === 'F12') {
                e.preventDefault();
                handleCheckout();
            }
            // Alt + C to clear cart
            if (e.altKey && e.key === 'c') {
                e.preventDefault();
                setCart([]);
            }
            // Space to start new sale when receipt is showing
            if (e.key === ' ' && showReceipt) {
                e.preventDefault();
                setShowReceipt(false);
                resetForm();
            }
            // Escape to blur and clear search
            if (e.key === 'Escape') {
                if (showReceipt) setShowReceipt(false);
                document.activeElement.blur();
                setSearchTerm('');
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [cart, netAmount]); // Re-bind when cart changes for handleCheckout context

    const resetForm = () => {
        setCart([]);
        setCustomerPhone('');
        setCustomerEmail('');
        setCustomerName('');
        setCustomerId(null);
        setDiscountAmount(0);
        setDiscountPercentage(0);
        setPaidAmount('');
        setDoctorName('');
        setPatientAge('');
        setPatientGender('');
        setNotes('');
        setPaymentReference('');
        setSearchTerm('');
        setCustomerSearch('');
    };

    const [autoPrint, setAutoPrint] = useState(() => {
        return localStorage.getItem('shifahub_autoprint') === 'true';
    });

    useEffect(() => {
        localStorage.setItem('shifahub_autoprint', autoPrint);
    }, [autoPrint]);

    // Reliable Printing Logic
    const handlePrint = (sale, style = 'thermal') => {
        if (!sale) return;
        if (style === 'thermal') {
            printRecord(store, sale, 'sale');
        } else {
            printStandardInvoice(store, sale, 'sale');
        }
    };

    const createSaleMutation = useMutation({
        mutationFn: (saleData) => api.post('/sale', saleData),
        onSuccess: (res) => {
            queryClient.invalidateQueries({ queryKey: ['medicines-search'] });
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            queryClient.invalidateQueries({ queryKey: ['customers'] });
            setLastSale(res.data.sale);
            setShowReceipt(true);
            resetForm();
            localStorage.removeItem('shifahub_pending_cart');

            // Success Sound
            try {
                const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3'); // POS success sound
                audio.volume = 0.4;
                audio.play();
            } catch (e) { console.error("Sound play failed", e); }

            // Pro Tip: Auto-trigger print if enabled
            if (autoPrint) {
                handlePrint(res.data.sale);
            }

            // Sync Stats & Recent Customers
            queryClient.invalidateQueries({ queryKey: ['sales-stats-today'] });
            if (customerId) {
                const selectedCust = { _id: customerId, name: customerName, phone: customerPhone };
                addToRecentCustomers(selectedCust);
            }
        },
        onError: (error) => {
            toast.error(`Checkout failed: ${error.response?.data?.msg || error.message}`);
        }
    });

    const cancelSaleMutation = useMutation({
        mutationFn: (saleId) => api.post(`/sale/${saleId}/cancel`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['sales'] });
            setShowReceipt(false);
            resetForm();
            toast.success(t('saleCancelled', 'Sale cancelled successfully'));
        },
        onError: (err) => {
            toast.error(err.response?.data?.msg || 'Failed to cancel sale');
        }
    });

    const handleCancelSale = () => {
        if (!lastSale?._id) return;
        if (window.confirm('Are you sure you want to cancel this sale? Stock will be restored.')) {
            cancelSaleMutation.mutate(lastSale._id);
        }
    };

    const handleCheckout = async () => {
        if (cart.length === 0 || isOfflineProcessing) return;

        const saleData = {
            items: cart.map(item => ({
                medicineId: item._id,
                quantity: item.quantity,
                name: item.name,
                salePrice: item.salePrice,
                taxRate: (item.gst || 0) + (item.advanceTax || 0) + (item.saleTax || 0),
                taxAmount: (item.salePrice * item.quantity * ((item.gst || 0) + (item.advanceTax || 0) + (item.saleTax || 0)) / 100),
                batchNumber: item.batchNumber,
                expiry: item.expiry,
                unit: item.unit,
                total: (item.salePrice * item.quantity) // Backend will add tax to this if needed or take as gross
            })),
            customerName: customerName || 'Guest',
            customerPhone,
            customerEmail,
            customerId,
            autoCreateCustomer,
            subtotal: parseFloat(totalAmount) || 0,
            taxAmount: parseFloat(totalTax) || 0,
            total: Math.round(netAmount),
            paidAmount: (paidAmount === '' || isNaN(parseFloat(paidAmount))) ? Math.round(netAmount) : parseFloat(paidAmount),
            discountAmount: discount,
            discountPercentage: discountPercentage,
            paymentMethod,
            paymentStatus: netAmount > ((paidAmount === '' || isNaN(parseFloat(paidAmount))) ? netAmount : parseFloat(paidAmount)) ? 'Credit' : 'Paid',
            doctorName,
            patientDetails: {
                age: patientAge ? parseInt(patientAge) : undefined,
                gender: patientGender || undefined
            },
            notes,
            paymentReference
        };

        if (isOnline) {
            createSaleMutation.mutate(saleData);
        } else {
            setIsOfflineProcessing(true);
            try {
                const offlineSale = {
                    ...saleData,
                    offlineId: uuidv4(),
                    isSynced: false,
                    createdAt: new Date(),
                };
                await saveOfflineSale(offlineSale);
                toast.success(t('saleRecorded') + ' (Offline)');
                resetForm();
            } catch (error) {
                console.error('Offline Sale Error:', error);
                toast.error('Failed to record offline sale. Please try again.');
            } finally {
                setIsOfflineProcessing(false);
            }
        }
    };

    const downloadInvoice = async () => {
        if (!lastSale) return;
        try {
            const response = await api.get(`/sale/${lastSale._id}/pdf`, {
                responseType: 'blob', // Important for handling binary data
            });
            const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `invoice-${lastSale.invoiceNumber || lastSale._id}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error(err);
            // Show specific error from backend
            toast.error(`Sale Failed: ${err.response?.data?.msg || err.message}`);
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
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center justify-between w-full">
                        <div className="flex items-center gap-3">
                            <ShoppingCart className="text-shifa-blue w-10 h-10" />
                            {t('sales', 'Sales & POS')}
                            <ContextualHelp articleId="POS & Sales Guide" />
                        </div>
                        {dailyStats && (
                            <div className="flex items-center gap-4">
                                <motion.div
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="hidden md:flex flex-col items-end px-6 py-3 bg-white rounded-3xl shadow-sm border border-slate-100"
                                >
                                    <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-1">{isRtl ? 'آج کی فروخت' : 'Sales Today'}</span>
                                    <span className="text-2xl font-black text-slate-900 tabular-nums">{dailyStats.count || 0}</span>
                                </motion.div>
                                <motion.div
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.1 }}
                                    className="flex flex-col items-end px-6 py-3 bg-slate-900 rounded-3xl shadow-xl border border-slate-800"
                                >
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'آج کی آمدنی' : "Today's Revenue"}</span>
                                    <span className="text-2xl font-black text-emerald-400 tabular-nums">PKR {(dailyStats.totalRevenue || 0).toLocaleString()}</span>
                                </motion.div>
                            </div>
                        )}
                    </h1>
                    <div className="flex items-center gap-2 mt-2">
                        {isOnline ? (
                            <span className="flex items-center gap-1.5 text-[10px] font-black uppercase bg-green-50 text-shifa-green px-3 py-1 rounded-full border border-green-100 shadow-sm">
                                <Wifi className="w-3 h-3" /> {t('online')}
                            </span>
                        ) : (
                            <span className="flex items-center gap-1.5 text-[10px] font-black uppercase bg-red-50 text-red-500 px-3 py-1 rounded-full border border-red-100 shadow-sm">
                                <WifiOff className="w-3 h-3" /> {t('offline')}
                            </span>
                        )}

                        {/* Auto-Print Toggle */}
                        <button
                            onClick={() => setAutoPrint(!autoPrint)}
                            className={`flex items-center gap-2 px-3 py-1 rounded-full border transition-all text-[10px] font-black uppercase ${autoPrint ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-slate-50 text-slate-400 border-slate-100'}`}
                        >
                            <Printer className="w-3 h-3" />
                            {autoPrint ? 'Auto-Print: ON' : 'Auto-Print: OFF'}
                            <div className={`w-2 h-2 rounded-full ${autoPrint ? 'bg-amber-500 animate-pulse' : 'bg-slate-300'}`}></div>
                        </button>
                    </div>
                </div>

                {/* Keyboard Shortcuts Hint */}
                <div className="hidden md:flex items-center gap-4 mb-4 px-2">
                    <div className="flex items-center gap-2 text-[9px] font-black text-slate-400 uppercase tracking-[0.15em] bg-slate-50/50 px-4 py-2 rounded-2xl border border-slate-100">
                        <kbd className="bg-white px-1.5 py-0.5 rounded shadow-sm border border-slate-200 text-slate-600 font-sans">F1</kbd> Search
                        <span className="opacity-20 mx-1">|</span>
                        <kbd className="bg-white px-1.5 py-0.5 rounded shadow-sm border border-slate-200 text-slate-600 font-sans">F12</kbd> Checkout
                        <span className="opacity-20 mx-1">|</span>
                        <kbd className="bg-white px-1.5 py-0.5 rounded shadow-sm border border-slate-200 text-slate-600 font-sans">ALT+C</kbd> Clear Cart
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-4 mb-6">
                    <button
                        onClick={() => setActiveTab('pos')}
                        className={`flex-1 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'pos' ? 'bg-slate-900 text-white shadow-lg' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
                    >
                        <ShoppingCart className="w-5 h-5" /> POS
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`flex-1 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'history' ? 'bg-slate-900 text-white shadow-lg' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
                    >
                        <History className="w-5 h-5" /> History & Returns
                    </button>
                </div>

                {activeTab === 'pos' ? (
                    <>
                        {/* Frequently Sold Quick Add Bar */}
                        {topSellers && topSellers.length > 0 && (
                            <div className="mb-4 overflow-x-auto custom-scrollbar-hide pb-2">
                                <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 rounded-2xl border border-amber-100/50 whitespace-nowrap">
                                        <Zap className="w-3.5 h-3.5 text-amber-500" />
                                        <span className="text-[10px] font-black uppercase text-amber-600 tracking-tighter">Quick Add</span>
                                    </div>
                                    {topSellers.map(seller => (
                                        <button
                                            key={seller._id}
                                            onClick={() => addToCart({ ...seller, salePrice: seller.currentSalePrice })}
                                            className="px-4 py-2 bg-white rounded-2xl border border-slate-100 shadow-sm hover:border-shifa-blue hover:text-shifa-blue transition-all whitespace-nowrap text-xs font-black text-slate-900 flex items-center gap-2 group"
                                        >
                                            {seller.name}
                                            <Plus className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Search & Selection */}
                        {/* Inventory Search Input */}
                        <div className="relative group mb-8">
                            <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                                <Search className={`w-6 h-6 ${isRtl ? 'order-last mr-2' : ''} text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                            </div>
                            <input
                                type="text"
                                placeholder={t('searchPlaceholder', 'Search medicine name or scan barcode...')}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={(e) => {
                                    // Handle Handheld Scanners
                                    const isScannerEnabled = store?.receiptSettings?.enableHandheldScanner || store?.advancedSettings?.scannerMode === 'pro';

                                    if (e.key === 'Enter' && isScannerEnabled && searchTerm.length > 3) {
                                        // If exact match found or it looks like a barcode, auto-add
                                        if (medicines && medicines.length === 1) {
                                            const med = medicines[0];
                                            addToCart({ ...med, salePrice: med.currentSalePrice || med.batches?.[0]?.salePrice || 0 });
                                            setSearchTerm('');
                                        } else if (searchTerm.match(/^\d+$/)) {
                                            // Fallback for numeric only scans
                                            handleScan(searchTerm);
                                        }
                                    } else if (e.key === 'Enter' && !searchTerm && cart.length > 0) {
                                        // Enter on empty search jumps to payment
                                        e.preventDefault();
                                        document.querySelector('input[placeholder*="Paying Now"]')?.focus();
                                    }
                                }}
                                className={`w-full ${isRtl ? 'pr-14 pl-28 text-right' : 'pl-16 pr-28'} py-6 bg-slate-50 border-2 border-transparent rounded-[2rem] text-xl text-slate-900 focus:outline-none focus:bg-white focus:border-shifa-blue/30 transition-all font-black placeholder:text-slate-300 shadow-inner group-hover:bg-slate-100/50`}
                            />

                            {/* Scan Button (Mobile/Tablet specific) */}
                            {store?.optionalExtras?.hasScannerSupport && store?.receiptSettings?.enableCameraScanner && (
                                <div className={`absolute inset-y-0 ${isRtl ? 'left-4' : 'right-4'} flex items-center gap-2`}>
                                    <button
                                        onClick={() => setShowScanner(true)}
                                        className="p-3 bg-shifa-blue text-white rounded-2xl shadow-lg shadow-shifa-blue/20 hover:scale-105 transition-transform"
                                        title="Open Camera Scanner"
                                    >
                                        <Zap className="w-6 h-6" />
                                    </button>
                                </div>
                            )}


                            {/* Search Results Dropdown */}
                            <AnimatePresence>
                                {medicines && medicines.length > 0 && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="absolute top-full left-0 right-0 mt-4 bg-white/90 backdrop-blur-xl rounded-[2.5rem] border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.1)] z-[100] overflow-hidden p-2"
                                    >
                                        <div className="max-h-[450px] overflow-y-auto custom-scrollbar">
                                            {medicines.map(med => {
                                                const isLowStock = med.totalStock <= med.minStock;
                                                // Get nearest expiry from batches if available
                                                const nearestExpiry = med.batches?.length > 0
                                                    ? new Date(Math.min(...med.batches.map(b => new Date(b.expiry))))
                                                    : null;
                                                const isNearExpiry = nearestExpiry && (nearestExpiry - new Date()) < (90 * 24 * 60 * 60 * 1000); // 90 days

                                                return (
                                                    <button
                                                        key={med._id}
                                                        onClick={() => addToCart({ ...med, salePrice: med.currentSalePrice || med.batches?.[0]?.salePrice || 0 })}
                                                        disabled={med.totalStock === 0}
                                                        className="w-full flex items-center justify-between p-5 hover:bg-shifa-blue/5 rounded-[1.8rem] transition-all group disabled:opacity-40 mb-1 last:mb-0"
                                                    >
                                                        <div className="flex items-center gap-5">
                                                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${isLowStock ? 'bg-red-50 text-red-500' : 'bg-slate-50 text-slate-400 group-hover:bg-white group-hover:text-shifa-blue shadow-sm'}`}>
                                                                <div className="text-center">
                                                                    <span className="block text-[10px] uppercase font-black opacity-60">Qty</span>
                                                                    <span className="block text-lg font-black">{med.totalStock}</span>
                                                                </div>
                                                            </div>
                                                            <div className={isRtl ? 'text-right' : 'text-left'}>
                                                                <p className="font-black text-slate-900 text-lg group-hover:text-shifa-blue transition-colors">{med.name}</p>
                                                                <div className="flex flex-wrap gap-2 mt-1">
                                                                    <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md text-[10px] font-black uppercase tracking-tighter">
                                                                        {med.category || 'Medicine'}
                                                                    </span>
                                                                    {nearestExpiry && (
                                                                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-tighter flex items-center gap-1 ${isNearExpiry ? 'bg-amber-100 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                                                            <Clock className="w-3 h-3" />
                                                                            Exp: {new Date(nearestExpiry).toLocaleDateString()}
                                                                        </span>
                                                                    )}
                                                                    {med.rackLocation && (
                                                                        <span className="px-2 py-0.5 bg-blue-50 text-shifa-blue rounded-md text-[10px] font-black uppercase tracking-tighter">
                                                                            Loc: {med.rackLocation}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className={isRtl ? 'text-left' : 'text-right'}>
                                                            <p className="font-black text-slate-900 text-xl tracking-tight">PKR {med.currentSalePrice || med.batches?.[0]?.salePrice || 0}</p>
                                                            <div className="flex items-center gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                                                                <span className="text-[10px] font-black text-shifa-green uppercase tracking-widest">Add to cart</span>
                                                                <Plus className="w-4 h-4 text-shifa-green" />
                                                            </div>
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Cart Header */}
                        <div className="flex items-center justify-between mb-4 mt-8 px-2">
                            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                                <ShoppingBag className="w-6 h-6 text-shifa-blue" />
                                {t('cartItems', 'Cart Items')}
                                <span className="ml-2 px-2.5 py-0.5 bg-shifa-blue/10 text-shifa-blue rounded-full text-xs font-black">
                                    {cart.length}
                                </span>
                            </h3>
                            {cart.length > 0 && (
                                <button
                                    onClick={() => setCart([])}
                                    className="text-[10px] font-black uppercase text-red-400 hover:text-red-500 transition-all flex items-center gap-1.5 px-4 py-2 hover:bg-red-50 rounded-xl"
                                >
                                    <Trash2 className="w-3.5 h-3.5" /> {t('clearCart')}
                                </button>
                            )}
                        </div>

                        {/* Cart Table */}
                        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                            {cart.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-slate-300">
                                    <div className="w-32 h-32 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                                        <ShoppingCart className="w-14 h-14 opacity-20" />
                                    </div>
                                    <p className="text-xl font-black text-slate-400 italic">{t('cartEmpty')}</p>
                                    <p className="text-sm font-bold opacity-60 mt-1">{t('searchToItems')}</p>
                                </div>
                            ) : (
                                <table className="w-full text-left border-separate border-spacing-y-3" dir={isRtl ? 'rtl' : 'ltr'}>
                                    <thead>
                                        <tr className="text-slate-400 font-black text-[10px] uppercase tracking-[0.2em]">
                                            <th className={`pb-2 ${isRtl ? 'text-right' : 'text-left'} pl-4`}>{t('medicine', 'Medicine')}</th>
                                            <th className={`pb-2 ${isRtl ? 'text-right' : 'text-left'}`}>{t('price', 'Price')}</th>
                                            <th className="pb-2 text-center">{t('quantity', 'Qty')}</th>
                                            <th className={`pb-2 ${isRtl ? 'text-left' : 'text-right'} pr-4`}>{t('total', 'Total')}</th>
                                            <th className="pb-2"></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {cart.map(item => (
                                            <motion.tr
                                                layout
                                                initial={{ opacity: 0, scale: 0.98 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                key={item._id}
                                                className={`group ${new Date(item.expiry) - new Date() < (30 * 24 * 60 * 60 * 1000) ? 'bg-amber-50/80 hover:bg-amber-100/80 shadow-amber-100' : 'bg-slate-50/50 hover:bg-white'} transition-all shadow-sm hover:shadow-md rounded-[2rem] overflow-hidden`}
                                            >
                                                <td className="py-5 pl-4 rounded-l-[1.5rem]">
                                                    <div className="flex flex-col">
                                                        <span className="font-black text-slate-900 group-hover:text-shifa-blue transition-colors text-base">
                                                            {item.name}
                                                            {new Date(item.expiry) - new Date() < (30 * 24 * 60 * 60 * 1000) && (
                                                                <span className="ml-2 inline-flex items-center gap-1 text-[8px] bg-amber-500 text-white px-2 py-0.5 rounded-full uppercase tracking-tighter animate-pulse">
                                                                    <AlertCircle className="w-2.5 h-2.5" /> Near Expiry
                                                                </span>
                                                            )}
                                                        </span>
                                                        <div className="flex flex-wrap gap-2 mt-1">
                                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter bg-slate-100 px-1.5 py-0.5 rounded">
                                                                Batch: #{item.batchNumber}
                                                            </span>
                                                            {item.expiry && (
                                                                <span className="text-[9px] font-black text-amber-500 uppercase tracking-tighter bg-amber-50 px-1.5 py-0.5 rounded">
                                                                    Exp: {new Date(item.expiry).toLocaleDateString()}
                                                                </span>
                                                            )}
                                                            <span className={`text-[9px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded ${item.totalStock <= (item.minStock || 5) ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-500'}`}>
                                                                Stock: {item.totalStock} left
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-5">
                                                    <span className="font-black text-slate-600">PKR {parseFloat(item.salePrice).toFixed(2)}</span>
                                                    <div className="text-[10px] text-slate-400 font-bold uppercase">Per {item.unit}</div>
                                                </td>
                                                <td className="py-5">
                                                    <div className="flex flex-col items-center gap-2">
                                                        {/* Unit Selector */}
                                                        {item.packing && (
                                                            <div className="flex bg-slate-100 rounded-lg p-0.5 mb-1">
                                                                {['box', 'strip', 'tablet'].map(u => {
                                                                    // Only show unit if valid for this med (or always show standard 3)
                                                                    // Simple check:
                                                                    const isActive = item.unit === u;
                                                                    return (
                                                                        <button
                                                                            key={u}
                                                                            onClick={() => {
                                                                                // Calculate new price
                                                                                // Base price is usually calculated from the item's current price reversed or stored
                                                                                // Hack: derive base box price first
                                                                                let boxPrice = 0;
                                                                                const { perBox = 1, perStrip = 1 } = item.packing;

                                                                                if (item.unit === 'box') boxPrice = item.salePrice;
                                                                                else if (item.unit === 'strip') boxPrice = item.salePrice * perBox;
                                                                                else if (item.unit === 'tablet') boxPrice = item.salePrice * perBox * perStrip;

                                                                                let newPrice = 0;
                                                                                if (u === 'box') newPrice = boxPrice;
                                                                                else if (u === 'strip') newPrice = boxPrice / perBox;
                                                                                else if (u === 'tablet') newPrice = boxPrice / (perBox * perStrip);

                                                                                setCart(cart.map(c => c === item ? { ...c, unit: u, salePrice: newPrice } : c));
                                                                            }}
                                                                            className={`px-2 py-0.5 text-[9px] font-black uppercase rounded-md transition-all ${isActive ? 'bg-white text-shifa-blue shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                                                                        >
                                                                            {u.substr(0, 3)}
                                                                        </button>
                                                                    )
                                                                })}
                                                            </div>
                                                        )}

                                                        <div className="relative">
                                                            <div className="flex items-center justify-center gap-3 bg-white p-1 rounded-xl shadow-inner border border-slate-100 w-fit mx-auto">
                                                                <button
                                                                    onClick={() => updateQuantity(item._id, item.batchNumber, item.unit, item.quantity - 1)}
                                                                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-50 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-all"
                                                                >
                                                                    <Minus className="w-3.5 h-3.5" />
                                                                </button>
                                                                <input
                                                                    type="number"
                                                                    value={item.quantity}
                                                                    onFocus={() => setActiveQtyItem({ id: item._id, batch: item.batchNumber, unit: item.unit })}
                                                                    onChange={(e) => updateQuantity(item._id, item.batchNumber, item.unit, e.target.value)}
                                                                    className="font-black text-slate-900 w-12 text-center text-sm bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none cursor-pointer"
                                                                />
                                                                <button
                                                                    onClick={() => updateQuantity(item._id, item.batchNumber, item.unit, item.quantity + 1)}
                                                                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-50 text-slate-400 hover:bg-emerald-50 hover:text-emerald-500 transition-all"
                                                                >
                                                                    <Plus className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>

                                                            {/* Quick Qty Popover */}
                                                            <AnimatePresence>
                                                                {activeQtyItem?.id === item._id && activeQtyItem?.batch === item.batchNumber && activeQtyItem?.unit === item.unit && (
                                                                    <motion.div
                                                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                                                        exit={{ opacity: 0, scale: 0.95 }}
                                                                        className="absolute z-[200] top-full left-1/2 -translate-x-1/2 mt-2 bg-slate-900 text-white rounded-2xl shadow-2xl p-2 flex gap-1 border border-white/10"
                                                                    >
                                                                        {[1, 5, 10, 12, 30].map(q => (
                                                                            <button
                                                                                key={q}
                                                                                onClick={() => {
                                                                                    updateQuantity(item._id, item.batchNumber, item.unit, q);
                                                                                    setActiveQtyItem(null);
                                                                                }}
                                                                                className="w-10 h-10 rounded-xl hover:bg-shifa-blue transition-colors font-black text-xs"
                                                                            >
                                                                                {q}
                                                                            </button>
                                                                        ))}
                                                                        <button
                                                                            onClick={() => setActiveQtyItem(null)}
                                                                            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-red-500 transition-colors"
                                                                        >
                                                                            <X className="w-3.5 h-3.5 mx-auto" />
                                                                        </button>
                                                                    </motion.div>
                                                                )}
                                                            </AnimatePresence>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className={`py-5 ${isRtl ? 'text-left' : 'text-right'} font-black text-slate-900 text-lg pr-4`}>
                                                    PKR {(item.salePrice * item.quantity).toLocaleString()}
                                                </td>
                                                <td className="py-5 pr-4 rounded-r-[1.5rem] text-right">
                                                    <button onClick={() => removeFromCart(item._id, item.batchNumber, item.unit)} className="p-2 text-slate-300 hover:text-red-500 transition-colors bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100">
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            </motion.tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </>
                ) : (
                    <SalesHistory
                        isRtl={isRtl}
                        onPrint={(sale) => handlePrint(sale)}
                    />
                )}
            </motion.div>

            {/* Right: Checkout Sidebar - Only show in POS mode */}
            {
                activeTab === 'pos' && (
                    <motion.div
                        initial={{ opacity: 0, x: isRtl ? -20 : 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="w-full lg:w-96 flex flex-col h-full bg-slate-900 rounded-[2.5rem] shadow-2xl relative overflow-hidden text-white"
                    >
                        {/* Glassmorphic Background Accents */}
                        <div className="absolute top-0 right-0 w-40 h-40 bg-shifa-blue/20 rounded-full blur-3xl opacity-50 -mr-10 -mt-10" />
                        <div className="absolute bottom-40 left-0 w-32 h-32 bg-shifa-green/10 rounded-full blur-3xl opacity-30 -ml-10" />

                        {/* Sidebar Header */}
                        <div className="p-8 pb-4 flex items-center justify-between relative z-10">
                            <h3 className="text-xl font-black flex items-center gap-2">
                                <Calculator className="w-6 h-6 text-shifa-blue" />
                                {t('checkout', 'Checkout')}
                            </h3>
                            <button
                                onClick={resetForm}
                                className="text-[10px] font-black uppercase bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl transition-all border border-white/5 active:scale-95"
                            >
                                {t('reset', 'Reset Form')}
                            </button>
                        </div>

                        {/* Scrollable Form Content */}
                        <div className="flex-1 overflow-y-auto px-8 pb-8 space-y-8 custom-scrollbar relative z-10">

                            {/* 1. Patient Identification */}
                            <div className="space-y-4 pt-2">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                        <div className="w-1.5 h-1.5 rounded-full bg-shifa-blue"></div>
                                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Patient Identification</span>
                                    </div>

                                    {/* Recent Customers Quick-Pick */}
                                    {!isGuestMode && recentCustomers.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {recentCustomers.map(cust => (
                                                <button
                                                    key={cust._id}
                                                    onClick={() => {
                                                        setCustomerId(cust._id);
                                                        setCustomerName(cust.name);
                                                        setCustomerPhone(cust.phone);
                                                        setCustomerSearch(cust.name);
                                                    }}
                                                    className="px-3 py-1 bg-white/5 hover:bg-shifa-blue/20 text-[10px] font-bold rounded-lg border border-white/10 transition-all"
                                                >
                                                    {cust.name}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    <div className="flex bg-white/10 p-0.5 rounded-xl border border-white/5">
                                        <button
                                            onClick={() => setIsGuestMode(true)}
                                            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${isGuestMode ? 'bg-white text-slate-900 shadow-lg' : 'text-slate-400 hover:text-white'}`}
                                        >
                                            {isRtl ? 'واک ان' : 'Guest'}
                                        </button>
                                        <button
                                            onClick={() => setIsGuestMode(false)}
                                            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${!isGuestMode ? 'bg-white text-slate-900 shadow-lg' : 'text-slate-400 hover:text-white'}`}
                                        >
                                            {isRtl ? 'رجسٹرڈ' : 'Registered'}
                                        </button>
                                    </div>
                                </div>
                                <AnimatePresence mode="wait">
                                    {!isGuestMode && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            className="space-y-4 overflow-hidden"
                                        >
                                            <div className="relative group">
                                                <Search className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-shifa-blue transition-colors`} />
                                                <input
                                                    type="text"
                                                    placeholder={isRtl ? 'کسٹمر تلاش کریں...' : 'Search Patient...'}
                                                    value={customerSearch}
                                                    onChange={(e) => setCustomerSearch(e.target.value)}
                                                    className={`w-full ${isRtl ? 'pr-12' : 'pl-12'} bg-white/5 border border-white/10 rounded-2xl py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-bold placeholder:text-slate-500 text-sm`}
                                                />
                                                {/* Customer Results Dropdown */}
                                                <AnimatePresence>
                                                    {customerResults && customerResults.length > 0 && (
                                                        <motion.div
                                                            initial={{ opacity: 0, y: 10 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, y: 10 }}
                                                            className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl border border-slate-100 shadow-2xl z-[110] overflow-hidden"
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

                                            <div className="grid grid-cols-1 gap-3">
                                                <input
                                                    type="text"
                                                    placeholder={t('fullName', 'Full Name')}
                                                    value={customerName}
                                                    onChange={(e) => {
                                                        setCustomerName(e.target.value);
                                                        if (customerId) setCustomerId(null);
                                                    }}
                                                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-black placeholder:text-slate-600 text-sm"
                                                />
                                                <div className="grid grid-cols-2 gap-3">
                                                    <input
                                                        type="text"
                                                        placeholder={t('phone', 'Phone')}
                                                        value={customerPhone}
                                                        onChange={(e) => {
                                                            setCustomerPhone(e.target.value);
                                                            if (customerId) setCustomerId(null);
                                                        }}
                                                        className="bg-white/5 border border-white/10 rounded-2xl px-5 py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-black placeholder:text-slate-600 text-sm"
                                                    />
                                                    <input
                                                        type="email"
                                                        placeholder={t('email', 'Email (Optional)')}
                                                        value={customerEmail}
                                                        onChange={(e) => {
                                                            setCustomerEmail(e.target.value);
                                                            if (customerId) setCustomerId(null);
                                                        }}
                                                        className="bg-white/5 border border-white/10 rounded-2xl px-5 py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-black placeholder:text-slate-600 text-sm"
                                                    />
                                                </div>

                                                {!customerId && customerPhone && (
                                                    <div className="flex items-center justify-between px-2 py-1">
                                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('saveCustomerToggle')}</span>
                                                        <button
                                                            onClick={() => setAutoCreateCustomer(!autoCreateCustomer)}
                                                            className={`w-10 h-5 rounded-full p-1 transition-colors duration-200 focus:outline-none ${autoCreateCustomer ? 'bg-shifa-green' : 'bg-slate-700'}`}
                                                        >
                                                            <div className={`w-3 h-3 bg-white rounded-full shadow-md transform transition-transform duration-200 ${autoCreateCustomer ? (isRtl ? '-translate-x-5' : 'translate-x-5') : 'translate-x-0'}`} />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* 2. Prescriber & Context (Collapsible for speed) */}
                            <div className="border-t border-white/5 pt-6">
                                <button
                                    onClick={() => setShowProDetails(!showProDetails)}
                                    className="w-full flex items-center justify-between mb-2 group/pro"
                                >
                                    <div className="flex items-center gap-2">
                                        <div className={`w-1.5 h-1.5 rounded-full ${showProDetails ? 'bg-shifa-blue' : 'bg-slate-500'}`}></div>
                                        <span className={`text-[10px] font-black uppercase tracking-widest ${showProDetails ? 'text-shifa-blue' : 'text-slate-400 group-hover/pro:text-slate-200'}`}>
                                            Prescriber & Patient Details (Optional)
                                        </span>
                                    </div>
                                    <ChevronRight className={`w-4 h-4 text-slate-500 transition-transform ${showProDetails ? 'rotate-90' : ''}`} />
                                </button>

                                <AnimatePresence>
                                    {showProDetails && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            className="overflow-hidden space-y-4 pt-4"
                                        >
                                            <div className="grid grid-cols-2 gap-3">
                                                <input
                                                    type="text"
                                                    placeholder={t('doctorName', 'Doctor Name (Optional)')}
                                                    value={doctorName}
                                                    onChange={(e) => setDoctorName(e.target.value)}
                                                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-black placeholder:text-slate-600 text-sm"
                                                />
                                                <input
                                                    type="text"
                                                    placeholder={t('refId', 'REF/ID (Optional)')}
                                                    value={paymentReference}
                                                    onChange={(e) => setPaymentReference(e.target.value)}
                                                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-black placeholder:text-slate-600 text-sm"
                                                />
                                            </div>
                                            <div className="grid grid-cols-2 gap-3">
                                                <input
                                                    type="number"
                                                    placeholder={t('age', 'Age (Optional)')}
                                                    value={patientAge}
                                                    onChange={(e) => setPatientAge(e.target.value)}
                                                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-black placeholder:text-slate-600 text-sm"
                                                />
                                                <select
                                                    value={patientGender}
                                                    onChange={(e) => setPatientGender(e.target.value)}
                                                    className={`w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-black text-sm ${!patientGender ? 'text-slate-600' : 'text-slate-900'}`}
                                                >
                                                    <option value="" className="text-slate-800">{t('gender', 'Gender (Optional)')}</option>
                                                    <option value="Male" className="text-slate-800">Male</option>
                                                    <option value="Female" className="text-slate-800">Female</option>
                                                    <option value="Other" className="text-slate-800">Other</option>
                                                </select>
                                            </div>
                                            <textarea
                                                placeholder={t('notes', 'Accounting Notes (Optional)...')}
                                                value={notes}
                                                onChange={(e) => setNotes(e.target.value)}
                                                rows="2"
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-black placeholder:text-slate-600 text-sm resize-none"
                                            />
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* 3. Financial Summary */}
                            <div className="space-y-4 border-t border-white/5 pt-6">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-shifa-blue"></div>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Payment Summary</span>
                                </div>

                                <div className="space-y-3">
                                    <div className="flex justify-between items-center px-1">
                                        <span className="text-xs font-black text-slate-300 uppercase tracking-widest">{t('subtotal')}</span>
                                        <span className="text-lg font-black text-white">PKR {totalAmount.toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between items-center px-1">
                                        <span className="text-xs font-black text-slate-300 uppercase tracking-widest">{t('taxes')}</span>
                                        <span className="text-lg font-black text-blue-400">PKR {totalTax.toLocaleString()}</span>
                                    </div>

                                    <div className="flex justify-between items-center px-1 py-1">
                                        <span className="text-xs font-black text-slate-300 uppercase tracking-widest">{t('discount')}</span>
                                        <div className="flex items-center bg-white/5 rounded-2xl p-1 border border-white/10 focus-within:bg-white transition-all group/disc">
                                            <div className="flex items-center px-2">
                                                <input
                                                    type="number"
                                                    value={discountPercentage || ''}
                                                    onChange={(e) => {
                                                        const p = parseFloat(e.target.value) || 0;
                                                        setDiscountPercentage(p);
                                                        setDiscountAmount(((totalAmount + totalTax) * p) / 100);
                                                    }}
                                                    className="w-12 bg-transparent text-center font-black group-focus-within/disc:text-slate-900 focus:outline-none text-sm"
                                                    placeholder="0"
                                                />
                                                <span className="text-[10px] font-black opacity-40 group-focus-within/disc:text-slate-400">%</span>
                                            </div>
                                            <div className="w-px h-4 bg-white/10 group-focus-within/disc:bg-slate-200" />
                                            <div className="flex items-center px-2">
                                                <input
                                                    type="number"
                                                    value={discountAmount || ''}
                                                    onChange={(e) => {
                                                        const a = parseFloat(e.target.value) || 0;
                                                        setDiscountAmount(a);
                                                        if (totalAmount + totalTax > 0) setDiscountPercentage((a / (totalAmount + totalTax)) * 100);
                                                    }}
                                                    className="w-20 bg-transparent text-center font-black group-focus-within/disc:text-slate-900 focus:outline-none text-sm"
                                                    placeholder="0"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {discountAmount > 0 && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="bg-emerald-500/10 text-emerald-400 p-3 rounded-2xl flex items-center justify-between text-[10px] font-black uppercase tracking-wider border border-emerald-500/20"
                                    >
                                        <div className="flex items-center gap-2">
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            {t('youAreSaving', 'You are saving')}
                                        </div>
                                        <span>PKR {discountAmount.toLocaleString()}</span>
                                    </motion.div>
                                )}

                                <div className="mt-6 pt-6 border-t border-white/10 space-y-4">
                                    <div className="flex justify-between items-end">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('totalDue')}</span>
                                            <span className="text-4xl font-black tracking-tighter">PKR {netAmount.toLocaleString()}</span>
                                        </div>
                                        <div className="bg-emerald-500 rounded-2xl p-3 shadow-lg shadow-emerald-500/20">
                                            <Banknote className="w-6 h-6" />
                                        </div>
                                    </div>

                                    {/* Amount Paid (Visible always for robustness) */}
                                    <div className="relative group">
                                        <CreditCard className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-shifa-blue`} />
                                        <input
                                            type="number"
                                            placeholder={isRtl ? 'ادائیگی کی رقم...' : 'Amount Paying Now...'}
                                            value={paidAmount}
                                            onChange={(e) => setPaidAmount(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleCheckout();
                                                }
                                            }}
                                            className={`w-full ${isRtl ? 'pr-12' : 'pl-12'} bg-white/5 border border-white/10 rounded-2xl py-4 focus:outline-none focus:bg-white focus:text-slate-900 transition-all font-black placeholder:text-slate-500 text-xl`}
                                        />

                                        {/* Quick Pay Buttons */}
                                        <div className="flex flex-wrap gap-1.5 mt-3">
                                            <button
                                                onClick={() => setPaidAmount(netAmount.toString())}
                                                className="px-3 py-1.5 rounded-xl bg-shifa-blue text-white text-[9px] font-black uppercase tracking-widest hover:bg-shifa-blue-dark transition-all"
                                            >
                                                {isRtl ? 'پورا دیں' : 'Exact Pay'}
                                            </button>
                                            {[500, 1000, 2000, 5000].map(amt => (
                                                <button
                                                    key={amt}
                                                    onClick={() => setPaidAmount(amt.toString())}
                                                    className="px-3 py-1.5 rounded-xl bg-white/5 text-slate-400 text-[9px] font-black uppercase tracking-widest hover:bg-white/10 hover:text-white transition-all border border-white/5"
                                                >
                                                    {amt}
                                                </button>
                                            ))}
                                        </div>
                                        {parseFloat(paidAmount) < netAmount && (
                                            <div className="absolute top-full left-1 mt-1 flex items-center gap-1.5 text-[10px] font-black text-red-400 uppercase">
                                                <AlertCircle className="w-3 h-3" />
                                                Balance: PKR {(netAmount - (parseFloat(paidAmount) || 0)).toLocaleString()}
                                            </div>
                                        )}
                                        {parseFloat(paidAmount) > netAmount && (
                                            <motion.div
                                                initial={{ opacity: 0, scale: 0.9 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                className="absolute top-full left-1 mt-1 flex items-center gap-1.5 text-[12px] font-black text-emerald-400 p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20 shadow-lg z-20"
                                            >
                                                <Banknote className="w-4 h-4" />
                                                Return Change: PKR {(parseFloat(paidAmount) - netAmount).toLocaleString()}
                                            </motion.div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* 4. Action Buttons */}
                            <div className="pt-4 grid grid-cols-2 gap-4 pb-4">
                                <button
                                    onClick={() => setPaymentMethod('cash')}
                                    className={`relative flex flex-col items-center gap-2 p-4 rounded-3xl border-2 transition-all ${paymentMethod === 'cash' ? 'bg-white text-slate-900 border-white' : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10'}`}
                                >
                                    <Banknote className="w-5 h-5" />
                                    <span className="text-[10px] font-black uppercase tracking-widest">{t('cash')}</span>
                                    {paymentMethod === 'cash' && <motion.div layoutId="payDot" className="absolute top-2 right-2 w-1.5 h-1.5 bg-shifa-green rounded-full" />}
                                </button>
                                <button
                                    onClick={() => setPaymentMethod('card')}
                                    className={`relative flex flex-col items-center gap-2 p-4 rounded-3xl border-2 transition-all ${paymentMethod === 'card' ? 'bg-white text-slate-900 border-white' : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10'}`}
                                >
                                    <CreditCard className="w-5 h-5" />
                                    <span className="text-[10px] font-black uppercase tracking-widest">{t('card')}</span>
                                    {paymentMethod === 'card' && <motion.div layoutId="payDot" className="absolute top-2 right-2 w-1.5 h-1.5 bg-shifa-blue rounded-full" />}
                                </button>
                            </div>

                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={handleCheckout}
                                disabled={cart.length === 0 || createSaleMutation.isPending || isOfflineProcessing}
                                className="w-full bg-shifa-blue hover:bg-shifa-blue-dark text-white py-6 rounded-[2rem] font-black text-xl shadow-2xl flex items-center justify-center gap-3 transition-all disabled:opacity-50 relative z-10"
                            >
                                {createSaleMutation.isPending || isOfflineProcessing ? (
                                    <span className="flex items-center gap-2">
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> {t('processing', 'Processing...')}
                                    </span>
                                ) : (
                                    <>
                                        {t('completeCheckout')}
                                        <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center">
                                            <CheckCircle2 className="w-5 h-5" />
                                        </div>
                                    </>
                                )}
                            </motion.button>
                        </div>
                    </motion.div>
                )
            }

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
                            className="bg-white w-full max-w-[400px] rounded-[3rem] shadow-2xl relative z-101 overflow-hidden"
                        >
                            <div className="p-8 text-center flex flex-col items-center max-h-[90vh] overflow-y-auto">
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

                                    {/* Customer Information */}
                                    <div className="mb-4 border-b border-slate-200 pb-4">
                                        <div className="flex justify-between mb-1">
                                            <span className="text-slate-400 font-bold text-xs uppercase">Customer</span>
                                            <span className="text-slate-900 font-black">{lastSale?.customerName || 'Guest'}</span>
                                        </div>
                                        {lastSale?.customerPhone && (
                                            <div className="flex justify-between mb-1">
                                                <span className="text-slate-400 font-bold text-xs uppercase">Phone</span>
                                                <span className="text-slate-900 font-black">{lastSale?.customerPhone}</span>
                                            </div>
                                        )}
                                        {lastSale?.customerEmail && (
                                            <div className="flex justify-between mb-1">
                                                <span className="text-slate-400 font-bold text-xs uppercase">Email</span>
                                                <span className="text-slate-900 font-black">{lastSale?.customerEmail}</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex justify-between mb-4">
                                        <span className="text-slate-400 font-bold text-xs uppercase">{t('totalItems')}</span>
                                        <span className="text-slate-900 font-black">{lastSale?.items?.length || 0}</span>
                                    </div>

                                    <div className="flex justify-between mb-4">
                                        <span className="text-slate-400 font-bold text-xs uppercase">Sold By</span>
                                        <span className="text-slate-900 font-black">{lastSale?.salesmanEmployeeId || 'OWNER'}</span>
                                    </div>

                                    {/* Subtotal */}
                                    <div className="flex justify-between mb-2">
                                        <span className="text-slate-400 font-bold text-xs uppercase">Subtotal</span>
                                        <span className="text-slate-900 font-black">PKR {lastSale?.subtotal?.toLocaleString()}</span>
                                    </div>

                                    {/* Discount Information */}
                                    {lastSale?.discountAmount > 0 && (
                                        <div className="flex justify-between mb-2">
                                            <span className="text-slate-400 font-bold text-xs uppercase">Discount</span>
                                            <span className="text-slate-900 font-black">
                                                {lastSale?.discountPercentage > 0
                                                    ? `-${lastSale.discountPercentage.toFixed(2)}% (-${lastSale.discountAmount.toFixed(2)})`
                                                    : `-PKR ${lastSale.discountAmount.toFixed(2)}`}
                                            </span>
                                        </div>
                                    )}

                                    {/* Total Due */}
                                    <div className="flex justify-between border-t border-slate-100 pt-4 mt-2">
                                        <span className="text-slate-400 font-bold text-xs uppercase">Total Bill</span>
                                        <span className="text-slate-900 font-black text-xl">PKR {lastSale?.total?.toLocaleString()}</span>
                                    </div>

                                    {/* Paid / Balance */}
                                    <div className="flex justify-between mt-1">
                                        <span className="text-slate-400 font-bold text-[10px] uppercase">Amount Paid</span>
                                        <span className="text-emerald-600 font-black">PKR {lastSale?.paidAmount?.toLocaleString()}</span>
                                    </div>

                                    {(lastSale?.total - lastSale?.paidAmount) > 0 && (
                                        <div className="flex justify-between mt-1 p-2 bg-red-50 rounded-xl">
                                            <span className="text-red-400 font-bold text-[10px] uppercase">Balance Due</span>
                                            <span className="text-red-500 font-black">PKR {Math.round(lastSale.total - lastSale.paidAmount).toLocaleString()}</span>
                                        </div>
                                    )}

                                    {/* Medicine List */}
                                    {lastSale?.items && lastSale.items.length > 0 && (
                                        <div className="mt-6 border-t border-slate-200 pt-4 max-h-40 overflow-y-auto">
                                            <h4 className="text-slate-400 font-bold text-xs uppercase mb-3">Medicine List</h4>
                                            <div className="space-y-2">
                                                {lastSale.items.map((item, index) => (
                                                    <div key={index} className="flex justify-between text-sm">
                                                        <span className="text-slate-700">{item.name}</span>
                                                        <span className="text-slate-900">PKR {item.salePrice?.toFixed(2)} x {item.quantity} = PKR {(item.salePrice * item.quantity)?.toFixed(2)}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 gap-3 w-full">
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            onClick={() => handlePrint(lastSale, 'thermal')}
                                            className="flex flex-col items-center gap-2 p-5 bg-slate-900 rounded-4xl text-white font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all shadow-xl shadow-slate-200"
                                        >
                                            <Printer className="w-6 h-6" />
                                            Print Thermal
                                        </button>
                                        <button
                                            onClick={() => handlePrint(lastSale, 'mall')}
                                            className="flex flex-col items-center gap-2 p-5 bg-blue-600 rounded-4xl text-white font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-100"
                                        >
                                            <FileTextIcon className="w-6 h-6" />
                                            Mall Invoice
                                        </button>
                                    </div>
                                    <button
                                        onClick={downloadInvoice}
                                        className="flex items-center justify-center gap-2 p-4 bg-slate-50 rounded-2xl text-slate-500 font-bold text-[10px] uppercase tracking-widest hover:bg-slate-100 transition-colors"
                                    >
                                        <Download className="w-4 h-4" />
                                        Download PDF Receipt
                                    </button>
                                </div>

                                <div className="h-4"></div>

                                <div className="flex gap-3">
                                    <PermissionGuard permission={PERMISSIONS.VOID_SALES}>
                                        <button
                                            onClick={handleCancelSale}
                                            className="flex-1 py-4 bg-red-50 text-red-500 rounded-xl font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-red-100 transition-colors"
                                        >
                                            <X className="w-5 h-5" /> {isRtl ? 'منسوخ کریں' : 'Cancel'}
                                        </button>
                                    </PermissionGuard>
                                    <button
                                        onClick={() => { setShowReceipt(false); resetForm(); }}
                                        className="flex-[2] py-4 bg-slate-900 text-white rounded-xl font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-black transition-all shadow-xl shadow-slate-200"
                                    >
                                        <Plus className="w-5 h-5" /> {isRtl ? 'نیا سیل' : 'New Sale'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>

                    </div>
                )}
            </AnimatePresence>

            {/* Barcode Scanner Overlay */}
            {showScanner && (
                <BarcodeScanner
                    onScan={handleScan}
                    onClose={() => setShowScanner(false)}
                    isRtl={isRtl}
                    mode={store?.advancedSettings?.scannerMode || 'standard'}
                />
            )}
        </div>
    );
};

export default Sales;