'use client';

import { useState, useEffect } from 'react';
import { Info } from 'lucide-react';

export default function GreenSimulator({ currentAlertLevel }: { currentAlertLevel: string }) {
    const [trees, setTrees] = useState(100);
    const [result, setResult] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let baseRunoff = 25.0; // mm default
        if (currentAlertLevel === 'RED') baseRunoff = 60.0;
        else if (currentAlertLevel === 'YELLOW') baseRunoff = 35.0;

        const timer = setTimeout(() => {
            fetchSimulation(baseRunoff);
        }, 500);

        return () => clearTimeout(timer);
    }, [trees, currentAlertLevel]);

    const fetchSimulation = async (baseRunoff: number) => {
        setLoading(true);
        try {
            const resp = await fetch('/api/simulation/green', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ trees_added: trees, base_runoff_mm: baseRunoff })
            });
            if (resp.ok) {
                setResult(await resp.json());
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const efficacy = result ? Math.min(result.peak_level_reduction_ft / 0.5, 1.0) : 0;

    return (
        <div className="glass-panel p-4 rounded-xl space-y-4">
            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <span className="text-green-500">🌳</span> GREEN SIMULATOR
            </div>

            <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                    <span>Add Trees to Watershed</span>
                    <span className="text-green-500 font-bold">{trees}</span>
                </div>
                <input
                    type="range"
                    min="0"
                    max="500"
                    step="10"
                    value={trees}
                    onChange={(e) => setTrees(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-green-500"
                />
            </div>

            {result && (
                <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                        <div className="text-[10px] text-slate-500 uppercase font-bold">Peak Reduction</div>
                        <div className="text-lg font-black text-green-500">
                            {result.peak_level_reduction_ft.toFixed(3)} <span className="text-xs font-normal">ft</span>
                        </div>
                        <div className="text-[10px] text-green-500/80 font-bold">-{result.runoff_reduction_pct.toFixed(1)}% runoff</div>
                    </div>
                    <div>
                        <div className="text-[10px] text-slate-500 uppercase font-bold">New Runoff</div>
                        <div className="text-lg font-black text-slate-700 dark:text-slate-300">
                            {result.new_runoff_mm.toFixed(1)} <span className="text-xs font-normal">mm</span>
                        </div>
                    </div>
                </div>
            )}

            {result?.display_message && (
                <div className="flex gap-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg text-[11px] leading-relaxed text-blue-600 dark:text-blue-400">
                    <Info size={14} className="flex-shrink-0 mt-0.5" />
                    {result.display_message}
                </div>
            )}

            <div className="h-1 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                    className="h-full bg-gradient-to-r from-green-500/50 to-green-500 transition-all duration-500"
                    style={{ width: `${efficacy * 100}%` }}
                />
            </div>
        </div>
    );
}
