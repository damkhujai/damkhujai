import type { LatLng } from "@/lib/sellers";

// Mapbox public token (starts with "pk."). Set it in Vercel as NEXT_PUBLIC_MAPBOX_TOKEN.
// Public tokens are meant for browser code; restrict it to your site's URL in the Mapbox dashboard.
export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";

// Optional: any Mapbox style URL, e.g. mapbox://styles/mapbox/light-v11 or dark-v11 or satellite-streets-v12.
export const MAPBOX_STYLE = process.env.NEXT_PUBLIC_MAPBOX_STYLE || "mapbox://styles/mapbox/streets-v12";

export const mapboxEnabled = () => Boolean(MAPBOX_TOKEN);

export const DHAKA: LatLng = { lat: 23.8103, lng: 90.4125 };

/** A GeoJSON polygon approximating a circle (used for the GPS accuracy ring). */
export function accuracyCircle(center: LatLng, radiusM: number, steps = 64) {
  const dLat = radiusM / 111320;
  const dLng = radiusM / (111320 * Math.cos((center.lat * Math.PI) / 180));
  const ring: number[][] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (2 * Math.PI * i) / steps;
    ring.push([center.lng + dLng * Math.cos(a), center.lat + dLat * Math.sin(a)]);
  }
  return { type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [ring] } };
}

export const EMPTY_FC = { type: "FeatureCollection" as const, features: [] };
