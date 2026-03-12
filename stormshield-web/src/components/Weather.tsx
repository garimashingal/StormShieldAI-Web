'use client';

import { useState, useEffect } from 'react';
import {
    Cloud, CloudRain, Sun, Wind, Droplets,
    Thermometer, Calendar, TrendingUp, MapPin
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, BarChart, Bar, Legend, Cell
} from 'recharts';

function getWeatherData(code: number) {
    const mapping: Record<number, { desc: string; emoji: string }> = {
        0: { desc: "Clear sky", emoji: "☀️" },
        1: { desc: "Mainly clear", emoji: "🌤️" },
        2: { desc: "Partly cloudy", emoji: "⛅" },
        3: { desc: "Overcast", emoji: "☁️" },
        45: { desc: "Foggy", emoji: "🌫️" },
        48: { desc: "Depositing rime fog", emoji: "🌫️" },
        51: { desc: "Light drizzle", emoji: "🌦️" },
        53: { desc: "Moderate drizzle", emoji: "🌦️" },
        55: { desc: "Dense drizzle", emoji: "🌦️" },
        61: { desc: "Slight rain", emoji: "🌧️" },
        63: { desc: "Moderate rain", emoji: "🌧️" },
        65: { desc: "Heavy rain", emoji: "🌧️" },
        95: { desc: "Thunderstorm", emoji: "⛈️" },
    };
    return mapping[code] || { desc: "Cloudy", emoji: "☁️" };
}

export default function Weather() {
    const [weather, setWeather] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchWeather() {
            try {
                const lat = 32.3668;
                const lon = -86.3000;
                const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&hourly=temperature_2m,precipitation_probability,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=America%2FChicago`;

                const res = await fetch(url);
                const data = await res.json();
                setWeather(data);
            } catch (e) {
                console.error("Weather fetch failed:", e);
            } finally {
                setLoading(false);
            }
        }
        fetchWeather();
    }, []);

    if (loading) return (
        <div className="flex items-center justify-center p-12 text-slate-400">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mr-3"></div>
            Loading meteorology data...
        </div>
    );

    if (!weather) return <div className="p-12 text-center text-red-500">Failed to load weather.</div>;

    const current = weather.current;
    const { desc, emoji } = getWeatherData(current.weather_code);

    const hourlyData = weather.hourly.time.slice(0, 24).map((time: string, i: number) => ({
        time: time.substring(11, 16),
        temp: weather.hourly.temperature_2m[i],
        precip: weather.hourly.precipitation[i],
        prob: weather.hourly.precipitation_probability[i]
    }));

    const dailyData = weather.daily.time.map((time: string, i: number) => ({
        date: new Date(time).toLocaleDateString(undefined, { weekday: 'short' }),
        max: weather.daily.temperature_2m_max[i],
        min: weather.daily.temperature_2m_min[i],
        rain: weather.daily.precipitation_sum[i],
        desc: getWeatherData(weather.daily.weather_code[i]).desc
    }));

    return (
        <div className="space-y-8 mt-6 pb-12">
            {/* 1. Header Hero Card */}
            <div className="glass-panel p-8 rounded-3xl relative overflow-hidden group border border-white/10 shadow-2xl">
                {/* Background Decor */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-blue-500/20 transition-colors"></div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                    <div className="flex items-center gap-6">
                        <div className="text-7xl drop-shadow-lg animate-float">
                            {emoji}
                        </div>
                        <div>
                            <div className="text-sm font-bold text-blue-400 uppercase tracking-[0.2em] mb-1">Montgomery, AL</div>
                            <h2 className="text-4xl font-black text-slate-800 dark:text-white mb-1">
                                {desc}
                            </h2>
                            <div className="flex items-center gap-4 text-slate-500 dark:text-cyan-100/70 font-medium">
                                <span className="flex items-center gap-1"><Thermometer size={14} /> {current.temperature_2m}°C</span>
                                <span className="flex items-center gap-1"><Wind size={14} /> {current.wind_speed_10m} km/h</span>
                                <span className="flex items-center gap-1 font-mono text-[10px] bg-slate-100 dark:bg-blue-900/40 px-2 py-0.5 rounded uppercase">Live Update</span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <WeatherMetric icon={<Droplets className="text-blue-500" />} label="Humidity" value={`${current.relative_humidity_2m}%`} />
                        <WeatherMetric icon={<CloudRain className="text-cyan-500" />} label="Rainfall" value={`${current.precipitation}mm`} />
                    </div>
                </div>
            </div>

            {/* 2. Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Rainfall Prob */}
                <div className="glass-panel p-6 rounded-2xl">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                        <TrendingUp size={16} className="text-cyan-400" />
                        Rainfall Probability (24h)
                    </h3>
                    <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={hourlyData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="time" fontSize={10} tick={{ fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
                                <YAxis fontSize={10} tick={{ fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', color: '#fff' }}
                                />
                                <Bar dataKey="prob" name="Rain Prob %" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Temp Trend */}
                <div className="glass-panel p-6 rounded-2xl">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                        <TrendingUp size={16} className="text-orange-400" />
                        Temperature Trend (24h)
                    </h3>
                    <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={hourlyData}>
                                <defs>
                                    <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="time" fontSize={10} tick={{ fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
                                <YAxis fontSize={10} tick={{ fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', color: '#fff' }}
                                />
                                <Area type="monotone" dataKey="temp" name="Temp °C" stroke="#f97316" fillOpacity={1} fill="url(#colorTemp)" strokeWidth={3} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* 3. 7-Day Forecast */}
            <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-white/5 bg-white/5">
                    <h3 className="text-sm font-bold text-slate-400 dark:text-slate-300 uppercase tracking-widest flex items-center gap-2">
                        <Calendar size={16} className="text-purple-400" />
                        7-Day Extended Forecast
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tighter border-b border-white/5">
                                <th className="px-6 py-4">Day</th>
                                <th className="px-6 py-4">Condition</th>
                                <th className="px-6 py-4">Max / Min</th>
                                <th className="px-6 py-4">Rainfall Sum</th>
                            </tr>
                        </thead>
                        <tbody className="text-sm font-medium">
                            {dailyData.map((day: any, idx: number) => (
                                <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                                    <td className="px-6 py-4 text-slate-800 dark:text-slate-300 font-bold">{day.date}</td>
                                    <td className="px-6 py-4">
                                        <span className="bg-slate-100 dark:bg-blue-900/40 px-3 py-1 rounded-full text-xs text-blue-500 font-bold border border-blue-500/10">
                                            {day.desc}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 font-mono">
                                        <span className="text-orange-500">{day.max}°</span> / <span className="text-blue-400">{day.min}°</span>
                                    </td>
                                    <td className="px-6 py-4 text-cyan-500 font-bold font-mono">{day.rain} mm</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

function WeatherMetric({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) {
    return (
        <div className="glass-panel p-4 rounded-xl flex items-center gap-4 border border-white/5 hover:border-white/20 transition-all cursor-default">
            <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center border border-white/5 shadow-inner">
                {icon}
            </div>
            <div>
                <div className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider">{label}</div>
                <div className="text-lg font-black text-slate-800 dark:text-white leading-tight">{value}</div>
            </div>
        </div>
    );
}
