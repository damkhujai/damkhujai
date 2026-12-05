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

// ---------- In-app navigation (Mapbox Directions API) ----------
export type TravelMode = "walking" | "cycling" | "driving";
export type RouteStep = { instruction: string; distance: number; location: LatLng };
export type RouteInfo = { coords: [number, number][]; distance: number; duration: number; steps: RouteStep[] };

/** Route from `from` to `to`. Uses the same public Mapbox token as the map. Throws a readable Error on failure. */
export async function fetchRoute(from: LatLng, to: LatLng, mode: TravelMode, signal?: AbortSignal): Promise<RouteInfo> {
  if (!MAPBOX_TOKEN) throw new Error("Mapbox token is missing.");
  const path = `${from.lng},${from.lat};${to.lng},${to.lat}`;
  const url = `https://api.mapbox.com/directions/v5/mapbox/${mode}/${path}?geometries=geojson&overview=full&steps=true&language=en&access_token=${MAPBOX_TOKEN}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(res.status === 401 ? "Mapbox token rejected." : "Couldn't get directions right now.");
  const data = await res.json();
  const r = data.routes?.[0];
  if (!r) throw new Error("No route found for this travel mode.");
  type RawStep = { distance: number; maneuver: { instruction: string; location: [number, number] } };
  return {
    coords: r.geometry.coordinates as [number, number][],
    distance: r.distance,
    duration: r.duration,
    steps: ((r.legs?.[0]?.steps as RawStep[]) || []).map((s) => ({
      instruction: s.maneuver.instruction,
      distance: s.distance,
      location: { lat: s.maneuver.location[1], lng: s.maneuver.location[0] }
    }))
  };
}
