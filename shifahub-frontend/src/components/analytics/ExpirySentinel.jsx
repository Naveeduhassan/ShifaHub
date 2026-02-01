// src/components/analytics/ExpirySentinel.jsx
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle, XCircle, Package } from 'lucide-react';
import { motion } from 'framer-motion';

const ExpirySentinel = ({ medicines, className = '' }) => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    // Calculate expiry zones
    const expiryData = useMemo(() => {
        if (!medicines || !Array.isArray(medicines)) return { green: [], yellow: [], red: [] };

        const now = new Date();
        const thirtyDays = 30 * 24 * 60 * 60 * 1000;
        const ninetyDays = 90 * 24 * 60 * 60 * 1000;

        return medicines.reduce((acc, medicine) => {
            const expiryDate = new Date(medicine.expiryDate || medicine.expiry);
            const daysUntilExpiry = (expiryDate - now) / (24 * 60 * 60 * 1000);

            if (daysUntilExpiry < 0) {
                acc.red.push({ ...medicine, daysUntilExpiry: Math.floor(daysUntilExpiry) });
            } else if (daysUntilExpiry <= 30) {
                acc.red.push({ ...medicine, daysUntilExpiry: Math.floor(daysUntilExpiry) });
            } else if (daysUntilExpiry <= 90) {
                acc.yellow.push({ ...medicine, daysUntilExpiry: Math.floor(daysUntilExpiry) });
            } else {
                acc.green.push({ ...medicine, daysUntilExpiry: Math.floor(daysUntilExpiry) });
            }

            return acc;
        }, { green: [], yellow: [], red: [] });
    }, [medicines]);

    const zones = [
        {
            id: 'red',
            title: isRtl ? 'فوری توجہ' : 'Critical',
            subtitle: isRtl ? '30 دن یا کم' : '≤ 30 Days',
            icon: XCircle,
            color: 'red',
            bgColor: 'bg-red-50',
            borderColor: 'border-red-200',
            textColor: 'text-red-600',
            iconBg: 'bg-red-100',
            count: expiryData.red.length,
            items: expiryData.red.slice(0, 5),
        },
        {
            id: 'yellow',
            title: isRtl ? 'انتباہ' : 'Warning',
            subtitle: isRtl ? '31-90 دن' : '31-90 Days',
            icon: AlertTriangle,
            color: 'yellow',
            bgColor: 'bg-yellow-50',
            borderColor: 'border-yellow-200',
            textColor: 'text-yellow-600',
            iconBg: 'bg-yellow-100',
            count: expiryData.yellow.length,
            items: expiryData.yellow.slice(0, 5),
        },
        {
            id: 'green',
            title: isRtl ? 'محفوظ' : 'Safe',
            subtitle: isRtl ? '90+ دن' : '> 90 Days',
            icon: CheckCircle,
            color: 'green',
            bgColor: 'bg-green-50',
            borderColor: 'border-green-200',
            textColor: 'text-green-600',
            iconBg: 'bg-green-100',
            count: expiryData.green.length,
            items: expiryData.green.slice(0, 5),
        },
    ];

    return (
        <div className={`glass p-6 rounded-3xl ${className}`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight mb-1">
                        {isRtl ? 'میعاد ختم ہونے کا نگران' : 'Expiry Sentinel'}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-widest">
                        {isRtl ? '3-درجہ الرٹ سسٹم' : '3-Tier Alert System'}
                    </p>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-2xl">
                    <Package className="w-4 h-4 text-slate-600" />
                    <span className="text-sm font-black text-slate-900">
                        {medicines?.length || 0} {isRtl ? 'اشیاء' : 'Items'}
                    </span>
                </div>
            </div>

            {/* Heat Map Zones */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                {zones.map((zone, index) => {
                    const Icon = zone.icon;
                    return (
                        <motion.div
                            key={zone.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className={`${zone.bgColor} ${zone.borderColor} border-2 rounded-2xl p-4 hover:shadow-lg transition-all cursor-pointer`}
                        >
                            <div className="flex items-center justify-between mb-3">
                                <div className={`${zone.iconBg} p-2 rounded-xl`}>
                                    <Icon className={`w-5 h-5 ${zone.textColor}`} />
                                </div>
                                <span className={`text-3xl font-black ${zone.textColor}`}>
                                    {zone.count}
                                </span>
                            </div>
                            <h4 className={`font-black text-sm ${zone.textColor} mb-1`}>
                                {zone.title}
                            </h4>
                            <p className="text-xs text-slate-500 font-medium">
                                {zone.subtitle}
                            </p>
                        </motion.div>
                    );
                })}
            </div>

            {/* Critical Items List */}
            {expiryData.red.length > 0 && (
                <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4">
                    <h4 className="font-black text-sm text-red-600 mb-3 uppercase tracking-widest">
                        {isRtl ? 'فوری کارروائی درکار' : 'Immediate Action Required'}
                    </h4>
                    <div className="space-y-2">
                        {expiryData.red.slice(0, 5).map((item, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.05 }}
                                className="flex items-center justify-between bg-white rounded-xl p-3"
                            >
                                <div className="flex-1">
                                    <p className="font-black text-sm text-slate-900">
                                        {item.name || item.medicineName}
                                    </p>
                                    <p className="text-xs text-slate-500 font-medium">
                                        {item.batch || item.batchNumber}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className={`font-black text-sm ${item.daysUntilExpiry < 0 ? 'text-red-600' : 'text-orange-600'}`}>
                                        {item.daysUntilExpiry < 0
                                            ? (isRtl ? 'ختم ہو گئی' : 'Expired')
                                            : `${item.daysUntilExpiry} ${isRtl ? 'دن' : 'days'}`
                                        }
                                    </p>
                                    <p className="text-xs text-slate-500 font-medium">
                                        {item.quantity || item.stock} {isRtl ? 'یونٹس' : 'units'}
                                    </p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                    {expiryData.red.length > 5 && (
                        <button className="w-full mt-3 py-2 text-xs font-black text-red-600 hover:bg-red-100 rounded-xl transition-colors uppercase tracking-widest">
                            {isRtl ? `+${expiryData.red.length - 5} مزید دیکھیں` : `View ${expiryData.red.length - 5} More`}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default ExpirySentinel;
