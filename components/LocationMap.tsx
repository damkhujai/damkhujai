"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { LocateFixed, MapPin } from "lucide-react";
import { DHAKA, MAPBOX_STYLE, MAPBOX_TOKEN, mapboxEnabled } from "@/lib/mapbox";
import { directionsUrl, type LatLng } from "@/lib/sellers";

type Status = "idle" | "locating" | "found" | "denied" | "unsupported";
type Place = { id: string; name: string; address: string; lat: number; lng: number };

// `ids` are Mapbox Search Box category ids. Each filter can combine several.
const FILTERS: { label: string; ids: string[] }[] = [
  { label: "My location", ids: [] },
  { label: "Restaurants", ids: ["restaurant"] },
  { label: "Cafes", ids: ["cafe"] },
  { label: "Grocery", ids: ["grocery"] },
  { label: "Electronics", ids: ["electronics_store"] },
  { label: "Mobile shops", ids: ["mobile_phone_shop"] },
  { label: "Pharmacy", ids: ["pharmacy"] },
  { label: "Hospitals", ids: ["hospital"] },
  { label: "ATMs & banks", ids: ["atm", "bank"] }
];

type SearchFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: { mapbox_id?: string; name?: string; full_address?: string; place_formatted?: string; address?: string };
};

async function searchCategory(id: string, near: LatLng, signal: AbortSignal): Promise<Place[]> {
  const url =
    `https://api.mapbox.com/search/searchbox/v1/category/${encodeURIComponent(id)}` +
    `?access_token=${encodeURIComponent(MAPBOX_TOKEN)}&proximity=${near.lng},${near.lat}&limit=25&language=en`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const data = (await res.json()) as { features?: SearchFeature[] };
  const out: Place[] = [];
  for (const f of data.features ?? []) {
    const c = f.geometry?.coordinates;
    if (!c) continue;
    out.push({
      id: f.properties?.mapbox_id ?? `${id}-${c[0]}-${c[1]}`,
      name: f.properties?.name ?? "Place",
      address: f.properties?.full_address ?? f.properties?.address ?? f.properties?.place_formatted ?? "",
      lng: c[0],
      lat: c[1]
    });
  }
  return out;
}

function placePopup(p: Place): HTMLElement {
  const root = document.createElement("div");
  root.className = "sm-popup";
  const title = document.createElement("strong");
  title.textContent = p.name;
  root.appendChild(title);
  if (p.address) {
    const line = document.createElement("p");
    line.textContent = p.address;
    root.appendChild(line);
  }
  const a = document.createElement("a");
  a.href = directionsUrl(p);
  a.target = "_blank";
  a.rel = "noreferrer";
  a.textContent = "Get directions ↗";
  root.appendChild(a);
  return root;
}

export default function LocationMap({ onLocationFound }: { onLocationFound?: (text: string) => void }) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const meRef = useRef<mapboxgl.Marker | null>(null);
  const placeMarkers = useRef<mapboxgl.Marker[]>([]);
  const [coords, setCoords] = useState<LatLng>(DHAKA);
  const [status, setStatus] = useState<Status>("idle");
  const [filter, setFilter] = useState(0);
  const [places, setPlaces] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const enabled = mapboxEnabled();

  const locate = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("unsupported");
      return;
    }
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        setCoords({ lat: c.latitude, lng: c.longitude });
        setStatus("found");
        onLocationFound?.(`${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}`);
      },
      () => setStatus("denied"),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  }, [onLocationFound]);

  // Always try the visitor's current location as soon as the map appears.
  useEffect(() => {
    locate();
  }, [locate]);

  // Create the map once.
  useEffect(() => {
    if (!enabled || !elRef.current) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    let loaded = false;
    const map = new mapboxgl.Map({ container: elRef.current, style: MAPBOX_STYLE, center: [DHAKA.lng, DHAKA.lat], zoom: 12 });
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
    map.on("load", () => {
      loaded = true;
      setReady(true);
    });
    map.on("error", (e) => {
      if (!loaded) setError(e.error?.message || "Could not load the map. Check the Mapbox token.");
    });
    mapRef.current = map;
    const markers = placeMarkers.current;
    return () => {
      markers.forEach((m) => m.remove());
      markers.length = 0;
      meRef.current?.remove();
      meRef.current = null;
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, [enabled]);

  // Centre on the visitor and show the "you are here" dot.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.easeTo({ center: [coords.lng, coords.lat], zoom: FILTERS[filter].ids.length ? 14 : 15 });
    meRef.current?.remove();
    meRef.current = null;
    if (status === "found") {
      const me = document.createElement("span");
      me.className = "sm-me";
      me.title = "You are here";
      meRef.current = new mapboxgl.Marker({ element: me }).setLngLat([coords.lng, coords.lat]).addTo(map);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coords, status, ready]);

  // Look up nearby places for the chosen filter.
  useEffect(() => {
    const ids = FILTERS[filter].ids;
    if (!enabled || !ids.length) {
      setPlaces([]);
      setSearched(false);
      return;
    }
    const ctrl = new AbortController();
    setSearching(true);
    Promise.all(ids.map((id) => searchCategory(id, coords, ctrl.signal).catch(() => [] as Place[])))
      .then((lists) => {
        if (ctrl.signal.aborted) return;
        const seen = new Set<string>();
        setPlaces(lists.flat().filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true))));
        setSearched(true);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setSearching(false);
      });
    return () => ctrl.abort();
  }, [filter, coords, enabled]);

  // Draw the result pins.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    placeMarkers.current.forEach((m) => m.remove());
    placeMarkers.current = [];
    for (const p of places) {
      const marker = new mapboxgl.Marker({ color: "#39ff9a" })
        .setLngLat([p.lng, p.lat])
        .setPopup(new mapboxgl.Popup({ offset: 24, maxWidth: "240px" }).setDOMContent(placePopup(p)))
        .addTo(map);
      placeMarkers.current.push(marker);
    }
    if (places.length) {
      const bounds = new mapboxgl.LngLatBounds([coords.lng, coords.lat], [coords.lng, coords.lat]);
      places.forEach((p) => bounds.extend([p.lng, p.lat]));
      map.fitBounds(bounds, { padding: 40, maxZoom: 16, duration: 500 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, ready]);

  const note =
    status === "locating"
      ? "Finding your location… please allow access in the browser prompt."
      : status === "found"
        ? "Showing your current location."
        : status === "denied"
          ? "Location access is blocked, so the map is centred on Dhaka. Allow location for this site in your browser settings, then press “Use my location”."
          : status === "unsupported"
            ? "Your browser does not support location access. Showing Dhaka."
            : "Showing Dhaka. Press “Use my location” to centre the map on you.";

  const resultNote = searching
    ? "Searching nearby…"
    : searched && places.length === 0
      ? "No places found nearby for this filter. Map data for shops can be limited in some areas."
      : searched
        ? `${places.length} ${places.length === 1 ? "place" : "places"} found nearby.`
        : "";

  return (
    <section className="location-map" aria-label="Map of places near you">
      <div className="location-map-head">
        <div>
          <span className="location-map-title">
            <MapPin size={15} /> Explore near you
          </span>
          <p className={status === "denied" ? "location-map-note warn" : "location-map-note"}>{note}</p>
        </div>
        <button type="button" className="location-map-locate" onClick={locate} disabled={status === "locating"}>
          <LocateFixed size={15} /> {status === "locating" ? "Locating…" : "Use my location"}
        </button>
      </div>

      <div className="location-map-filters" role="group" aria-label="Map filter">
        {FILTERS.map((f, i) => (
          <button key={f.label} type="button" className={i === filter ? "active" : ""} aria-pressed={i === filter} onClick={() => setFilter(i)}>
            {f.label}
          </button>
        ))}
      </div>

      <div className="location-map-frame">
        {!enabled ? (
          <div className="lm-map lm-map-msg">
            Map not set up yet. Add <code>NEXT_PUBLIC_MAPBOX_TOKEN</code> in Vercel and redeploy.
          </div>
        ) : error ? (
          <div className="lm-map lm-map-msg">{error}</div>
        ) : (
          <div ref={elRef} className="lm-map" role="application" aria-label="Map" />
        )}
      </div>

      {resultNote && <p className="location-map-note" aria-live="polite">{resultNote}</p>}
    </section>
  );
}
