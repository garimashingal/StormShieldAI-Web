import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { trees_added, base_runoff_mm } = await req.json();
        const impervious_pct = 0.60;
        const TREE_IMPACT_FACTOR = 0.0008;
        const EMPIRICAL_CONVERSION = 0.0875;

        // Treat base_runoff_mm as Rainfall
        const runoff = base_runoff_mm * impervious_pct;

        let impact = trees_added * TREE_IMPACT_FACTOR;
        impact = Math.min(impact, 1.0); // cap at 100% reduction

        const new_runoff = runoff * (1.0 - impact);
        let runoff_reduction_pct = 0.0;
        if (runoff > 0) {
            runoff_reduction_pct = (runoff - new_runoff) / runoff * 100;
        }

        const peak_level_reduction_ft = runoff_reduction_pct * EMPIRICAL_CONVERSION;

        const msg = `Adding ${trees_added} trees reduces peak water level by ${peak_level_reduction_ft.toFixed(3)} ft.`;

        return NextResponse.json({
            trees_added,
            new_runoff_mm: Number(new_runoff.toFixed(3)),
            runoff_reduction_pct: Number(runoff_reduction_pct.toFixed(4)),
            peak_level_reduction_ft: Number(peak_level_reduction_ft.toFixed(4)),
            display_message: msg
        });

    } catch (error) {
        return NextResponse.json({ error: "Simulation failed" }, { status: 500 });
    }
}
