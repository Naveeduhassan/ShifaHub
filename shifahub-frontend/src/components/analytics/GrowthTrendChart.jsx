// src/components/analytics/GrowthTrendChart.jsx
import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useTranslation } from 'react-i18next';
import { TrendingUp, Calendar } from 'lucide-react';

const GrowthTrendChart = ({ data, className = '' }) => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ur';

    // Transform data for 12-month trend
    const chartData = useMemo(() => {
        if (!data || !Array.isArray(data)) {
            // Generate sample 12-month data if none provided
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            return months.map((month, index) => ({
                month,
                sales: Math.floor(Math.random() * 50000) + 30000,
                customers: Math.floor(Math.random() * 200) + 100,
                profit: Math.floor(Math.random() * 20000) + 10000,
            }));
        }

        return data.map(item => ({
            month: item.month || item.name,
            sales: item.sales || item.revenue || 0,
            customers: item.customers || item.users || 0,
            profit: item.profit || item.netProfit || 0,
        }));
    }, [data]);

    // Calculate growth percentage
    const growthPercentage = useMemo(() => {
        if (chartData.length < 2) return 0;
        const firstMonth = chartData[0].sales;
        const lastMonth = chartData[chartData.length - 1].sales;
        return (((lastMonth - firstMonth) / firstMonth) * 100).toFixed(1);
    }, [chartData]);

    const CustomTooltip = ({ active, payload }) => {
        if (!active || !payload || !payload.length) return null;

        return (
            <div className="glass p-4 rounded-2xl border border-white/20 shadow-xl">
                <p className="font-black text-sm text-slate-900 mb-2">{payload[0].payload.month}</p>
                <div className="space-y-1">
                    {payload.map((entry, index) => (
                        <div key={index} className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></div>
                            <span className="text-xs text-slate-600 font-medium capitalize">{entry.name}:</span>
                            <span className="text-sm font-black text-slate-900">
                                {entry.name === 'Customers'
                                    ? entry.value.toLocaleString()
                                    : `Rs. ${entry.value.toLocaleString()}`
                                }
                            </span>
                        </div>
                    ))}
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
                        {isRtl ? '12 ماہ کی ترقی' : '12-Month Growth Trend'}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-widest">
                        {isRtl ? 'سالانہ کارکردگی' : 'Annual Performance'}
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-2xl">
                        <Calendar className="w-4 h-4 text-slate-600" />
                        <span className="text-sm font-black text-slate-900">
                            {chartData.length} {isRtl ? 'ماہ' : 'Months'}
                        </span>
                    </div>
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-2xl ${parseFloat(growthPercentage) >= 0 ? 'bg-green-50' : 'bg-red-50'
                        }`}>
                        <TrendingUp className={`w-4 h-4 ${parseFloat(growthPercentage) >= 0 ? 'text-green-600' : 'text-red-600'
                            }`} />
                        <span className={`text-sm font-black ${parseFloat(growthPercentage) >= 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                            {growthPercentage > 0 ? '+' : ''}{growthPercentage}%
                        </span>
                    </div>
                </div>
            </div>

            {/* Chart */}
            <ResponsiveContainer width="100%" height={350}>
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                        dataKey="month"
                        stroke="#64748b"
                        style={{ fontSize: '12px', fontWeight: '600' }}
                    />
                    <YAxis
                        yAxisId="left"
                        stroke="#64748b"
                        style={{ fontSize: '12px', fontWeight: '600' }}
                        tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                    />
                    <YAxis
                        yAxisId="right"
                        orientation="right"
                        stroke="#64748b"
                        style={{ fontSize: '12px', fontWeight: '600' }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                        wrapperStyle={{ fontSize: '12px', fontWeight: '700' }}
                        iconType="circle"
                    />
                    <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="sales"
                        stroke="#2E659A"
                        strokeWidth={3}
                        dot={{ fill: '#2E659A', r: 4 }}
                        activeDot={{ r: 6 }}
                        name={isRtl ? 'فروخت' : 'Sales'}
                    />
                    <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="profit"
                        stroke="#46A14A"
                        strokeWidth={3}
                        dot={{ fill: '#46A14A', r: 4 }}
                        activeDot={{ r: 6 }}
                        name={isRtl ? 'منافع' : 'Profit'}
                    />
                    <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="customers"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        dot={{ fill: '#f59e0b', r: 3 }}
                        name={isRtl ? 'گاہک' : 'Customers'}
                    />
                </LineChart>
            </ResponsiveContainer>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-200">
                <div>
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-widest mb-1">
                        {isRtl ? 'کل فروخت' : 'Total Sales'}
                    </p>
                    <p className="text-lg font-black text-slate-900">
                        Rs. {chartData.reduce((sum, item) => sum + item.sales, 0).toLocaleString()}
                    </p>
                </div>
                <div>
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-widest mb-1">
                        {isRtl ? 'کل منافع' : 'Total Profit'}
                    </p>
                    <p className="text-lg font-black text-green-600">
                        Rs. {chartData.reduce((sum, item) => sum + item.profit, 0).toLocaleString()}
                    </p>
                </div>
                <div>
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-widest mb-1">
                        {isRtl ? 'بہترین ماہ' : 'Peak Month'}
                    </p>
                    <p className="text-lg font-black text-slate-900">
                        {chartData.reduce((max, item) => item.sales > max.sales ? item : max, chartData[0]).month}
                    </p>
                </div>
                <div>
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-widest mb-1">
                        {isRtl ? 'کل گاہک' : 'Total Customers'}
                    </p>
                    <p className="text-lg font-black text-orange-600">
                        {chartData.reduce((sum, item) => sum + item.customers, 0).toLocaleString()}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default GrowthTrendChart;
