// src/pages/inventory/MedicineList.jsx
import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    Search,
    Download,
    Pill,
    AlertTriangle,
    Edit2,
    Trash2,
    Calendar,
    Package,
    ArrowUpDown,
    CheckCircle2,
    ChevronRight,
    FileBarChart,
    Info,
    MapPin,
    Tag,
    Factory,
    DollarSign,
    Percent,
    Copy,
    ScanBarcode,
    Printer,
    Keyboard,
    Eye,
    X
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/axios';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import toast from 'react-hot-toast';
import ContextualHelp from '../../components/help/ContextualHelp';
import CatalogSearch from '../../components/inventory/CatalogSearch';

const MedicineList = () => {
    const { t, i18n } = useTranslation();
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('all');
    const [specialFilter, setSpecialFilter] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'ascending' });
    const [page, setPage] = useState(1);
    const searchInputRef = React.useRef(null);
    const [hasInitializedParams, setHasInitializedParams] = useState(false);


    // Modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [editingMedicine, setEditingMedicine] = useState(null);
    const [viewingMedicine, setViewingMedicine] = useState(null);
    const [showNewBatchFields, setShowNewBatchFields] = useState(false);
    const [selectedCompanyId, setSelectedCompanyId] = useState('');

    // Catalog search state
    const [selectedCatalogItem, setSelectedCatalogItem] = useState(null);
    const [isManualEntry, setIsManualEntry] = useState(false);

    // Initial Batch / Medicine Form Data
    const [formData, setFormData] = useState({
        name: '',
        genericName: '',
        manufacturer: '',
        category: 'Tablet',
        minStock: 5,
        rackLocation: '',
        barcode: '',
        medicineCode: '',
        globalMedicineId: '',
        // Batch Fields (Used for New Med or Edit + New Batch)
        batchNumber: '',
        expiry: '',
        quantity: '',
        packing: '',
        perBox: 1, // Default 1 Strip per Box
        perStrip: 1, // Default 1 Tablet per Strip
        purchasePrice: '',
        salePrice: '',
        mrp: '',
        gst: 0,
        advanceTax: 0,
        saleTax: 0,
        discount: 0,
        salesman: '',
        supplier: '',
        supplierId: ''
    });

    const { data, isLoading } = useQuery({
        queryKey: ['medicines', searchTerm, filterCategory, specialFilter, sortConfig, page],
        queryFn: async () => {
            const res = await api.get('/medicine', {
                params: {
                    q: searchTerm,
                    category: filterCategory !== 'all' ? filterCategory : undefined,
                    filter: specialFilter,
                    sort: sortConfig.key,
                    order: sortConfig.direction === 'ascending' ? 'asc' : 'desc',
                    page
                }
            });
            return res.data;
        }
    });

    // Sync URL Parameters - Moved after useQuery to avoid ReferenceError
    React.useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const q = params.get('q');
        const highlight = params.get('highlight');
        const filter = params.get('filter');

        if (q && !hasInitializedParams) {
            setSearchTerm(q);
        }

        if (filter && !hasInitializedParams) {
            setSpecialFilter(filter);
        }

        if ((q || filter) && !hasInitializedParams) {
            setHasInitializedParams(true);
        }

        if (highlight && data?.medicines) {
            const med = data.medicines.find(m => m._id === highlight);
            if (med) {
                setViewingMedicine(med);
                setIsDetailsModalOpen(true);
            }
        }
    }, [window.location.search, data?.medicines, hasInitializedParams]);

    const { data: suppliers = [] } = useQuery({
        queryKey: ['suppliers'],
        queryFn: async () => {
            const res = await api.get('/supplier');
            return res.data.suppliers || [];
        }
    });

    const { data: globalCompanies = [] } = useQuery({
        queryKey: ['globalCompanies'],
        queryFn: async () => {
            const res = await api.get('/super-admin/catalog/companies');
            return res.data || [];
        }
    });

    const categories = ['all', 'Tablet', 'Syrup', 'Injection', 'Cream', 'Others'];
    const validCategories = ['Tablet', 'Syrup', 'Injection', 'Cream', 'Others'];
    const isRtl = i18n.language === 'ur';

    // Mutations
    const addMutation = useMutation({
        mutationFn: (newMed) => api.post('/medicine', newMed),
        onSuccess: () => {
            queryClient.invalidateQueries(['medicines']);
            closeModal();
            toast.success(isRtl ? 'دوا کامیابی کے ساتھ شامل کر دی گئی!' : 'Medicine added successfully!');
        },
        onError: (err) => toast.error(err.response?.data?.msg || 'Failed to add medicine')
    });

    const updateMutation = useMutation({
        mutationFn: (updatedMed) => api.put(`/medicine/${updatedMed._id}`, updatedMed),
        onSuccess: () => {
            queryClient.invalidateQueries(['medicines']);
            closeModal();
            toast.success(isRtl ? 'دوا کامیابی کے ساتھ اپ ڈیٹ کر دی گئی!' : 'Medicine updated successfully!');
        },
        onError: (err) => toast.error(err.response?.data?.msg || 'Failed to update medicine')
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/medicine/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries(['medicines']);
            toast.success(isRtl ? 'دوا کامیابی کے ساتھ حذف کر دی گئی!' : 'Medicine deleted successfully!');
        },
        onError: (err) => toast.error(err.response?.data?.msg || 'Failed to delete medicine')
    });

    const importCompanyMutation = useMutation({
        mutationFn: (globalCompanyId) => api.post('/medicine/catalog/import-company', { globalCompanyId }),
        onSuccess: (res) => {
            queryClient.invalidateQueries(['medicines']);
            setIsImportModalOpen(false);
            setSelectedCompanyId('');
            toast.success(res.data.msg || 'Import successful!');
        },
        onError: (err) => toast.error(err.response?.data?.msg || 'Failed to import medicines')
    });

    // Keyboard Shortcuts
    React.useEffect(() => {
        const handleKeyDown = (e) => {
            // Search Shortcut (/) - only if not already typing in an input
            if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
                e.preventDefault();
                searchInputRef.current?.focus();
            }
            // Add Medicine Shortcut (Alt + N)
            if (e.altKey && (e.key === 'n' || e.key === 'N')) {
                e.preventDefault();
                openModal();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Duplicate Medicine Feature
    const duplicateMedicine = (med) => {
        setFormData({
            name: `${med.name} (Copy)`,
            genericName: med.genericName || '',
            manufacturer: med.manufacturer || '',
            category: med.category,
            minStock: med.minStock,
            rackLocation: med.rackLocation || '',
            barcode: '', // Clear barcode as it should be unique
            // Batch fields cleared
            batchNumber: '', expiry: '', quantity: '', packing: '', purchasePrice: '', salePrice: '', mrp: '', tax: 0, discount: 0, salesman: '', supplier: '', supplierId: ''
        });
        setActiveTab('identity');
        setEditingMedicine(null); // Ensure we are in "Add" mode
        setIsModalOpen(true);
    };

    // Print Reorder / Shortage List
    const handlePrintStockReport = async () => {
        try {
            const reportType = specialFilter === 'outOfStock' ? 'Shortage' : 'Low Stock Reorder';
            toast.loading(isRtl ? 'پی ڈی ایف تیار ہو رہا ہے...' : 'Generating PDF...', { id: 'report-toast' });

            // Fetch ALL items matching the current filter (bypass pagination)
            const res = await api.get('/medicine', {
                params: {
                    q: searchTerm,
                    category: filterCategory !== 'all' ? filterCategory : undefined,
                    filter: specialFilter,
                    limit: 1000 // High limit to ensure we get everything for the report
                }
            });

            const medicines = res.data.medicines || [];

            if (medicines.length === 0) {
                toast.error(isRtl ? 'کوئی اشیاء نہیں ملی ہیں۔' : 'No items found to print.', { id: 'report-toast' });
                return;
            }

            const doc = new jsPDF();
            const primaryColor = [15, 23, 42]; // slate-900

            doc.setFontSize(22);
            doc.setTextColor(...primaryColor);
            doc.setFont('helvetica', 'bold');
            doc.text(`${reportType} List`, 14, 25);

            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(100, 116, 139); // slate-500
            doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 32);
            doc.text(`Total Items: ${medicines.length}`, 14, 37);

            const tableColumn = ["Medicine", "Manufacturer", "Current Stock", "Min Level", "Last Supplier"];
            const tableRows = [];

            medicines.forEach(med => {
                const lastBatch = med.batches && med.batches.length > 0 ? med.batches[med.batches.length - 1] : null;
                const supplierName = lastBatch?.supplierName || med.manufacturer || 'General';

                tableRows.push([
                    med.name,
                    med.manufacturer || '-',
                    {
                        content: `${med.totalStock} units`,
                        styles: {
                            fontStyle: 'bold',
                            textColor: med.totalStock === 0 ? [220, 38, 38] : [185, 28, 28]
                        }
                    },
                    med.minStock,
                    supplierName
                ]);
            });

            autoTable(doc, {
                head: [tableColumn],
                body: tableRows,
                startY: 45,
                theme: 'grid',
                headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold' },
                alternateRowStyles: { fillColor: [248, 250, 252] },
                margin: { top: 45 },
                styles: { fontSize: 9, cellPadding: 4 }
            });

            const fileName = `${reportType.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
            doc.save(fileName);
            toast.success(isRtl ? 'پی ڈی ایف کامیابی کے ساتھ ڈاؤن لوڈ ہو گیا!' : 'PDF downloaded successfully!', { id: 'report-toast' });
        } catch (error) {
            console.error('PDF Generation Error:', error);
            toast.error('Failed to generate PDF.', { id: 'report-toast' });
        }
    };

    // Helper: Calculate Margin
    const calculateMargin = (cost, sale) => {
        if (!cost || !sale) return 0;
        const profit = parseFloat(sale) - parseFloat(cost);
        return ((profit / parseFloat(sale)) * 100).toFixed(1);
    };

    // Handler: Auto-calculate suggested sale price based on purchase price
    const handlePurchasePriceChange = async (value) => {
        setFormData({ ...formData, purchasePrice: value });

        // Only auto-calculate if purchase price is valid and sale price is empty or user hasn't manually set it
        if (value && parseFloat(value) > 0 && !formData.salePrice) {
            try {
                const res = await api.get('/medicine/suggested-price', {
                    params: {
                        purchasePrice: value,
                        category: formData.category
                    }
                });

                if (res.data.suggestedPrice) {
                    setFormData(prev => ({ ...prev, purchasePrice: value, salePrice: res.data.suggestedPrice }));
                }
            } catch (err) {
                // Silently fail - user can manually enter sale price
                console.error('Failed to fetch suggested price:', err);
            }
        }
    };

    const handleSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const handleDelete = (id) => {
        if (window.confirm(t('areYouSureDelete'))) deleteMutation.mutate(id);
    };

    const handleExport = () => {
        if (!data?.medicines) return;
        const headers = ['Name', 'Total Stock', 'Category', 'Current Price', 'Generic', 'Manufacturer'];
        const rows = data.medicines.map(m => [
            m.name,
            m.totalStock,
            m.category,
            m.currentSalePrice || '-',
            m.genericName || '-',
            m.manufacturer || '-'
        ]);

        const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.setAttribute("href", URL.createObjectURL(blob));
        link.setAttribute("download", `inventory_export_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const openModal = (med = null) => {
        if (med) {
            setEditingMedicine(med);
            setShowNewBatchFields(false);
            setSelectedCatalogItem(null);
            setIsManualEntry(true); // Editing always uses manual mode
            setFormData({
                name: med.name,
                genericName: med.genericName || '',
                manufacturer: med.manufacturer || '',
                category: med.category,
                minStock: med.minStock,
                rackLocation: med.rackLocation || '',
                barcode: med.barcode || '',
                medicineCode: med.medicineCode || '',
                globalMedicineId: med.globalMedicineId || '',
                gst: med.gst || 0,
                advanceTax: med.advanceTax || 0,
                saleTax: med.saleTax || 0,
                // Reset Batch fields for edit mode toggle
                batchNumber: '', expiry: '', quantity: '', packing: '', purchasePrice: med.batches?.[med.batches.length - 1]?.purchasePrice || '', salePrice: med.currentSalePrice || '', mrp: '', discount: 0, salesman: '', supplier: '', supplierId: ''
            });
        } else {
            setEditingMedicine(null);
            setShowNewBatchFields(true); // Always show for new med
            setSelectedCatalogItem(null);
            setIsManualEntry(false); // Start with catalog search
            setFormData({
                name: '', genericName: '', manufacturer: '', category: 'Tablet', minStock: 5, rackLocation: '', barcode: '',
                medicineCode: '', globalMedicineId: '',
                batchNumber: '', expiry: '', quantity: '', packing: '', purchasePrice: '', salePrice: '', mrp: '',
                gst: 0, advanceTax: 0, saleTax: 0, discount: 0, salesman: '', supplier: '', supplierId: '', perBox: 1, perStrip: 1
            });
        }
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingMedicine(null);
        setSelectedCatalogItem(null);
        setIsManualEntry(false);
    };

    // Handle catalog item selection
    const handleCatalogSelect = (item) => {
        if (item) {
            setSelectedCatalogItem(item);
            setFormData({
                ...formData,
                name: item.name,
                genericName: item.genericName || '',
                manufacturer: item.manufacturer || '',
                medicineCode: item.medicineCode || '',
                category: item.category || 'Tablet',
                gst: item.gst || 0,
                advanceTax: item.advanceTax || 0,
                saleTax: item.saleTax || 0,
                globalMedicineId: item.source === 'global' ? item.globalMedicineId : item.globalMedicineId || ''
            });
        } else {
            setSelectedCatalogItem(null);
        }
    };

    // Handle manual entry mode
    const handleManualEntry = () => {
        setIsManualEntry(true);
        setSelectedCatalogItem(null);
    };

    const openDetailsModal = (med) => {
        setViewingMedicine(med);
        setIsDetailsModalOpen(true);
    };

    const closeDetailsModal = () => {
        setIsDetailsModalOpen(false);
        setViewingMedicine(null);
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // Validation for batch-specific fields
        if (!editingMedicine || showNewBatchFields) {
            // Validate Expiry Date is in the future
            if (formData.expiry) {
                const expiryDate = new Date(formData.expiry);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                if (expiryDate < today) {
                    toast.error('Expiry date must be in the future');
                    return;
                }
            }

            // Validate Quantity is positive integer
            if (formData.quantity && (parseInt(formData.quantity) <= 0 || !Number.isInteger(parseFloat(formData.quantity)))) {
                toast.error('Quantity must be a positive integer');
                return;
            }

            // Validate Purchase Price and Sale Price are positive
            if (formData.purchasePrice && parseFloat(formData.purchasePrice) < 0) {
                toast.error('Purchase price must be non-negative');
                return;
            }

            if (formData.salePrice && parseFloat(formData.salePrice) < 0) {
                toast.error('Sale price must be non-negative');
                return;
            }

            // Validate Sale Price >= Purchase Price
            if (formData.purchasePrice && formData.salePrice) {
                if (parseFloat(formData.salePrice) < parseFloat(formData.purchasePrice)) {
                    toast.error('Sale price must be greater than or equal to purchase price');
                    return;
                }
            }
        }

        if (editingMedicine) {
            const updatePayload = {
                _id: editingMedicine._id,
                name: formData.name,
                genericName: formData.genericName,
                manufacturer: formData.manufacturer,
                category: formData.category,
                minStock: formData.minStock,
                rackLocation: formData.rackLocation,
                barcode: formData.barcode,
                medicineCode: formData.medicineCode,
                gst: formData.gst,
                advanceTax: formData.advanceTax,
                saleTax: formData.saleTax,
            };

            if (showNewBatchFields && formData.quantity > 0) {
                updatePayload.newBatch = {
                    batchNumber: formData.batchNumber,
                    expiry: formData.expiry,
                    quantity: formData.quantity,
                    packing: formData.packing,
                    perBox: formData.perBox,
                    perStrip: formData.perStrip,
                    purchasePrice: formData.purchasePrice,
                    salePrice: formData.salePrice,
                    mrp: formData.mrp,
                    supplier: formData.supplier,
                    supplierId: formData.supplierId,
                    salesman: formData.salesman,
                    discount: formData.discount,
                    gst: formData.gst,
                    advanceTax: formData.advanceTax,
                    saleTax: formData.saleTax
                };
            }
            updateMutation.mutate(updatePayload);
        } else {
            addMutation.mutate(formData);
        }
    };

    const specialFilterCards = [
        { key: 'outOfStock', label: t('outOfStock'), count: data?.extra?.outOfStockCount || 0, color: 'text-red-500', bg: 'bg-red-50', icon: AlertTriangle },
        { key: 'expiringSoon', label: t('expiringSoon'), count: data?.extra?.expiringSoonCount || 0, color: 'text-amber-500', bg: 'bg-amber-50', icon: Calendar },
        { key: 'lowStock', label: t('lowStock'), count: data?.extra?.lowStockCount || 0, color: 'text-blue-500', bg: 'bg-blue-50', icon: Package }
    ];

    // Tab Button Component
    const TabButton = ({ id, label, icon: Icon }) => (
        <button
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all
                ${activeTab === id ? 'bg-slate-900 text-white shadow-lg' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
        >
            <Icon className="w-4 h-4" />
            {label}
        </button>
    );

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-8 ${isRtl ? 'font-urdu' : ''}`}
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Pill className="text-shifa-blue w-10 h-10" />
                        {t('medicines')}
                        <ContextualHelp articleId="Smart Inventory Management" />
                    </h1>
                    <p className="text-slate-500 font-medium mt-1 ml-1 flex items-center gap-2">
                        {t('manageInventory')}
                        <span className="w-1.5 h-1.5 rounded-full bg-shifa-green" />
                        <span className="text-shifa-green font-bold">{data?.pagination?.total || 0} {t('totalItems')}</span>
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {(specialFilter === 'lowStock' || specialFilter === 'outOfStock') && (
                        <motion.button
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={handlePrintStockReport}
                            className="bg-amber-100 text-amber-700 font-bold px-4 py-3.5 rounded-2xl flex items-center gap-2 hover:bg-amber-200 transition-colors"
                        >
                            <Printer className="w-5 h-5" />
                            {isRtl ? 'آرڈر لسٹ پرنٹ کریں' : specialFilter === 'outOfStock' ? 'Print Shortage List' : 'Print Reorder List'}
                        </motion.button>
                    )}

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => navigate('/dashboard/reports')}
                        className="bg-white text-shifa-blue font-bold px-5 py-3.5 rounded-2xl border border-shifa-blue/20 shadow-sm flex items-center gap-2 hover:bg-shifa-blue/5 transition-colors"
                    >
                        <FileBarChart className="w-5 h-5" />
                        Reports
                    </motion.button>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleExport}
                        className="bg-white text-slate-600 font-bold px-5 py-3.5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-2 hover:bg-slate-50 transition-colors"
                    >
                        <Download className="w-5 h-5" />
                        {t('export')}
                    </motion.button>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setIsImportModalOpen(true)}
                        className="bg-purple-600 text-white font-bold px-5 py-3.5 rounded-2xl shadow-lg shadow-purple-200 flex items-center gap-2 hover:bg-purple-700 transition-colors"
                    >
                        <Download className="w-5 h-5" />
                        Import by Company
                    </motion.button>

                    <motion.button
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => openModal()}
                        className="bg-slate-900 text-white font-bold px-6 py-3.5 rounded-2xl shadow-xl shadow-slate-900/10 flex items-center gap-2"
                    >
                        <Plus className="w-5 h-5" />
                        {t('addMedicine')}
                    </motion.button>
                </div>
            </div>

            {/* Filter Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {specialFilterCards.map((stat, i) => (
                    <motion.div
                        key={i}
                        whileHover={{ y: -5 }}
                        onClick={() => setSpecialFilter(specialFilter === stat.key ? null : stat.key)}
                        className={`bg-white p-6 rounded-4xl border shadow-sm flex items-center justify-between group cursor-pointer transition-all ${specialFilter === stat.key ? 'border-shifa-blue' : 'border-slate-100'}`}
                    >
                        <div className="flex items-center gap-4">
                            <div className={`w-14 h-14 ${stat.bg} rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110`}>
                                <stat.icon className={`w-7 h-7 ${stat.color}`} />
                            </div>
                            <div>
                                <p className="text-slate-500 text-sm font-bold uppercase tracking-wider">{stat.label}</p>
                                <p className="text-2xl font-black text-slate-900">{stat.count}</p>
                            </div>
                        </div>
                        <ChevronRight className={`w-5 h-5 text-slate-300 group-hover:text-slate-900 transition-colors ${isRtl ? 'rotate-180' : ''} ${specialFilter === stat.key ? 'text-shifa-blue' : ''}`} />
                    </motion.div>
                ))}
            </div>

            {/* Controls Bar */}
            <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4">
                <div className="relative flex-1 group flex items-center gap-2">
                    <div className="relative flex-1 group">
                        <Search className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-shifa-blue transition-colors`} />
                        <input
                            ref={searchInputRef}
                            type="text"
                            placeholder={`${t('searchMedicines')} (Name, Code, Generic...)`}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className={`w-full ${isRtl ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-3.5 bg-slate-50 border border-transparent rounded-2xl text-slate-800 focus:outline-none focus:bg-white focus:border-shifa-blue/20 transition-all font-medium`}
                        />
                    </div>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => navigate('/dashboard/inventory/catalog')}
                        className="bg-amber-50 text-amber-600 font-bold px-5 py-3.5 rounded-2xl border border-amber-100 flex items-center gap-2 whitespace-nowrap"
                    >
                        <Pill className="w-5 h-5" />
                        Master Import
                    </motion.button>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setFilterCategory(cat)}
                            className={`px-5 py-3 rounded-2xl font-bold text-sm whitespace-nowrap transition-all
                                ${filterCategory === cat
                                    ? 'bg-shifa-blue text-white shadow-lg shadow-shifa-blue/20'
                                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
                        >
                            {cat === 'all' ? t('viewAll') : cat}
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Table Section */}
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden text-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse" dir={isRtl ? 'rtl' : 'ltr'}>
                        <thead>
                            <tr className="bg-slate-50/50 border-b border-slate-100">
                                <th className="px-8 py-5 text-slate-400 font-bold text-xs uppercase tracking-widest" onClick={() => handleSort('name')}>
                                    <div className="flex items-center gap-2 cursor-pointer hover:text-slate-900">{t('medicineInfo')} <ArrowUpDown className="w-3 h-3" /></div>
                                </th>
                                <th className="px-6 py-5 text-slate-400 font-bold text-xs uppercase tracking-widest">{t('category')}</th>
                                <th className="px-6 py-5 text-slate-400 font-bold text-xs uppercase tracking-widest">Generic / Manufacturer</th>
                                <th className="px-6 py-5 text-slate-400 font-bold text-xs uppercase tracking-widest">Stock & Location</th>
                                <th className="px-6 py-5 text-slate-400 font-bold text-xs uppercase tracking-widest">Price & Tax</th>
                                <th className="px-8 py-5 text-right text-slate-400 font-bold text-xs uppercase tracking-widest">{t('actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} className="animate-pulse"><td colSpan="6" className="px-8 py-10"><div className="h-4 bg-slate-100 rounded w-full" /></td></tr>
                                ))
                            ) : data?.medicines.map((med) => (
                                <tr key={med._id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="px-8 py-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center group-hover:bg-shifa-blue/10 transition-colors">
                                                <Pill className="text-slate-400 w-6 h-6 group-hover:text-shifa-blue" />
                                            </div>
                                            <div>
                                                <p className="font-black text-slate-900 group-hover:text-shifa-blue">{med.name}</p>
                                                <span className="bg-slate-100 text-xs px-2 py-0.5 rounded text-slate-500 font-bold">{med.batches?.length || 0} Batches</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-6"><span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-lg text-xs font-black uppercase">{med.category}</span></td>
                                    <td className="px-6 py-6">
                                        <div>
                                            {med.genericName && <p className="text-slate-600 font-bold text-xs mb-0.5">{med.genericName}</p>}
                                            <div className="flex items-center gap-2 mt-1">
                                                <p className="text-slate-400 text-xs font-black uppercase tracking-tighter">{med.manufacturer || 'General'}</p>
                                                {med.medicineCode && <span className="bg-slate-100 text-[10px] px-1.5 py-0.5 rounded text-shifa-blue font-black">{med.medicineCode}</span>}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-6">
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <span className={`font-black ${med.totalStock < med.minStock ? 'text-red-500' : 'text-slate-900'}`}>{med.totalStock}</span>
                                                <span className="text-xs text-slate-400">Items</span>
                                            </div>
                                            {med.rackLocation && (
                                                <div className="flex items-center gap-1 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                                    <MapPin className="w-3 h-3" /> {med.rackLocation}
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-6">
                                        <div className="flex flex-col">
                                            <p className="font-black text-slate-900">PKR {med.currentSalePrice ? med.currentSalePrice.toLocaleString() : (med.salePrice ? med.salePrice.toLocaleString() : '-')}</p>
                                            <div className="flex gap-1 mt-1">
                                                {med.gst > 0 && <span className="text-[9px] bg-emerald-50 text-emerald-600 px-1 rounded font-black">GST {med.gst}%</span>}
                                                {med.advanceTax > 0 && <span className="text-[9px] bg-amber-50 text-amber-600 px-1 rounded font-black">ADV {med.advanceTax}%</span>}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6 text-right">
                                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => openDetailsModal(med)} className="p-2.5 rounded-xl hover:bg-slate-200/50 text-slate-600" title="View Details"><Eye className="w-4 h-4" /></button>
                                            <button onClick={() => openModal(med)} className="p-2.5 rounded-xl hover:bg-shifa-blue/10 text-shifa-blue" title="Pro Edit & Add Batch"><Edit2 className="w-4 h-4" /></button>
                                            <button onClick={() => duplicateMedicine(med)} className="p-2.5 rounded-xl hover:bg-slate-200/50 text-slate-600" title="Duplicate"><Copy className="w-4 h-4" /></button>
                                            <button onClick={() => handleDelete(med._id)} className="p-2.5 rounded-xl hover:bg-red-50 text-red-500" title="Delete"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {/* Pagination (kept simple) */}
                <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex justify-between">
                    <button disabled={!data?.pagination?.hasPrevPage} onClick={() => setPage(p => p - 1)} className="px-4 py-2 border rounded-xl disabled:opacity-50">Prev</button>
                    <span className="px-4 py-2 font-bold">{data?.pagination?.page}</span>
                    <button disabled={!data?.pagination?.hasNextPage} onClick={() => setPage(p => p + 1)} className="px-4 py-2 border rounded-xl disabled:opacity-50">Next</button>
                </div>
            </div>

            {/* Enhanced Add/Edit Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white w-full max-w-3xl rounded-[2.5rem] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
                            dir={isRtl ? 'rtl' : 'ltr'}
                        >
                            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h2 className="text-2xl font-black text-slate-900">{editingMedicine ? t('editMedicine') : t('addMedicine')}</h2>
                                    <p className="text-slate-500 text-sm font-medium">Professional Inventory Management</p>
                                </div>
                                <button onClick={closeModal} className="p-2 hover:bg-slate-100 rounded-xl transition-colors"><Plus className="w-6 h-6 rotate-45 text-slate-400" /></button>
                            </div>

                            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-10 space-y-12">
                                {/* Catalog Search Section - Only for new medicines */}
                                {!editingMedicine && !isManualEntry && (
                                    <div className="space-y-6">
                                        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                                            <div className="p-2 bg-shifa-blue/10 rounded-xl text-shifa-blue"><Search className="w-5 h-5" /></div>
                                            <h3 className="text-lg font-black text-slate-900 tracking-tight">Search Global Catalog</h3>
                                        </div>
                                        <CatalogSearch
                                            onSelect={handleCatalogSelect}
                                            onManualEntry={handleManualEntry}
                                            selectedItem={selectedCatalogItem}
                                        />
                                    </div>
                                )}

                                {/* Section 1: Core Identity */}
                                {(editingMedicine || isManualEntry || selectedCatalogItem) && (
                                    <div className="space-y-6">
                                        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                                            <div className="p-2 bg-shifa-blue/10 rounded-xl text-shifa-blue"><Tag className="w-5 h-5" /></div>
                                            <h3 className="text-lg font-black text-slate-900 tracking-tight">Product Identity</h3>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">{t('medicineName')} *</label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={formData.name}
                                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                    className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 focus:ring-4 focus:ring-shifa-blue/5 transition-all font-bold"
                                                    disabled={selectedCatalogItem && !isManualEntry}
                                                    style={selectedCatalogItem && !isManualEntry ? { backgroundColor: '#f1f5f9', cursor: 'not-allowed' } : {}}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Barcode / SKU</label>
                                                <div className="relative">
                                                    <ScanBarcode className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                                    <input type="text" value={formData.barcode} onChange={(e) => setFormData({ ...formData, barcode: e.target.value })} placeholder="Scan or type..." className="w-full pl-12 pr-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 transition-all font-bold" />
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Generic Name</label>
                                                <input
                                                    type="text"
                                                    value={formData.genericName}
                                                    onChange={(e) => setFormData({ ...formData, genericName: e.target.value })}
                                                    placeholder="e.g. Paracetamol"
                                                    className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 transition-all font-bold"
                                                    disabled={selectedCatalogItem && !isManualEntry}
                                                    style={selectedCatalogItem && !isManualEntry ? { backgroundColor: '#f1f5f9', cursor: 'not-allowed' } : {}}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Manufacturer</label>
                                                <input
                                                    type="text"
                                                    value={formData.manufacturer}
                                                    onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                                                    placeholder="e.g. GSK"
                                                    className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 transition-all font-bold"
                                                    disabled={selectedCatalogItem && !isManualEntry}
                                                    style={selectedCatalogItem && !isManualEntry ? { backgroundColor: '#f1f5f9', cursor: 'not-allowed' } : {}}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Company / Medicine Code</label>
                                                <input
                                                    type="text"
                                                    value={formData.medicineCode}
                                                    onChange={(e) => setFormData({ ...formData, medicineCode: e.target.value })}
                                                    placeholder="Code"
                                                    className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 transition-all font-bold"
                                                    disabled={selectedCatalogItem && !isManualEntry}
                                                    style={selectedCatalogItem && !isManualEntry ? { backgroundColor: '#f1f5f9', cursor: 'not-allowed' } : {}}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">{t('category')}</label>
                                                <select
                                                    value={formData.category}
                                                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                                    className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 focus:ring-4 focus:ring-shifa-blue/5 transition-all font-bold appearance-none"
                                                    disabled={selectedCatalogItem && !isManualEntry}
                                                    style={selectedCatalogItem && !isManualEntry ? { backgroundColor: '#f1f5f9', cursor: 'not-allowed' } : {}}
                                                >
                                                    {validCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Section 2: Storage & Logic */}
                                <div className="space-y-6">
                                    <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                                        <div className="p-2 bg-amber-500/10 rounded-xl text-amber-600"><Package className="w-5 h-5" /></div>
                                        <h3 className="text-lg font-black text-slate-900 tracking-tight">Stock & Storage</h3>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Rack Location</label>
                                            <div className="relative">
                                                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                                <input type="text" value={formData.rackLocation} onChange={(e) => setFormData({ ...formData, rackLocation: e.target.value })} placeholder="e.g. Shelf A-3" className="w-full pl-12 pr-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 transition-all font-bold" />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Min Stock Alert Threshold</label>
                                            <input type="number" value={formData.minStock} onChange={(e) => setFormData({ ...formData, minStock: e.target.value })} className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 transition-all font-bold" />
                                        </div>
                                    </div>
                                </div>

                                {/* Section 3: Batch Management (Pro) */}
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-600"><Plus className="w-5 h-5" /></div>
                                            <h3 className="text-lg font-black text-slate-900 tracking-tight">{editingMedicine ? 'Batch Management' : 'Opening Batch Info'}</h3>
                                        </div>
                                        {editingMedicine && (
                                            <button
                                                type="button"
                                                onClick={() => setShowNewBatchFields(!showNewBatchFields)}
                                                className={`px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${showNewBatchFields ? 'bg-shifa-blue text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
                                            >
                                                {showNewBatchFields ? 'Adding New Stock' : 'Add New Stock'}
                                            </button>
                                        )}
                                    </div>

                                    {showNewBatchFields ? (
                                        <div className="space-y-6 animate-in slide-in-from-top-4 duration-300">
                                            <div className="p-5 bg-emerald-50/50 rounded-3xl border border-emerald-100 flex items-start gap-3">
                                                <Info className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                                                <p className="text-sm text-emerald-800 font-bold leading-relaxed">
                                                    {editingMedicine ? 'Adding a new batch will increase total stock and update the current sale price.' : 'This information will create your first stock batch for this item.'}
                                                </p>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div className="space-y-2">
                                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Batch Number</label>
                                                    <input type="text" value={formData.batchNumber} onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })} placeholder="Auto-gen if empty" className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-blue/20 transition-all font-bold" />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Expiry Date *</label>
                                                    <input type="date" required={showNewBatchFields} value={formData.expiry} onChange={(e) => setFormData({ ...formData, expiry: e.target.value })} className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white transition-all font-bold" />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Quantity *</label>
                                                    <input type="number" required={showNewBatchFields} value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: e.target.value })} className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white transition-all font-bold" />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Packing Structure</label>
                                                    <div className="flex gap-2">
                                                        <input type="number" min="1" placeholder="Strips/Box" value={formData.perBox} onChange={(e) => setFormData({ ...formData, perBox: e.target.value })} className="w-1/2 px-4 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white transition-all font-bold" />
                                                        <span className="self-center font-bold text-slate-300">x</span>
                                                        <input type="number" min="1" placeholder="Tabs/Strip" value={formData.perStrip} onChange={(e) => setFormData({ ...formData, perStrip: e.target.value })} className="w-1/2 px-4 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white transition-all font-bold" />
                                                    </div>
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Packing Display</label>
                                                    <input type="text" value={formData.packing} onChange={(e) => setFormData({ ...formData, packing: e.target.value })} placeholder="e.g. 10x10" className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white transition-all font-bold" />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Purchase Price *</label>
                                                    <input type="number" required={showNewBatchFields} value={formData.purchasePrice} onChange={(e) => handlePurchasePriceChange(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-green/20 transition-all font-bold text-shifa-green" />
                                                </div>
                                                <div className="space-y-2">
                                                    <div className="flex justify-between items-center mb-0.5">
                                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Sale Price *</label>
                                                        {formData.purchasePrice > 0 && formData.salePrice > 0 && (
                                                            <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                                                                {calculateMargin(formData.purchasePrice, formData.salePrice)}% Margin
                                                            </span>
                                                        )}
                                                    </div>
                                                    <input type="number" required={showNewBatchFields} value={formData.salePrice} onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })} className="w-full px-5 py-4 bg-slate-900 text-white border-transparent rounded-2xl focus:bg-slate-800 transition-all font-black text-lg" />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">MRP (Retail)</label>
                                                    <input type="number" value={formData.mrp} onChange={(e) => setFormData({ ...formData, mrp: e.target.value })} className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white transition-all font-bold" />
                                                </div>
                                                <div className="md:col-span-2 space-y-2">
                                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Supplier / Distributor</label>
                                                    <select value={formData.supplierId} onChange={(e) => {
                                                        const s = suppliers.find(su => su._id === e.target.value);
                                                        setFormData({ ...formData, supplierId: e.target.value, supplier: s ? s.company : '' });
                                                    }} className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white transition-all font-bold appearance-none">
                                                        <option value="">Select Supplier</option>
                                                        {suppliers.map(s => <option key={s._id} value={s._id}>{s.company} ({s.name})</option>)}
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="py-20 flex flex-col items-center justify-center bg-slate-50/50 rounded-[2.5rem] border border-dashed border-slate-200 text-center px-10">
                                            <Package className="w-12 h-12 text-slate-200 mb-4" />
                                            <p className="text-slate-400 font-bold">No new stock is being added.</p>
                                            <p className="text-xs text-slate-300 font-medium mt-1">Updates will only apply to core metadata and tax master.</p>
                                        </div>
                                    )}
                                </div>

                                {/* Section 4: Advanced Financials & Taxes */}
                                <div className="space-y-6">
                                    <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                                        <div className="p-2 bg-shifa-green/10 rounded-xl text-shifa-green"><DollarSign className="w-5 h-5" /></div>
                                        <h3 className="text-lg font-black text-slate-900 tracking-tight">Financials & Taxation</h3>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        {!editingMedicine && !showNewBatchFields && ( // Only show if not editing and not adding new batch
                                            <div className="space-y-2">
                                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Purchase Price *</label>
                                                <input type="number" required value={formData.purchasePrice} onChange={(e) => handlePurchasePriceChange(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-shifa-green/20 transition-all font-bold text-shifa-green" />
                                            </div>
                                        )}
                                        {!editingMedicine && !showNewBatchFields && ( // Only show if not editing and not adding new batch
                                            <div className="space-y-2">
                                                <div className="flex justify-between items-center mb-0.5">
                                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Sale Price *</label>
                                                    {formData.purchasePrice > 0 && formData.salePrice > 0 && (
                                                        <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                                                            {calculateMargin(formData.purchasePrice, formData.salePrice)}% Margin
                                                        </span>
                                                    )}
                                                </div>
                                                <input type="number" required value={formData.salePrice} onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })} className="w-full px-5 py-4 bg-slate-900 text-white border-transparent rounded-2xl focus:bg-slate-800 transition-all font-black text-lg" />
                                            </div>
                                        )}
                                        {!editingMedicine && !showNewBatchFields && ( // Only show if not editing and not adding new batch
                                            <div className="space-y-2">
                                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">MRP (Retail)</label>
                                                <input type="number" value={formData.mrp} onChange={(e) => setFormData({ ...formData, mrp: e.target.value })} className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white transition-all font-bold" />
                                            </div>
                                        )}
                                    </div>

                                    {/* Advanced Taxes Section */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-slate-500 uppercase tracking-[0.1em]">GST (%)</label>
                                            <input type="number" value={formData.gst} onChange={(e) => setFormData({ ...formData, gst: e.target.value })} placeholder="0" className="w-full px-5 py-3.5 bg-white border border-slate-200 rounded-xl focus:border-shifa-blue transition-all font-bold" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-slate-500 uppercase tracking-[0.1em]">Advance Tax (%)</label>
                                            <input type="number" value={formData.advanceTax} onChange={(e) => setFormData({ ...formData, advanceTax: e.target.value })} placeholder="0" className="w-full px-5 py-3.5 bg-white border border-slate-200 rounded-xl focus:border-shifa-blue transition-all font-bold" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-slate-500 uppercase tracking-[0.1em]">Sale Tax (%)</label>
                                            <input type="number" value={formData.saleTax} onChange={(e) => setFormData({ ...formData, saleTax: e.target.value })} placeholder="0" className="w-full px-5 py-3.5 bg-white border border-slate-200 rounded-xl focus:border-shifa-blue transition-all font-bold" />
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-6 border-t border-slate-100 flex gap-4">
                                    <button type="button" onClick={closeModal} className="flex-1 py-4 border border-slate-200 text-slate-600 rounded-2xl font-black uppercase text-sm hover:bg-slate-50">{t('cancel')}</button>
                                    <button type="submit" disabled={addMutation.isPending || updateMutation.isPending} className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-sm hover:opacity-90 transition-all flex justify-center items-center gap-2">
                                        {(addMutation.isPending || updateMutation.isPending) ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                                        {editingMedicine ? t('update') : t('save')}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Import by Company Modal */}
            <AnimatePresence>
                {isImportModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden" dir={isRtl ? 'rtl' : 'ltr'}>
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                                <div>
                                    <h2 className="text-2xl font-black text-slate-800">Import Medicines</h2>
                                    <p className="text-sm font-bold text-slate-500 mt-1">Select a company to import all its medicines</p>
                                </div>
                                <button onClick={() => setIsImportModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors"><X className="w-6 h-6 text-slate-400" /></button>
                            </div>

                            <div className="p-8 space-y-6">
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Pharmaceutical Company</label>
                                        <select
                                            value={selectedCompanyId}
                                            onChange={(e) => setSelectedCompanyId(e.target.value)}
                                            className="w-full px-5 py-4 bg-slate-50 border border-transparent rounded-2xl focus:bg-white focus:border-purple-500/20 transition-all font-bold text-slate-700 appearance-none cursor-pointer"
                                        >
                                            <option value="">Select a company...</option>
                                            {globalCompanies.map(company => (
                                                <option key={company._id} value={company._id}>
                                                    {company.name} ({company.code})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {selectedCompanyId && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="bg-purple-50 p-5 rounded-2xl border border-purple-100/50 flex items-center justify-between"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-purple-600 shadow-sm">
                                                    <Pill className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-black text-purple-400 uppercase tracking-widest">Available in Catalog</p>
                                                    <p className="text-lg font-black text-purple-700">
                                                        {globalCompanies.find(c => c._id === selectedCompanyId)?.medicineCount || 0} Medicines
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="bg-purple-600 text-white text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-tighter">
                                                Ready
                                            </div>
                                        </motion.div>
                                    )}
                                </div>

                                <div className="flex gap-4 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsImportModalOpen(false)}
                                        className="flex-1 py-4 border border-slate-100 text-slate-400 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-slate-50 transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={() => selectedCompanyId && importCompanyMutation.mutate(selectedCompanyId)}
                                        disabled={!selectedCompanyId || importCompanyMutation.isPending}
                                        className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {importCompanyMutation.isPending ? (
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                <Download className="w-4 h-4" />
                                                Start Import
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Medicine Details Modal - Professional Report Style */}
            <AnimatePresence>
                {isDetailsModalOpen && viewingMedicine && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white w-full max-w-5xl rounded-[3rem] shadow-2xl overflow-hidden max-h-[95vh] flex flex-col" dir={isRtl ? 'rtl' : 'ltr'}>
                            <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
                                <div className="flex items-center gap-6">
                                    <div className="w-16 h-16 bg-shifa-blue/10 rounded-[1.5rem] flex items-center justify-center text-shifa-blue">
                                        <Pill className="w-8 h-8" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-3">
                                            <h2 className="text-3xl font-black text-slate-900">{viewingMedicine.name}</h2>
                                            <span className="bg-slate-900 text-white text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-widest">{viewingMedicine.category}</span>
                                        </div>
                                        <p className="text-slate-500 font-bold mt-1">Full Inventory Master Record</p>
                                    </div>
                                </div>
                                <button onClick={closeDetailsModal} className="p-3 hover:bg-slate-200 rounded-2xl transition-all"><X className="w-6 h-6 text-slate-400" /></button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-10 space-y-10 custom-scrollbar">
                                {/* Grid Layout for Info */}
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                    <InfoCard title="Manufacturer" value={viewingMedicine.manufacturer} subValue={viewingMedicine.medicineCode && `Code: ${viewingMedicine.medicineCode}`} icon={Factory} color="blue" />
                                    <InfoCard title="Generic Name" value={viewingMedicine.genericName} icon={Tag} color="slate" />
                                    <InfoCard title="Total Stock" value={`${viewingMedicine.totalStock} units`} subValue={`Min Alert: ${viewingMedicine.minStock}`} icon={Package} color="emerald" />
                                    <InfoCard title="Current Price" value={`PKR ${viewingMedicine.currentSalePrice?.toLocaleString()}`} subValue={`GST: ${viewingMedicine.gst}%`} icon={DollarSign} color="shifa" />
                                </div>

                                {/* Detailed Sections */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                    {/* Section: Storage & Identity */}
                                    <div className="space-y-6">
                                        <SectionHeader icon={Info} title="Extended Identity" />
                                        <div className="bg-slate-50/50 p-6 rounded-[2.5rem] border border-slate-100 grid grid-cols-2 gap-y-6">
                                            <DetailItem label="Barcode" value={viewingMedicine.barcode} mono />
                                            <DetailItem label="Rack Location" value={viewingMedicine.rackLocation} />
                                            <DetailItem label="Internal Code" value={viewingMedicine.medicineCode || '-'} />
                                            <DetailItem label="Batches Count" value={viewingMedicine.batches?.length || 0} />
                                        </div>
                                    </div>

                                    {/* Section: Default Taxes */}
                                    <div className="space-y-6">
                                        <SectionHeader icon={DollarSign} title="Store Master Taxes" />
                                        <div className="bg-emerald-50/30 p-6 rounded-[2.5rem] border border-emerald-100 flex justify-between">
                                            <TaxDetail label="GST" value={viewingMedicine.gst} />
                                            <TaxDetail label="ADV TAX" value={viewingMedicine.advanceTax} />
                                            <TaxDetail label="SALE TAX" value={viewingMedicine.saleTax} />
                                        </div>
                                    </div>
                                </div>

                                {/* Detailed Batch History Table */}
                                <div className="space-y-6">
                                    <SectionHeader icon={Factory} title="Full Batch Audit Trail" />
                                    <div className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm">
                                        <table className="w-full text-left text-sm">
                                            <thead>
                                                <tr className="bg-slate-50 border-b border-slate-100">
                                                    <th className="px-6 py-4 font-black text-slate-400 uppercase text-[10px] tracking-widest">Batch Info</th>
                                                    <th className="px-6 py-4 font-black text-slate-400 uppercase text-[10px] tracking-widest">Stock Profile</th>
                                                    <th className="px-6 py-4 font-black text-slate-400 uppercase text-[10px] tracking-widest">Financials</th>
                                                    <th className="px-6 py-4 font-black text-slate-400 uppercase text-[10px] tracking-widest">Specific Taxes</th>
                                                    <th className="px-6 py-4 font-black text-slate-400 uppercase text-[10px] tracking-widest">Acquisition</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-50">
                                                {viewingMedicine.batches?.map((batch, idx) => (
                                                    <tr key={idx} className="hover:bg-slate-50/30">
                                                        <td className="px-6 py-5">
                                                            <p className="font-black text-slate-900">{batch.batchNumber}</p>
                                                            <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">Exp: {new Date(batch.expiry).toLocaleDateString()}</p>
                                                        </td>
                                                        <td className="px-6 py-5">
                                                            <p className="font-black text-slate-700">{batch.quantity} <span className="text-xs text-slate-400 font-medium">units</span></p>
                                                            <p className="text-[10px] text-slate-400 font-bold uppercase">{batch.packing || 'Bulk'}</p>
                                                        </td>
                                                        <td className="px-6 py-5">
                                                            <div className="flex flex-col gap-0.5">
                                                                <p className="text-xs font-black text-slate-900">Sale: <span className="text-shifa-blue">PKR {batch.salePrice?.toLocaleString()}</span></p>
                                                                <p className="text-[10px] font-bold text-slate-400 uppercase">Cost: {batch.purchasePrice?.toLocaleString()} | MRP: {batch.mrp?.toLocaleString()}</p>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-5">
                                                            <div className="flex gap-1">
                                                                {batch.gst > 0 && <span className="text-[9px] bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded font-black border border-emerald-100">GST {batch.gst}%</span>}
                                                                {batch.advanceTax > 0 && <span className="text-[9px] bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded font-black border border-amber-100">ADV {batch.advanceTax}%</span>}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-5">
                                                            <p className="text-xs font-black text-slate-700">{batch.supplierName || batch.supplier || 'Direct Import'}</p>
                                                            <p className="text-[10px] text-slate-400 font-bold">{new Date(batch.createdAt || Date.now()).toLocaleDateString()}</p>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {(!viewingMedicine.batches || viewingMedicine.batches.length === 0) && (
                                                    <tr><td colSpan="6" className="p-6 text-center text-slate-400 italic">No batch history available.</td></tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

// Sub-components for professional look
const InfoCard = ({ title, value, subValue, icon: Icon, color }) => (
    <div className={`p-6 rounded-[2rem] border transition-all hover:shadow-lg ${color === 'shifa' ? 'bg-shifa-blue/5 border-shifa-blue/10' : 'bg-slate-50 border-slate-100'}`}>
        <div className="flex items-center gap-3 mb-4">
            <div className={`p-2 rounded-xl ${color === 'emerald' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-500'}`}><Icon className="w-4 h-4" /></div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{title}</p>
        </div>
        <p className="text-xl font-black text-slate-900 leading-tight truncate">{value || '-'}</p>
        <p className="text-xs font-bold text-slate-400 mt-1">{subValue}</p>
    </div>
);

const SectionHeader = ({ icon: Icon, title }) => (
    <div className="flex items-center gap-3 mb-2">
        <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-lg shadow-slate-900/20"><Icon className="w-4 h-4" /></div>
        <h3 className="text-lg font-black text-slate-900 tracking-tight">{title}</h3>
    </div>
);

const DetailItem = ({ label, value, mono }) => (
    <div className="space-y-1">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
        <p className={`text-sm font-black text-slate-700 ${mono ? 'font-mono bg-white px-2 py-0.5 rounded flex w-fit border border-slate-100' : ''}`}>{value || '-'}</p>
    </div>
);

const TaxDetail = ({ label, value }) => (
    <div className="text-center">
        <p className="text-[10px] font-black text-emerald-600/50 uppercase mb-1 tracking-tighter">{label}</p>
        <p className="text-2xl font-black text-emerald-700">{value || 0}%</p>
    </div>
);

export default MedicineList;
