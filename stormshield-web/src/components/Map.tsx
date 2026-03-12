'use client';

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, GeoJSON, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Helper component to recenter map when highlightPoint changes
function MapRecenter({ point }: { point?: { lat: number, lon: number } }) {
    const map = useMap();
    useEffect(() => {
        if (point) {
            map.setView([point.lat, point.lon], 15, {
                animate: true
            });
        }
    }, [point, map]);
    return null;
}

// Fix for default marker icons in Next.js + Leaflet
const iconDefault = L.icon({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

// Montgomery, AL Coordinates
const MONTGOMERY_CENTER: [number, number] = [32.3792, -86.3077];

export default function Map({
    geoJsonData,
    sensorData,
    activeThreat,
    theme = 'light',
    highlightPoint
}: {
    geoJsonData?: any,
    sensorData?: any,
    activeThreat?: string,
    theme?: 'light' | 'dark',
    highlightPoint?: { lat: number, lon: number, address: string }
}) {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) return <div className="h-full min-h-[400px] w-full bg-slate-100 animate-pulse rounded-2xl" />;

    const getStyle = (feature: any) => {
        const risk = feature?.properties?.risk_level || 'Low';

        // Red-based dynamic styling for high visibility
        let color = '#f87171'; // Light Red (Default/Low)
        let fillOpacity = 0.3;

        if (risk === 'High') {
            color = '#dc2626'; // Deep Red
            fillOpacity = activeThreat === 'RED' ? 0.7 : 0.5;
        } else if (risk === 'Moderate') {
            color = '#ef4444'; // Standard Red
            fillOpacity = activeThreat === 'YELLOW' ? 0.6 : 0.4;
        }

        return {
            fillColor: color,
            weight: 1.5,
            opacity: 0.9,
            color: color,
            fillOpacity: fillOpacity
        };
    };

    return (
        <div className="relative h-full min-h-[400px] w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-[0_4px_20px_rgba(0,0,0,0.1)] bg-white">
            <MapContainer
                center={MONTGOMERY_CENTER}
                zoom={12}
                scrollWheelZoom={false}
                style={{ height: '100%', width: '100%' }}
                className="z-0"
            >
                <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                />
                <MapRecenter point={highlightPoint} />

                {geoJsonData && geoJsonData.features && (
                    <GeoJSON
                        data={geoJsonData}
                        style={getStyle}
                        onEachFeature={(feature, layer) => {
                            if (feature.properties) {
                                layer.bindPopup(`
                      <b>Zone:</b> ${feature.properties.zone_code || 'Unknown'}<br/>
                      <b>Risk:</b> ${feature.properties.risk_level || 'Unknown'}
                    `);
                            }
                        }}
                    />
                )}

                {/* Example River Gauge Marker */}
                <Marker position={[32.385, -86.315]} icon={iconDefault}>
                    <Popup>
                        <div className="font-sans">
                            <h3 className="font-bold border-b pb-1 mb-1">Alabama River Gauge</h3>
                            <div><b>Level:</b> {sensorData?.water_level_ft?.toFixed(2) || '--'} ft</div>
                            <div><b>Flow:</b> {sensorData?.discharge_cfs?.toFixed(0) || '--'} cfs</div>
                        </div>
                    </Popup>
                </Marker>

                {highlightPoint && (
                    <Marker position={[highlightPoint.lat, highlightPoint.lon]} icon={iconDefault}>
                        <Popup>
                            <div className="font-sans">
                                <h3 className="font-bold border-b pb-1 mb-1 text-blue-500">Searched Location</h3>
                                <div className="text-xs">{highlightPoint.address}</div>
                            </div>
                        </Popup>
                    </Marker>
                )}

            </MapContainer>

            {/* Map Overlay Badge - Always light for contrast with map */}
            <div className="absolute top-4 left-4 z-[400] backdrop-blur border p-2 rounded-lg text-xs pointer-events-none bg-white/90 border-slate-200 text-slate-700 shadow-sm">
                Live flood inundation zones mapped from FEMA ArcGIS
            </div>
        </div>
    );
}
