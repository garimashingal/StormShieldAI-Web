import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { scrapeFloodZones } from '@/server/ingestion/brightdata';

export async function GET() {
    try {
        // Attempt to get from DB first - limit to 200 to prevent browser crash from 70MB+ GeoJSON
        const zones = await prisma.floodZone.findMany({
            take: 200
        });

        if (zones.length > 0) {
            const features = zones.map((z: any) => ({
                type: "Feature",
                properties: z.properties_json ? JSON.parse(z.properties_json) : {},
                geometry: z.geometry_json ? JSON.parse(z.geometry_json) : null
            }));

            return NextResponse.json({
                type: "FeatureCollection",
                features
            });
        }

        // If DB is empty, trigger brightdata scraper
        const geojsonData = await scrapeFloodZones();

        // Populate DB quickly
        if (geojsonData && Array.isArray(geojsonData.features)) {
            for (const feat of geojsonData.features) {
                const props = feat.properties || {};
                const geom = feat.geometry || {};

                const fema_id = String(props.OBJECTID || props.fid || Math.random());
                const zone_code = props.fld_zone || props.FLD_ZONE || "X";

                let risk_level = "Low";
                if (["AE", "A", "VE"].includes(zone_code)) risk_level = "High";
                if (["AO", "AH"].includes(zone_code)) risk_level = "Moderate";

                await prisma.floodZone.upsert({
                    where: { fema_id },
                    update: {},
                    create: {
                        fema_id,
                        zone_code,
                        risk_level,
                        properties_json: JSON.stringify(props),
                        geometry_json: JSON.stringify(geom)
                    }
                });
            }
        }

        return NextResponse.json(geojsonData);

    } catch (error) {
        console.error("Error in flood-zones API:", error);
        return NextResponse.json({ error: "Failed to fetch flood zones" }, { status: 500 });
    }
}
