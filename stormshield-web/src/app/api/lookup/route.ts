import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

function isPointInPolygon(point: [number, number], geometry: any): boolean {
    if (!geometry) return false;

    const [lon, lat] = point;

    const checkPolygon = (ring: [number, number][]) => {
        let inside = false;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const xi = ring[i][0], yi = ring[i][1];
            const xj = ring[j][0], yj = ring[j][1];
            const intersect = ((yi > lat) !== (yj > lat))
                && (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    };

    if (geometry.type === "Polygon") {
        return checkPolygon(geometry.coordinates[0]);
    } else if (geometry.type === "MultiPolygon") {
        return geometry.coordinates.some((poly: any) => checkPolygon(poly[0]));
    }

    return false;
}

export async function POST(req: Request) {
    try {
        const { address: addressRaw } = await req.json();
        if (!addressRaw) return NextResponse.json({ error: "No address provided" }, { status: 400 });

        const address = `${addressRaw}, Montgomery, AL`;

        // 1. Geocode via Nominatim
        const geoResp = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`, {
            headers: { 'User-Agent': 'StormShieldAI/2.0' }
        });

        if (!geoResp.ok) throw new Error("Geocoding service unavailable");
        const results = await geoResp.json();
        if (!results || results.length === 0) {
            return NextResponse.json({ error: "Address not found in Montgomery area" }, { status: 404 });
        }

        const r = results[0];
        const lat = parseFloat(r.lat);
        const lon = parseFloat(r.lon);
        const displayName = r.display_name;

        // 2. Spatial Check (FEMA Zones)
        const zones = await prisma.floodZone.findMany();
        let zoneInfo = { zone_code: "X", risk_level: "Low", name: "Minimal Risk Area" };

        for (const zone of zones) {
            const geom = zone.geometry_json ? JSON.parse(zone.geometry_json) : null;
            if (isPointInPolygon([lon, lat], geom)) {
                zoneInfo = {
                    zone_code: zone.zone_code ?? "Unknown",
                    risk_level: zone.risk_level ?? "Low",
                    name: `Zone ${zone.zone_code ?? "Unknown"}`
                };
                break;
            }
        }

        // 3. Local Weather (Simplistic check for demo)
        // In a real app we'd call Open-Meteo here
        const weatherResp = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=precipitation,weather_code&hourly=precipitation_probability`);
        const weatherData = await weatherResp.json();
        const currentPrecip = weatherData?.current?.precipitation || 0;

        return NextResponse.json({
            address: displayName,
            lat,
            lon,
            fema_zone: zoneInfo,
            weather: {
                local_precip_mm: currentPrecip,
                summary: currentPrecip > 5 ? "Heavy rain" : currentPrecip > 0 ? "Light rain" : "Clear sky"
            }
        });

    } catch (error) {
        console.error("Lookup error:", error);
        return NextResponse.json({ error: "Internal lookup error" }, { status: 500 });
    }
}
