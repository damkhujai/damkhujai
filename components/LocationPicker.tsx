"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Loader2, LocateFixed } from "lucide-react";
import { DHAKA, MAPBOX_STYLE, MAPBOX_TOKEN, mapboxEnabled } from "@/lib/mapbox";
import type { LatLng } from "@/lib/sellers";

type Props = { value: LatLng | null; onChange: (pos: LatLng) => void };
type Geo = "idle" | "locating" | "found" | "denied" | "error";

const valid = (p: LatLng | null | undefined): p is LatLng => !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng);

/**
 * Mapbox map where the seller taps/clicks to drop the shop pin, or drags the pin.
 * On open it asks for the seller's current location and drops the pin there.
 */
export default function LocationPicker({ value, onChange }: Props) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markerRef = useRef<mapboxgl.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const valueRef = useRef(value);
  const [ready, setReady] = useState(false);
  const [geo, setGeo] = useState<Geo>("idle");
  const [error, setError] = useState("");
  const enabled = mapboxEnabled();

  useEffect(() => {
    onChangeRef.current = onChange;
    valueRef.current = value;
  }, [onChange, value]);

  const setMarker = useCallback((pos: LatLng) => {
    const map = mapRef.current;
    if (!map) return;
    if (!markerRef.current) {
      const m = new mapboxgl.Marker({ draggable: true, color: "#0a7a3e" }).setLngLat([pos.lng, pos.lat]).addTo(map);
      m.on("dragend", () => {
        const p = m.getLngLat();
        onChangeRef.current({ lat: p.lat, lng: p.lng });
      });
      markerRef.current = m;
    } else {
      markerRef.current.setLngLat([pos.lng, pos.lat]);
    }
  }, []);

  const place = useCallback(
    (pos: LatLng, zoom?: number) => {
      const map = mapRef.current;
      if (!map) return;
      setMarker(pos);
      map.easeTo({ center: [pos.lng, pos.lat], zoom: zoom ? Math.max(map.getZoom(), zoom) : map.getZoom() });
    },
    [setMarker]
  );

  const locate = useCallback(() => {
    if (!navigator.geolocation) return setGeo("error");
    setGeo("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const pos = { lat: coords.latitude, lng: coords.longitude };
        setGeo("found");
        onChangeRef.current(pos);
        place(pos, 17);
      },
      (err) => setGeo(err.code === err.PERMISSION_DENIED ? "denied" : "error"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, [place]);

  // Build the map once.
  useEffect(() => {
    if (!enabled || !elRef.current) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    let loaded = false;
    const start = valid(valueRef.current) ? valueRef.current : null;
    const map = new mapboxgl.Map({
      container: elRef.current,
      style: MAPBOX_STYLE,
      center: [(start ?? DHAKA).lng, (start ?? DHAKA).lat],
      zoom: start ? 17 : 12
    });
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new mapboxgl.FullscreenControl(), "top-right");
    map.on("click", (e) => {
      const pos = { lat: e.lngLat.lat, lng: e.lngLat.lng };
      setMarker(pos);
      onChangeRef.current(pos);
    });
    map.on("load", () => {
      loaded = true;
      setReady(true);
    });
    map.on("error", (e) => {
      if (!loaded) setError(e.error?.message || "Could not load the map. Check the Mapbox token.");
    });
    mapRef.current = map;
    if (start) setMarker(start);
    // Always try the current location first (unless a pin is already set).
    else locate();
    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, [enabled, locate, setMarker]);

  // Keep the pin in sync if the value is changed from outside (e.g. typed coordinates).
  useEffect(() => {
    if (!ready || !valid(value)) return;
    const cur = markerRef.current?.getLngLat();
    if (!cur || Math.abs(cur.lat - value.lat) > 1e-7 || Math.abs(cur.lng - value.lng) > 1e-7) place(value);
  }, [value, ready, place]);

  const note =
    geo === "locating" ? "Finding your current location… allow access in the browser prompt."
    : geo === "found" ? "Pin placed at your current location. Drag it or tap the map to adjust."
    : geo === "denied" ? "Location is blocked, so tap the map to place the pin (or allow location for this site and press the button)."
    : geo === "error" ? "Couldn't get your location. Tap the map to place the pin."
    : "Tap the map to drop the pin on your shop, or drag the pin.";

  if (!enabled) {
    return (
      <div className="picker-fallback">
        <p className="detail-muted">
          The map isn’t set up yet (add <code>NEXT_PUBLIC_MAPBOX_TOKEN</code>). Until then, use your current location or type the coordinates.
        </p>
        <button type="button" className="sm-locate" onClick={() => { setGeo("locating"); navigator.geolocation?.getCurrentPosition(({ coords }) => { setGeo("found"); onChange({ lat: coords.latitude, lng: coords.longitude }); }, () => setGeo("denied"), { enableHighAccuracy: true, timeout: 15000 }); }}>
          <LocateFixed size={14} /> Use my current location
        </button>
        <div className="row2">
          <label>Latitude *<input inputMode="decimal" value={value?.lat ?? ""} onChange={(e) => onChange({ lat: Number(e.target.value), lng: value?.lng ?? NaN })} placeholder="23.7808" /></label>
          <label>Longitude *<input inputMode="decimal" value={value?.lng ?? ""} onChange={(e) => onChange({ lat: value?.lat ?? NaN, lng: Number(e.target.value) })} placeholder="90.4167" /></label>
        </div>
      </div>
    );
  }

  return (
    <div className="picker">
      <div className="picker-map" style={{ position: "relative" }}>
        <div ref={elRef} style={{ position: "absolute", inset: 0 }} role="application" aria-label="Pick shop location on the map" />
        {!ready && !error && <div className="sm-map-loading" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>Loading map…</div>}
        {error && <div className="sm-map-loading" style={{ position: "absolute", inset: 0, padding: 16, textAlign: "center" }}>{error}</div>}
      </div>
      <button type="button" className="sm-locate" onClick={locate} disabled={geo === "locating" || !ready}>
        {geo === "locating" ? <Loader2 size={14} className="spin" /> : <LocateFixed size={14} />} Use my current location
      </button>
      <p className={geo === "denied" || geo === "error" ? "detail-muted sm-note warn" : "detail-muted"}>{note}</p>
      {valid(value) && <p className="detail-muted">Pin: {value.lat.toFixed(6)}, {value.lng.toFixed(6)}</p>}
    </div>
  );
}
