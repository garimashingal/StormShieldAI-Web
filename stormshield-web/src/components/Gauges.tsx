'use client';

import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ReferenceLine
} from 'recharts';

export default function Gauges({
    sensorData,
    predictData
}: {
    sensorData?: any,
    predictData?: any
}) {
    // Generate synthetic history based on current reading for demonstration 
    // since the original API returned an array of history.
    const history = [];
    const now = new Date();

    let baseLevel = sensorData?.water_level_ft || 3.5;
    const ror = sensorData?.rate_of_rise_ft_per_15m || 0.1;

    // Past 2 hours (8 periods of 15m)
    for (let i = 8; i >= 0; i--) {
        const ts = new Date(now.getTime() - i * 15 * 60000);
        history.push({
            time: ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            level: Number((baseLevel - (i * ror)).toFixed(2)),
            type: 'historical'
        });
    }

    // Prediction (+30m)
    const futureTs = new Date(now.getTime() + 30 * 60000);
    const predLevel = predictData?.predicted_level_ft || (baseLevel + ror * 2);

    const data = [
        ...history,
        {
            time: futureTs.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            level: Number(predLevel.toFixed(2)),
            type: 'prediction'
        }
    ];

    const maxLevel = Math.max(...data.map(d => d.level), 8.5);

    return (
        <div className="w-full h-[300px]">
            <ResponsiveContainer width="100%" height={300}>
                <AreaChart
                    data={data}
                    margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                >
                    <defs>
                        <linearGradient id="colorLevel" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.2)" />
                    <XAxis
                        dataKey="time"
                        tick={{ fill: '#cbd5e1', fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                    />
                    <YAxis
                        domain={[0, Math.ceil(maxLevel)]}
                        tick={{ fill: '#cbd5e1', fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            borderRadius: '12px',
                            color: '#ffffff'
                        }}
                    />

                    {/* Flood Stage Line */}
                    <ReferenceLine
                        y={8.0}
                        label={{ position: 'top', value: 'Flood Stage (8.0 ft)', fill: '#ef4444', fontSize: 10 }}
                        stroke="#ef4444"
                        strokeDasharray="5 5"
                        strokeWidth={2}
                    />
                    {/* Warning Stage Line */}
                    <ReferenceLine
                        y={6.0}
                        label={{ position: 'top', value: 'Warning Stage (6.0 ft)', fill: '#facc15', fontSize: 10 }}
                        stroke="#facc15"
                        strokeDasharray="5 5"
                        strokeWidth={1}
                        opacity={0.6}
                    />

                    <Area
                        type="monotone"
                        dataKey="level"
                        stroke="#3b82f6"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#colorLevel)"
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}
