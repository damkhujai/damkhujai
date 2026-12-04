"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed } from "lucide-react";
import { GOOGLE_MAP_ID, googleMapsEnabled, loadGoogleMaps } from "@/lib/googleMaps";
import type { LatLng } from "@/lib/sellers";

const DHAKA: LatLng = { lat: 23.8103, lng: 90.4125 };

type Props = { value: LatLng | null; onChange: (pos: LatLng) => void };
type Geo = "idle" | "locating" | "found" | "denied" | "error";

function toLiteral(p: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined): LatLng | null {
  if (!p) return null;
  return typeof p.lat === "function" ? { lat: p.lat(), lng: (p as google.maps.LatLng).lng() } : { lat: p.lat as number, lng: (p as google.maps.LatLngLiteral).lng };
}

/**
 * Google map where the seller taps/clicks to drop the shop pin, or drags the pin.
 * On open it asks for the seller's current location and drops the pin there.
 */
export default function LocationPicker({ value, onChange }: Props) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const onChangeRef = useRef(onChange);
  const valueRef = useRef(value);
  const [ready, setReady] = useState(false);
  const [geo, setGeo] = useState<Geo>("idle");
  const [error, setError] = useState("");
  const enabled = googleMapsEnabled();

  useEffect(() => {
    onChangeRef.current = onChange;
    valueRef.current = value;
  }, [onChange, value]);

  const place = useCallback((pos: LatLng, zoom?: number) => {
    const map = mapRef.current;
    if (!map) return;
    if (markerRef.current) markerRef.current.position = pos;
    map.panTo(pos);
    if (zoom && (map.getZoom() ?? 0) < zoom) map.setZoom(zoom);
  }, []);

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
    if (!enabled) return;
    let cancelled = false;
    (async () => {
      try {
        await loadGoogleMaps();
        const { Map } = (await google.maps.importLibrary("maps")) as google.maps.MapsLibrary;
        const { AdvancedMarkerElement } = (await google.maps.importLibrary("marker")) as google.maps.MarkerLibrary;
        if (cancelled || !elRef.current) return;
        const start = valueRef.current;
        const map = new Map(elRef.current, {
          center: start ?? DHAKA,
          zoom: start ? 17 : 12,
          mapId: GOOGLE_MAP_ID,
          gestureHandling: "greedy",
          streetViewControl: false,
          fullscreenControl: true,
          mapTypeControl: true
        });
        const marker = new AdvancedMarkerElement({ map, position: start ?? null, gmpDraggable: true, title: "Drag me to your shop" });
        map.addListener("click", (e: google.maps.MapMouseEvent) => {
          const pos = toLiteral(e.latLng);
          if (!pos) return;
          marker.position = pos;
          onChangeRef.current(pos);
        });
        marker.addListener("dragend", () => {
          const pos = toLiteral(marker.position);
          if (pos) onChangeRef.current(pos);
        });
        mapRef.current = map;
        markerRef.current = marker;
        setReady(true);
        // Always try the current location first (unless a pin is already set).
        if (!start) locate();
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load Google Maps.");
      }
    })();
    return () => {
      cancelled = true;
      if (markerRef.current) markerRef.current.map = null;
      markerRef.current = null;
      mapRef.current = null;
    };
  }, [enabled, locate]);

  // Keep the pin in sync if the value is changed from outside (e.g. typed coordinates).
  useEffect(() => {
    if (!ready || !value || !markerRef.current) return;
    const cur = toLiteral(markerRef.current.position);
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
          Google Maps isn’t set up yet (add <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code>). Until then, use your current location or type the coordinates.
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
        {!ready && !error && <div className="sm-map-loading" style={{ position: "absolute", inset: 0 }}>Loading map…</div>}
        {error && <div className="sm-map-loading" style={{ position: "absolute", inset: 0, padding: 16, textAlign: "center" }}>{error}</div>}
      </div>
      <button type="button" className="sm-locate" onClick={locate} disabled={geo === "locating" || !ready}>
        {geo === "locating" ? <Loader2 size={14} className="spin" /> : <LocateFixed size={14} />} Use my current location
      </button>
      <p className={geo === "denied" || geo === "error" ? "detail-muted sm-note warn" : "detail-muted"}>{note}</p>
      {value && Number.isFinite(value.lat) && Number.isFinite(value.lng) && (
        <p className="detail-muted">Pin: {value.lat.toFixed(6)}, {value.lng.toFixed(6)}</p>
      )}
    </div>
  );
}
