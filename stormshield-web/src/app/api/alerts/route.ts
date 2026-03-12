import { NextResponse } from 'next/server';
import { scrapeEmaAlerts } from '@/server/ingestion/brightdata';
import { processLatestAlert } from '@/server/alerts/processor';

export async function GET() {
    try {
        // Runs the processor: evaluating thresholds, running Gemini, and saving to SQLite
        const alertSnapshot = await processLatestAlert();

        // Also fetch external EMA alerts via BrightData scraper
        const emaAlerts = await scrapeEmaAlerts();

        return NextResponse.json({
            ...alertSnapshot,
            ema_alerts: emaAlerts
        });
    } catch (error) {
        console.error("Error in alerts API:", error);
        return NextResponse.json({ error: "Failed to process alerts" }, { status: 500 });
    }
}
