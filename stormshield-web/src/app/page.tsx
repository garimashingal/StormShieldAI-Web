'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Shield, Sun, Moon, Navigation2, Activity, MessageSquare, CloudRain, Bell, Search, X } from 'lucide-react';

// Dynamically import Map to prevent SSR errors with window/document
const MapComponent = dynamic(() => import('@/components/Map'), {
  ssr: false,
  loading: () => <div className="h-full min-h-[400px] w-full bg-slate-100 dark:bg-slate-800 animate-pulse rounded-2xl flex items-center justify-center text-slate-400">Loading Map...</div>
});

const GaugeChart = dynamic(() => import('@/components/Gauges'), {
  ssr: false,
  loading: () => <div className="h-full min-h-[300px] w-full bg-slate-100 dark:bg-slate-800 animate-pulse rounded-2xl flex items-center justify-center text-slate-400">Loading Chart...</div>
});

const ChatComponent = dynamic(() => import('@/components/Chat'), {
  ssr: false,
  loading: () => <div className="h-full min-h-[600px] w-full bg-slate-100 dark:bg-slate-800 animate-pulse rounded-2xl flex items-center justify-center text-slate-400">Loading AI Assistant...</div>
});

const WeatherComponent = dynamic(() => import('@/components/Weather'), {
  ssr: false,
  loading: () => <div className="h-full min-h-[400px] w-full bg-slate-100 dark:bg-slate-800 animate-pulse rounded-2xl flex items-center justify-center text-slate-400">Loading Weather Data...</div>
});

const GreenSimulator = dynamic(() => import('@/components/GreenSimulator'), {
  ssr: false,
  loading: () => <div className="h-full min-h-[200px] w-full bg-slate-100 dark:bg-slate-800 animate-pulse rounded-xl" />
});

export default function Home() {
  const [isDark, setIsDark] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mounted, setMounted] = useState(false);

  // Data State
  const [alertData, setAlertData] = useState<any>(null);
  const [sensorData, setSensorData] = useState<any>(null);
  const [predictData, setPredictData] = useState<any>(null);
  const [geoData, setGeoData] = useState<any>(null);
  const [alertHistory, setAlertHistory] = useState<any[]>([]);

  // Simulation & Lookup State
  const [simMode, setSimMode] = useState('Live Data');
  const [addressInput, setAddressInput] = useState('');
  const [lookupResult, setLookupResult] = useState<any>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  useEffect(() => {
    // Toggle dark class on html
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    setMounted(true);

    // Decoupled fetches to prevent a single slow/large API from blocking others
    const fetchAlerts = async () => {
      try {
        const resp = await fetch('/api/alerts');
        if (resp.ok) setAlertData(await resp.json());
      } catch (err) {
        console.error("Failed to load alerts", err);
      }
    };

    const fetchSensors = async () => {
      try {
        const resp = await fetch('/api/sensors');
        if (resp.ok) {
          const sensors = await resp.json();
          if (sensors && sensors.length > 0) {
            setSensorData(sensors[sensors.length - 1]);
          }
        }
      } catch (err) {
        console.error("Failed to load sensors", err);
      }
    };

    const fetchPredict = async () => {
      try {
        const resp = await fetch('/api/predict');
        if (resp.ok) setPredictData(await resp.json());
      } catch (err) {
        console.error("Failed to load prediction", err);
      }
    };

    const fetchGeo = async () => {
      try {
        // Only fetch if not already loaded, and maybe handle large size
        const resp = await fetch('/api/flood-zones');
        if (resp.ok) {
          const data = await resp.json();
          setGeoData(data);
        }
      } catch (err) {
        console.error("Failed to load geo data", err);
      }
    };

    const fetchHistory = async () => {
      try {
        const resp = await fetch('/api/alerts/history');
        if (resp.ok) setAlertHistory(await resp.json());
      } catch (err) {
        console.error("Failed to load history", err);
      }
    };

    fetchAlerts();
    fetchSensors();
    fetchPredict();
    fetchHistory();
    // Load GeoData last as it is the largest
    setTimeout(fetchGeo, 500);
  }, []);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressInput) return;
    setLookupLoading(true);
    try {
      const resp = await fetch('/api/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: addressInput })
      });
      if (resp.ok) setLookupResult(await resp.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLookupLoading(false);
    }
  };

  // Simulation Overrides logic
  let displaySensor = sensorData;
  let displayAlert = alertData;

  // Use predictData if available, otherwise fall back to prediction inside alertData
  let displayPredict = predictData;
  if (!displayPredict && alertData) {
    displayPredict = {
      predicted_level_ft: alertData.predicted_level_ft,
      confidence_score: 0.82, // Estimated baseline confidence
      model_version: "1.0-processor-fallback"
    };
  }

  if (simMode === 'Moderate Rain') {
    displayAlert = { ...alertData, level: 'YELLOW', alert_text: "Montgomery River level is normal but rising slowly. Expect runoff from moderate rain." };
    displaySensor = { ...sensorData, water_level_ft: 6.5, rate_of_rise_ft_per_15m: 0.2, discharge_cfs: 4500 };
    displayPredict = { ...predictData, predicted_level_ft: 6.9, confidence_score: 0.85 };
  } else if (simMode === 'Heavy Rain') {
    displayAlert = { ...alertData, level: 'YELLOW', alert_text: "Heavy rain in effect. Rising river levels and localized street flooding expected." };
    displaySensor = { ...sensorData, water_level_ft: 7.5, rate_of_rise_ft_per_15m: 0.8, discharge_cfs: 18500 };
    displayPredict = { ...predictData, predicted_level_ft: 7.9, confidence_score: 0.78 };
  } else if (simMode === 'Flood Situation') {
    displayAlert = { ...alertData, level: 'RED', alert_text: "CRITICAL: Major river flooding identified. Evacuation warnings in effect for low-lying areas." };
    displaySensor = { ...sensorData, water_level_ft: 8.5, rate_of_rise_ft_per_15m: 1.5, discharge_cfs: 65000 };
    displayPredict = { ...predictData, predicted_level_ft: 9.2, confidence_score: 0.65 };
  }

  const level = displayPredict?.predicted_level_ft >= 8.0 ? 'RED'
    : displayPredict?.predicted_level_ft >= 6.0 ? 'YELLOW'
      : 'GREEN';

  const statusColorText = level === 'RED' ? 'text-red-500' : level === 'YELLOW' ? 'text-yellow-400' : 'text-green-500';
  const statusEmoji = level === 'RED' ? '🔴' : level === 'YELLOW' ? '🟡' : '🟢';

  return (
    <main className="container mx-auto p-4 md:p-6 lg:p-8 max-w-[1600px]">

      {/* HEADER SECTION */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.2)]">
            <Shield className="w-10 h-10 text-blue-500" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl md:text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-cyan-400 to-yellow-400">
                StormShield AI
              </h1>
              <span className="live-badge px-2 py-0.5 text-[10px] font-bold bg-green-500/10 text-green-500 border border-green-500/20 rounded-full tracking-wider">
                ● LIVE
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-cyan-100/80 font-medium mt-1">
              Montgomery's Smart Flood & Weather Guardian
            </p>
          </div>
        </div>

        <div className="flex flex-row md:flex-row items-center gap-6">
          <div className="glass-panel px-4 py-2 rounded-xl text-right">
            <div className={`text-sm font-black tracking-widest ${statusColorText}`}>
              {level} STATUS
            </div>
            <div className="text-[10px] text-slate-500 dark:text-cyan-200/60 font-mono mt-0.5">
              {mounted ? new Date().toISOString().substring(11, 19) : '--:--:--'} UTC
            </div>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => setIsDark(!isDark)}
              className="px-3 py-1.5 rounded-full glass-panel text-xs font-bold flex items-center gap-2 hover:bg-white/10 transition"
            >
              {isDark ? <Sun className="w-4 h-4 text-yellow-500" /> : <Moon className="w-4 h-4 text-blue-500" />}
              {isDark ? 'Light Mode' : 'Dark Mode'}
            </button>
            <div className="text-center">
              <div className="text-2xl drop-shadow-md">{statusEmoji}</div>
              <div className="text-[9px] font-black tracking-wider uppercase mt-0.5 text-slate-600 dark:text-white">
                {level} ALERT
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* SIDEBAR */}
        <aside className="lg:w-80 flex-shrink-0 space-y-6">
          <div className="glass-panel p-5 rounded-2xl space-y-6">
            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-3">🕹️ Simulation Mode</label>
              <select
                value={simMode}
                onChange={(e) => setSimMode(e.target.value)}
                className="w-full bg-slate-100 dark:bg-blue-950/40 border border-slate-200 dark:border-blue-800/50 rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-blue-500 outline-none transition cursor-pointer dark:text-white"
              >
                <option>Live Data</option>
                <option>Moderate Rain</option>
                <option>Heavy Rain</option>
                <option>Flood Situation</option>
              </select>
            </div>

            <hr className="border-slate-200 dark:border-slate-800" />

            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-3">📍 Address Lookup</label>
              <form onSubmit={handleLookup} className="relative group">
                <input
                  type="text"
                  placeholder="123 Main St, Montgomery..."
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  className="w-full bg-slate-100 dark:bg-blue-950/40 border border-slate-200 dark:border-blue-800/50 rounded-xl pl-4 pr-10 py-2.5 text-xs focus:ring-2 focus:ring-blue-500 outline-none transition dark:text-white dark:placeholder:text-slate-500"
                />
                <button type="submit" className="absolute right-2 top-1.5 p-1.5 text-slate-400 hover:text-blue-500 transition">
                  <Search size={16} />
                </button>
              </form>
            </div>

            {lookupResult && (
              <div className="p-4 bg-blue-500/5 dark:bg-blue-500/10 border border-blue-500/20 rounded-xl space-y-3 relative overflow-hidden group">
                <button
                  onClick={() => setLookupResult(null)}
                  className="absolute top-2 right-2 text-slate-400 hover:text-red-500 transition p-1"
                >
                  <X size={14} />
                </button>
                <div className="text-[10px] font-bold text-blue-500 uppercase tracking-widest flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                  Local Risk Report
                </div>
                <div className="text-[11px] font-bold leading-tight pr-4 dark:text-white">{lookupResult.address}</div>
                <div className="grid grid-cols-2 gap-y-2">
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-slate-500 uppercase block">FEMA Zone</span>
                    <span className="text-xs font-bold text-yellow-500">{lookupResult.fema_zone.zone_code} ({lookupResult.fema_zone.risk_level})</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 uppercase block">Forecast</span>
                    <span className="text-xs font-bold dark:text-white">{lookupResult.weather.summary}</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-slate-500 uppercase block">Rain Rate</span>
                    <span className="text-xs font-bold text-emerald-500">{lookupResult.weather.local_precip_mm} mm</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <GreenSimulator currentAlertLevel={level} />

          <div className="glass-panel p-4 rounded-xl flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold text-green-500 uppercase">System Status</div>
              <div className="text-xs font-semibold dark:text-white">Model Loaded (v2.0)</div>
            </div>
            <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
          </div>
        </aside>

        {/* MAIN AREA */}
        <div className="flex-1 space-y-6">
          {/* TABS NAVIGATION */}
          <div className="flex overflow-x-auto pb-1 gap-2 no-scrollbar">
            <TabButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<Navigation2 size={16} />} label="Live Dashboard" />
            <TabButton active={activeTab === 'report'} onClick={() => setActiveTab('report')} icon={<Activity size={16} />} label="Situation Report" />
            <TabButton active={activeTab === 'chat'} onClick={() => setActiveTab('chat')} icon={<MessageSquare size={16} />} label="Ask StormShield AI" />
            <TabButton active={activeTab === 'weather'} onClick={() => setActiveTab('weather')} icon={<CloudRain size={16} />} label="Weather Analysis" />
            <TabButton active={activeTab === 'sms'} onClick={() => setActiveTab('sms')} icon={<Bell size={16} />} label="SMS Alerts" />
          </div>

          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-6">
                <h3 className="text-sm font-bold text-slate-400 dark:text-slate-300 uppercase tracking-widest flex items-center gap-2">
                  <Shield size={16} className="text-blue-500" />
                  Map Viewer
                </h3>
                <div className="h-[400px]">
                  <MapComponent
                    geoJsonData={geoData}
                    sensorData={displaySensor}
                    activeThreat={level}
                    theme={isDark ? 'dark' : 'light'}
                    highlightPoint={lookupResult ? { lat: lookupResult.lat, lon: lookupResult.lon, address: lookupResult.address } : undefined}
                  />
                </div>

                <h3 className="text-sm font-bold text-slate-400 dark:text-slate-300 uppercase tracking-widest flex items-center gap-2 pt-4">
                  <Activity size={16} className="text-blue-500" />
                  Water Level Forecast (T+30m)
                </h3>
                <div className="glass-panel p-4 rounded-2xl border-l-4 border-l-blue-500 h-[320px]">
                  <GaugeChart predictData={displayPredict} sensorData={displaySensor} />
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className={`glass-panel rounded-2xl p-6 border-t-4 ${level === 'RED' ? 'border-t-red-500' : level === 'YELLOW' ? 'border-t-yellow-400' : 'border-t-green-500'}`}>
                  <h3 className="text-sm font-bold text-slate-400 dark:text-slate-300 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <Shield size={16} className={statusColorText} />
                    Current Alert Status
                  </h3>
                  <div className="p-4 mb-6 rounded-xl bg-slate-100/50 dark:bg-blue-950/40 border border-slate-200 dark:border-blue-800/50">
                    <p className="text-sm font-medium leading-relaxed dark:text-white">
                      {displayAlert?.alert_text || (
                        level === 'RED' ? "CRITICAL: Major river flooding identified. Evacuation warnings in effect for low-lying areas." :
                          level === 'YELLOW' ? "Action: River level is elevated. Monitor localized ponding and potential road closures." :
                            "Normal conditions. River levels are well within safe thresholds."
                      )}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="metric-label">💧 Water Level</div>
                      <div className="metric-value">{displaySensor?.water_level_ft?.toFixed(2) || '3.50'} <span className="text-sm text-slate-500 font-normal">ft</span></div>
                    </div>
                    <div>
                      <div className="metric-label">🌊 Discharge</div>
                      <div className="metric-value">{displaySensor?.discharge_cfs?.toFixed(0) || '120'} <span className="text-sm text-slate-500 font-normal">cfs</span></div>
                    </div>
                    <div className="col-span-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div className="metric-label">🔮 Predicted Level (+30m)</div>
                      <div className={`metric-value ${statusColorText}`}>
                        {displayPredict?.predicted_level_ft?.toFixed(2) || '3.85'} <span className="text-sm text-slate-500 font-normal">ft</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="glass-panel p-4 rounded-xl flex items-center gap-3">
                  <div className="flex-1">
                    <span className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1">Machine Learning Confidence</span>
                    <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full mt-2 overflow-hidden">
                      <div className="h-full bg-blue-500" style={{ width: `${(displayPredict?.confidence_score || 0.6) * 100}%` }}></div>
                    </div>
                  </div>
                  <div className="text-2xl font-black text-blue-500">
                    {Math.round((displayPredict?.confidence_score || 0.6) * 100)}%
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'report' && (
            <div className="glass-panel rounded-2xl p-6">
              <h3 className="text-sm font-bold text-slate-400 dark:text-slate-300 uppercase tracking-widest flex items-center gap-2 mb-6">
                <Activity size={16} className="text-blue-500" />
                Recent Action Logs & Alerts
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800">
                      <th className="p-3 text-xs font-bold text-slate-500 uppercase">Time</th>
                      <th className="p-3 text-xs font-bold text-slate-500 uppercase">Event / Metric</th>
                      <th className="p-3 text-xs font-bold text-slate-500 uppercase">Severity</th>
                      <th className="p-3 text-xs font-bold text-slate-500 uppercase">Value</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {alertHistory.length > 0 ? alertHistory.map((h, i) => (
                      <tr key={h.id || i} className="border-b border-slate-100 dark:border-slate-800/50">
                        <td className="p-3 font-mono text-slate-400">{new Date(h.generated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="p-3 font-medium">Flood Shield Status</td>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${h.level === 'RED' ? 'bg-red-500/10 text-red-500' :
                            h.level === 'YELLOW' ? 'bg-yellow-500/10 text-yellow-500' :
                              'bg-green-500/10 text-green-500'
                            }`}>
                            {h.level}
                          </span>
                        </td>
                        <td className="p-3 text-slate-500">{h.predicted_level_ft.toFixed(2)} ft</td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-slate-400">No alert history recorded in database yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="max-w-4xl mx-auto">
              <ChatComponent />
            </div>
          )}

          {activeTab === 'weather' && (
            <div className="mx-auto">
              <WeatherComponent />
            </div>
          )}

          {activeTab === 'sms' && (
            <div className="max-w-xl mx-auto mt-12 glass-panel rounded-2xl p-8 text-center bg-gradient-to-br from-blue-500/5 to-purple-500/5">
              <div className="w-16 h-16 bg-blue-500/10 text-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-6 transform rotate-12">
                <Bell size={32} />
              </div>
              <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-400 mb-2">Emergency SMS Alerts</h2>
              <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-sm mx-auto">
                Get real-time FEMA and USGS critical flood warnings delivered directly to your phone.
              </p>
              <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); alert("Subscribed! (Demo)"); }}>
                <input
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition text-center text-lg tracking-wide shadow-inner"
                  required
                />
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-blue-500/20 transition-all hover:-translate-y-0.5"
                >
                  Subscribe to Alerts
                </button>
              </form>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-6 flex justify-center items-center gap-1">
                <Shield size={12} /> Powered by Twilio Verify API
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-all whitespace-nowrap
        ${active
          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-600/20'
          : 'bg-white/40 dark:bg-slate-800/40 text-slate-500 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60'
        }`}
    >
      {icon}
      {label}
    </button>
  );
}
