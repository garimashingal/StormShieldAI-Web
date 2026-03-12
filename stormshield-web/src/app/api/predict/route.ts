import { NextResponse } from 'next/server';
import { fetchGaugeReadings } from '@/server/ingestion/usgs';

// Uses Hybrid Option B: Calls the lightweight Python FastAPI microservice
// The Python service is expected to be running on localhost:8000, 
// holding the XGBoost model in memory.
const PYTHON_MICROSERVICE_URL = process.env.PYTHON_MICROSERVICE_URL || 'http://localhost:8000';

export async function GET() {
    try {
        // In a full implementation, we might send current features (USGS data, etc) to Python.
        // The previous Python `forecast.py` returned a cached prediction or synthetic.
        const response = await fetch(`${PYTHON_MICROSERVICE_URL}/api/forecast/current`, {
            method: 'GET',
            headers: { 'Accept': 'application/json' },
            next: { revalidate: 30 } // Cache prediction for 30 seconds
        });

        if (!response.ok) {
            throw new Error(`Python microservice returned HTTP ${response.status}`);
        }

        const prediction = await response.json();
        return NextResponse.json(prediction);

    } catch (error: any) {
        console.warn("Error connecting to Python XGBoost microservice, using trend fallback:", error?.message || error);

        // Dynamic fallback based on real sensor trend
        const readings = await fetchGaugeReadings();
        const latest = readings[readings.length - 1];
        const previous = readings.length > 1 ? readings[readings.length - 2] : null;

        const ror = previous ? (latest.water_level_ft - previous.water_level_ft) : 0.05;
        const predicted = latest.water_level_ft + (ror * 2); // 30-min forecast (2x 15m intervals)

        const now = new Date();
        const crestTime = new Date(now.getTime() + 30 * 60000); // +30 mins

        return NextResponse.json({
            predicted_level_ft: Number(predicted.toFixed(2)),
            estimated_crest_iso: crestTime.toISOString(),
            confidence_score: 0.75,
            model_version: "1.5-trend-fallback",
            warning: "XGBoost offline. Using linear trend analysis."
        });
    }
}
