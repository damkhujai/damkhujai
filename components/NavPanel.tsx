"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, Footprints, Bike, Car, Loader2, Navigation, X } from "lucide-react";
import Bi from "@/components/Bi";
import { directionsUrl, distanceM, formatDistance, type LatLng, type Seller } from "@/lib/sellers";
import { fetchRoute, mapboxEnabled, type RouteInfo, type TravelMode } from "@/lib/mapbox";
import { GeoError, geoMessage, getPosition, type GeoFail } from "@/lib/geo";

const MODES: { id: TravelMode; bn: string; en: string; Icon: typeof Car }[] = [
  { id: "walking", bn: "হেঁটে", en: "Walk", Icon: Footprints },
  { id: "cycling", bn: "সাইকেল", en: "Bike", Icon: Bike },
  { id: "driving", bn: "গাড়ি", en: "Drive", Icon: Car }
];

// Optional official key (Maps Embed API is free). Without it we use the keyless embed URL, which also works.
const GKEY = process.env.NEXT_PUBLIC_GOOGLE_EMBED_KEY || "";
const G_MODE: Record<TravelMode, { key: string; flag: string }> = {
  walking: { key: "walking", flag: "w" },
  cycling: { key: "bicycling", flag: "b" },
  driving: { key: "driving", flag: "d" }
};
function googleDirectionsEmbed(from: LatLng, to: LatLng, mode: TravelMode): string {
  const o = `${from.lat.toFixed(6)},${from.lng.toFixed(6)}`;
  const d = `${to.lat.toFixed(6)},${to.lng.toFixed(6)}`;
  return GKEY
    ? `https://www.google.com/maps/embed/v1/directions?key=${GKEY}&origin=${o}&destination=${d}&mode=${G_MODE[mode].key}`
    : `https://www.google.com/maps?saddr=${o}&daddr=${d}&dirflg=${G_MODE[mode].flag}&output=embed`;
}

const mins = (s: number) => (s < 60 ? "< 1 min" : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);

/**
 * In-app directions: route line on our map, step list, and a live "Start" mode that follows the visitor's GPS,
 * advances the instruction and re-routes when they leave the route. No redirect to Google Maps.
 */
export default function NavPanel({ dest, userPos, onUserPos, onRoute, onFollow, onClose, onPickLocation }: {
  dest: Seller;
  userPos: LatLng | null;
  onUserPos: (p: LatLng, accuracy?: number) => void;
  onRoute: (coords: [number, number][] | null) => void;
  onFollow: (f: boolean) => void;
  onClose: () => void;
  /** Let the visitor tap the map to say where they are (when GPS is unavailable). */
  onPickLocation?: () => void;
}) {
  const [mode, setMode] = useState<TravelMode>("walking");
  const [view, setView] = useState<"ours" | "google">("ours");
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [following, setFollowing] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [arrived, setArrived] = useState(false);
  const [geoFail, setGeoFail] = useState<GeoFail | null>(null);
  const [tries, setTries] = useState(0);
  const posRef = useRef(userPos);
  const lastReroute = useRef(0);
  const hasPos = Boolean(userPos);

  useEffect(() => { posRef.current = userPos; }, [userPos]);

  const load = useCallback(async () => {
    const from = posRef.current;
    if (!from) return;
    lastReroute.current = Date.now();
    setLoading(true); setError("");
    try {
      const r = await fetchRoute(from, dest, mode);
      setRoute(r); setStepIdx(0); setArrived(false);
      onRoute(r.coords);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't get directions.");
      onRoute(null);
    } finally { setLoading(false); }
  }, [dest, mode, onRoute]);

  // 1) Need the visitor's position first (GPS, then a coarser Wi-Fi/network fix).
  useEffect(() => {
    if (userPos) { setGeoFail(null); return; }
    let live = true;
    getPosition()
      .then(({ pos, accuracy }) => { if (live) { setGeoFail(null); onUserPos(pos, accuracy); } })
      .catch((e) => { if (live) setGeoFail(e instanceof GeoError ? e.kind : "unavailable"); });
    return () => { live = false; };
  }, [userPos, onUserPos, tries]);

  // 2) Fetch a route when we have a position, and again if the destination or travel mode changes.
  useEffect(() => { if (hasPos) load(); }, [hasPos, load]);

  // 3) Live mode: watch GPS.
  useEffect(() => {
    if (!following || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => onUserPos({ lat: coords.latitude, lng: coords.longitude }, coords.accuracy),
      () => setError("Lost your GPS signal."),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [following, onUserPos]);

  // 4) Live mode: arrival, next instruction, off-route re-routing.
  useEffect(() => {
    if (!following || !userPos || !route) return;
    if (distanceM(userPos, dest) < 30) { setArrived(true); return; }
    const next = route.steps[stepIdx + 1];
    if (next && distanceM(userPos, next.location) < 25) setStepIdx((i) => i + 1);
    let off = Infinity;
    for (const [lng, lat] of route.coords) off = Math.min(off, distanceM(userPos, { lat, lng }));
    if (off > 80 && Date.now() - lastReroute.current > 15000) load();
  }, [userPos, following, route, stepIdx, dest, load]);

  function start() { setFollowing(true); onFollow(true); }
  function stop() { setFollowing(false); onFollow(false); }
  function close() { stop(); onRoute(null); onClose(); }

  const next = route?.steps[stepIdx + 1];

  return (
    <div className={`nav-panel${view === "google" && !following ? " g" : ""}`} role="region" aria-label="Directions">
      <div className="nav-head">
        <div>
          <strong>{dest.name}</strong>
          {route && !loading && <div className="nav-sum"><b>{mins(route.duration)}</b> · {formatDistance(route.distance)}</div>}
        </div>
        <button type="button" className="icon-btn" aria-label="Close directions" onClick={close}><X size={16} /></button>
      </div>

      {!following && (
        <div className="nav-tabs" role="tablist" aria-label="Directions by">
          <button type="button" role="tab" aria-selected={view === "ours"} className={view === "ours" ? "active" : ""} onClick={() => setView("ours")}><Bi bn="আমাদের ম্যাপ" en="Our map" sep=" · " /></button>
          <button type="button" role="tab" aria-selected={view === "google"} className={view === "google" ? "active" : ""} onClick={() => setView("google")}>Google</button>
        </div>
      )}

      {!following && (
        <div className="nav-modes" role="group" aria-label="Travel mode">
          {MODES.map(({ id, bn, en, Icon }) => (
            <button key={id} type="button" className={mode === id ? "active" : ""} aria-pressed={mode === id} onClick={() => setMode(id)}><Icon size={14} /> <Bi bn={bn} en={en} sep=" " /></button>
          ))}
        </div>
      )}

      {geoFail && !userPos && (
        <div className="geo-help">
          <p><Bi bn={geoMessage(geoFail).bn} en={geoMessage(geoFail).en} stack /></p>
          <div className="card-actions">
            <button type="button" className="detail-link" onClick={() => { setGeoFail(null); setTries((t) => t + 1); }}><Bi bn="আবার চেষ্টা" en="Try again" /></button>
            {onPickLocation && <button type="button" className="detail-link" onClick={onPickLocation}><Bi bn="ম্যাপে আমার লোকেশন বসান" en="Set my location on the map" /></button>}
          </div>
        </div>
      )}
      {!mapboxEnabled() && <p className="auth-msg">Map token missing, in-app directions are off.</p>}
      {loading && <p className="detail-muted"><Loader2 size={14} className="spin" /> <Bi bn="রুট খোঁজা হচ্ছে…" en="Finding the route…" /></p>}
      {error && (
        <p className="auth-msg">{error}{" "}
          <a className="source-link" href={directionsUrl(dest)} target="_blank" rel="noreferrer">Google Maps <ExternalLink size={11} /></a>
        </p>
      )}

      {arrived ? (
        <div className="nav-banner arrived"><Bi bn="আপনি পৌঁছে গেছেন!" en="You have arrived!" /></div>
      ) : following && next ? (
        <div className="nav-banner">
          <span className="nav-dist">{userPos ? formatDistance(distanceM(userPos, next.location)) : ""}</span>
          <span>{next.instruction}</span>
        </div>
      ) : null}

      {view === "google" && !following && userPos && (
        <>
          <iframe
            className="nav-gmap"
            key={googleDirectionsEmbed(userPos, dest, mode)}
            title="Google Maps directions"
            src={googleDirectionsEmbed(userPos, dest, mode)}
            loading="lazy"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
          <p className="detail-muted" style={{ margin: 0 }}><Bi bn="লাইভ নেভিগেশনের জন্য ‘আমাদের ম্যাপ’ ট্যাবে Start চাপুন।" en="For live turn-by-turn, use the “Our map” tab and press Start." stack /></p>
        </>
      )}

      {route && !following && view === "ours" && (
        <ol className="nav-steps">
          {route.steps.map((s, i) => <li key={i}><span>{s.instruction}</span><em>{s.distance >= 10 ? formatDistance(s.distance) : ""}</em></li>)}
        </ol>
      )}

      <div className="card-actions">
        {!following
          ? <button type="button" className="primary-cta" disabled={!route || loading || view === "google"} onClick={start}><Navigation size={14} /> <Bi bn="শুরু করুন" en="Start" /></button>
          : <button type="button" className="detail-link" onClick={stop}><Bi bn="বন্ধ করুন" en="Stop" /></button>}
        <a className="nav-ext" href={directionsUrl(dest)} target="_blank" rel="noreferrer"><Bi bn="গুগল ম্যাপে খুলুন" en="Open in Google Maps" sep=" · " /> <ExternalLink size={11} /></a>
      </div>
    </div>
  );
}
