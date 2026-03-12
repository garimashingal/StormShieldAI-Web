import { NextResponse } from 'next/server';
import { fetchGaugeReadings } from '@/server/ingestion/usgs';

export async function GET() {
    try {
        const readings = await fetchGaugeReadings();
        return NextResponse.json(readings);
    } catch (error) {
        console.error("Error fetching gauge readings:", error);
        return NextResponse.json({ error: "Failed to fetch USGS readings" }, { status: 500 });
    }
}
