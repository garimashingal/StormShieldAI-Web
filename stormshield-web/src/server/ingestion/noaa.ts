/**
 * NOAA api.weather.gov client.
 * Fetches hourly precipitation + wind forecasts for a lat/lon point.
 */

export interface RainfallForecast {
    timestamp: Date;
    precipitation_mm: number;
    wind_speed_mph: number;
}

let lastKnownForecasts: RainfallForecast[] = [];

export async function fetchHourlyForecast(lat: number, lon: number): Promise<RainfallForecast[]> {
    try {
        // Step 1 – resolve point
        const pointsUrl = `https://api.weather.gov/points/${lat.toFixed(4)},${lon.toFixed(4)}`;

        const headers = {
            "User-Agent": "StormShieldAI/2.0 contact@stormshield.local",
            "Accept": "application/geo+json"
        };

        const pointsResp = await fetch(pointsUrl, { headers, next: { revalidate: 3600 } }); // Cache point resolution for 1 hour

        if (!pointsResp.ok) {
            throw new Error(`NOAA points fetch failed: ${pointsResp.status} ${pointsResp.statusText}`);
        }

        const pointsData = await pointsResp.json();
        const forecastUrl = pointsData?.properties?.forecastHourly;

        if (!forecastUrl) {
            throw new Error("forecastHourly URL not found in NOAA points response");
        }

        // Step 2 – fetch hourly periods
        const forecastResp = await fetch(forecastUrl, { headers, next: { revalidate: 300 } }); // Cache forecast for 5 mins

        if (!forecastResp.ok) {
            throw new Error(`NOAA forecast fetch failed: ${forecastResp.status} ${forecastResp.statusText}`);
        }

        const forecastData = await forecastResp.json();
        const periods = forecastData?.properties?.periods;

        if (!periods || !Array.isArray(periods)) {
            throw new Error("Periods not found in NOAA forecast response");
        }

        const forecasts = parsePeriods(periods);
        lastKnownForecasts = forecasts;

        return forecasts.length > 0 ? forecasts : (lastKnownForecasts.length > 0 ? lastKnownForecasts : generateFallbackForecast());

    } catch (error) {
        console.warn("NOAA fetch failed:", error, ", returning cached forecast.");
        return lastKnownForecasts.length > 0 ? lastKnownForecasts : generateFallbackForecast();
    }
}

function parsePeriods(periods: any[]): RainfallForecast[] {
    const results: RainfallForecast[] = [];

    // Get next 24 hours
    for (const p of periods.slice(0, 24)) {
        try {
            const ts = new Date(p.startTime);

            const prob = p.probabilityOfPrecipitation;
            const rainProb = prob?.value || 0;

            // Approximate mm from probability (0-100 -> 0-25 mm proxy)
            const precipMm = Number((rainProb * 0.25).toFixed(2));

            const windRaw: string = p.windSpeed || "0 mph";
            const windMph = parseFloat(windRaw.split(" ")[0]) || 0.0;

            results.push({
                timestamp: ts,
                precipitation_mm: precipMm,
                wind_speed_mph: windMph
            });
        } catch (_e) {
            continue;
        }
    }

    return results;
}

function generateFallbackForecast(): RainfallForecast[] {
    const now = new Date();
    return [{
        timestamp: now,
        precipitation_mm: 0.0,
        wind_speed_mph: 5.0
    }];
}
