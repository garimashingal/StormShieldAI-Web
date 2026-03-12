import prisma from '@/lib/db';
import { fetchGaugeReadings } from '../ingestion/usgs';
import { generateAlertText } from '../lib/gemini';

export async function processLatestAlert() {
    // 1. Fetch sensor & prediction (mocked or from separate processes)
    const sensors = await fetchGaugeReadings();
    const latestSensor = sensors[sensors.length - 1];

    // For rate of rise, we'd ideally compare with previous readings
    // In this migration, we'll use a placeholder logic if we don't have historical data stored in DB yet.
    const previousReading = sensors.length > 1 ? sensors[sensors.length - 2] : null;
    const rateOfRise = previousReading
        ? (latestSensor.water_level_ft - previousReading.water_level_ft)
        : 0.05;

    // 2. Prediction (normally from proxy/fastapi, here we fetch from our local internal logic if possible, or simulate)
    // For this automated cycle, let's assume a trend based on rate of rise
    const predictedLevelFt = latestSensor.water_level_ft + (rateOfRise * 3); // Simple 45-min forecast

    // 3. Threshold Engine (eval_alert)
    const floodStageFt = 8.0;
    const rateThreshold = 0.5; // ft / 15-min

    let level: "GREEN" | "YELLOW" | "RED" = "GREEN";
    if (predictedLevelFt >= floodStageFt) {
        level = "RED";
    } else if (rateOfRise > rateThreshold) {
        level = "YELLOW";
    }

    // 4. Check last saved alert to see if we need a new LLM generation (Cache logic)
    const lastAlert = await prisma.generatedAlert.findFirst({
        orderBy: { generated_at: 'desc' }
    });

    const levelChanged = lastAlert?.level !== level;
    const delta = Math.abs(predictedLevelFt - (lastAlert?.predicted_level_ft || 0));

    let alertText = lastAlert?.alert_text || "";
    if (levelChanged || delta > 0.5 || !alertText) {
        alertText = await generateAlertText(level, predictedLevelFt, rateOfRise);

        // 5. Save new snapshot
        await prisma.generatedAlert.create({
            data: {
                level,
                predicted_level_ft: predictedLevelFt,
                rate_of_rise_ft_per_15m: rateOfRise,
                alert_text: alertText,
            }
        });
    }

    return {
        level,
        predicted_level_ft: predictedLevelFt,
        rate_of_rise_ft_per_15m: rateOfRise,
        alert_text: alertText,
        generated_at: new Date().toISOString()
    };
}
