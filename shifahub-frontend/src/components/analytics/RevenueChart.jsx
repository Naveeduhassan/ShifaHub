// src/components/analytics/RevenueChart.jsx
import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useTranslation } from 'react-i18next';
import { TrendingUp, DollarSign } from 'lucide-react';

const RevenueChart = ({ data, className = '' }) => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    // Transform data for chart
    const chartData = useMemo(() => {
        if (!data || !Array.isArray(data)) return [];

        return data.map(item => ({
            month: item.month || item.name,
            revenue: item.revenue || item.value || 0,
            target: item.target || item.revenue * 1.2 || 0,
        }));
    }, [data]);

    const CustomTooltip = ({ active, payload }) => {
        if (!active || !payload || !payload.length) return null;

        return (
            <div className="glass p-4 rounded-2xl border border-white/20 shadow-xl">
                <p className="font-black text-sm text-slate-900 mb-2">{payload[0].payload.month}</p>
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-shifa-blue"></div>
                        <span className="text-xs text-slate-600 font-medium">Revenue:</span>
                        <span className="text-sm font-black text-slate-900">
                            Rs. {payload[0].value.toLocaleString()}
                        </span>
                    </div>
                    {payload[1] && (
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-shifa-green"></div>
                            <span className="text-xs text-slate-600 font-medium">Target:</span>
                            <span className="text-sm font-black text-slate-900">
                                Rs. {payload[1].value.toLocaleString()}
                            </span>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className={`glass p-6 rounded-3xl ${className}`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight mb-1">
                        {isRtl ? 'آمدنی کا تجزیہ' : 'Revenue Analytics'}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-widest">
                        {isRtl ? 'ماہانہ کارکردگی' : 'Monthly Performance'}
                    </p>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-green-50 rounded-2xl">
                    <TrendingUp className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-black text-green-600">+12.5%</span>
                </div>
            </div>

            {/* Chart */}
            <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2E659A" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#2E659A" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorTarget" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#46A14A" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#46A14A" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                        dataKey="month"
                        stroke="#64748b"
                        style={{ fontSize: '12px', fontWeight: '600' }}
                    />
                    <YAxis
                        stroke="#64748b"
                        style={{ fontSize: '12px', fontWeight: '600' }}
                        tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                        wrapperStyle={{ fontSize: '12px', fontWeight: '700' }}
                        iconType="circle"
                    />
                    <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#2E659A"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#colorRevenue)"
                        name={isRtl ? 'آمدنی' : 'Revenue'}
                    />
                    <Area
                        type="monotone"
                        dataKey="target"
                        stroke="#46A14A"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        fillOpacity={1}
                        fill="url(#colorTarget)"
                        name={isRtl ? 'ہدف' : 'Target'}
                    />
                </AreaChart>
            </ResponsiveContainer>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-200">
                <div className="text-center">
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-widest mb-1">
                        {isRtl ? 'کل آمدنی' : 'Total Revenue'}
                    </p>
                    <p className="text-xl font-black text-slate-900">
                        Rs. {chartData.reduce((sum, item) => sum + item.revenue, 0).toLocaleString()}
                    </p>
                </div>
                <div className="text-center">
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-widest mb-1">
                        {isRtl ? 'اوسط' : 'Average'}
                    </p>
                    <p className="text-xl font-black text-slate-900">
                        Rs. {(chartData.reduce((sum, item) => sum + item.revenue, 0) / chartData.length).toLocaleString()}
                    </p>
                </div>
                <div className="text-center">
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-widest mb-1">
                        {isRtl ? 'بہترین' : 'Peak'}
                    </p>
                    <p className="text-xl font-black text-slate-900">
                        Rs. {Math.max(...chartData.map(item => item.revenue)).toLocaleString()}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default RevenueChart;
