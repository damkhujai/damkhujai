"use client";

import { genericPinSvg, pinSvg } from "@/components/SubIcon";
import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { directionsUrl, distanceM, formatDistance, priceSign, type LatLng, type Seller } from "@/lib/sellers";
import { EMPTY_FC, MAPBOX_STYLE, MAPBOX_TOKEN, accuracyCircle, mapboxEnabled } from "@/lib/mapbox";

type Props = {
  sellers: Seller[];
  color: string;
  /** Optional per-seller pin colour (used when several categories are shown together). */
  colorOf?: (s: Seller) => string;
  /** Where Mapbox's zoom/fullscreen buttons sit. Defaults to top-right. */
  controlPos?: "top-right" | "bottom-right";
  userPos: LatLng | null;
  accuracy?: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Called when the visitor taps "See reviews" in a shop popup. */
  onReview?: (id: string) => void;
  /** Start in-app directions to this seller (replaces the Google Maps link). */
  onNavigate?: (id: string) => void;
  /** Route line to draw (lng/lat pairs), or null. */
  route?: [number, number][] | null;
  /** Live mode: keep the map centred on the visitor. */
  follow?: boolean;
  /** True while directions are open, so the map stops re-fitting and re-centring on its own. */
  navigating?: boolean;
  /** Manual location: while true, tapping the map calls onPick with that spot. */
  picking?: boolean;
  onPick?: (p: LatLng) => void;
};

// Wrapper keeps Mapbox's own positioning transform separate from the rotated pin shape.
function pinEl(color: string, rating?: number, count?: number, sub?: string): { wrap: HTMLElement; pin: HTMLElement } {
  const wrap = document.createElement("div");
  wrap.className = "sm-pin-wrap";
  wrap.style.width = "30px";
  wrap.style.height = "38px";
  wrap.style.cursor = "pointer";
  const pin = document.createElement("span");
  const art = sub ? pinSvg(sub) : genericPinSvg(color);
  if (art) {
    // Vendor-type artwork (static markup from lib/subtypes.ts).
    wrap.style.width = "36px";
    wrap.style.height = "39px";
    pin.className = "sm-pin-art";
    pin.innerHTML = art;
  } else {
    pin.className = "sm-pin";
    pin.style.setProperty("--c", color);
  }
  wrap.appendChild(pin);
  // Stores with reviews show their average rating above the pin.
  if (rating && count) {
    const badge = document.createElement("span");
    badge.className = "sm-rate";
    badge.textContent = `★ ${rating.toFixed(1)}`;
    wrap.appendChild(badge);
  }
  return { wrap, pin };
}

// Built with DOM nodes (not HTML strings) so seller text can never inject markup.
function popupContent(s: Seller, userPos: LatLng | null, onReview?: () => void, onNavigate?: () => void): HTMLElement {
  const root = document.createElement("div");
  root.className = "sm-popup";
  const title = document.createElement("strong");
  title.textContent = s.name;
  root.appendChild(title);
  const line = (text?: string) => {
    if (!text) return;
    const p = document.createElement("p");
    p.textContent = text;
    root.appendChild(p);
  };
  {
    const r = document.createElement("p");
    r.className = "sm-popup-rate";
    r.textContent = s.reviewCount && s.rating ? `★ ${s.rating.toFixed(1)} (${s.reviewCount}) · রেটিং · Rating` : "রেটিং নেই · No ratings yet";
    root.appendChild(r);
  }
  line([s.area, s.address].filter(Boolean).join(" · "));
  line(s.description);
  line(s.price ? `দাম · Price: ৳${s.price}/-` : undefined);
  line(!s.price && priceSign(s.priceLevel) ? `দাম · Price: ${priceSign(s.priceLevel)}` : undefined);
  line(s.hours ? `সময় · Hours: ${s.hours}` : undefined);
  line(s.phone ? `ফোন · Phone: ${s.phone}` : undefined);
  if (userPos) line(`আপনার থেকে ${formatDistance(distanceM(userPos, s))} · from you`);
  if (onNavigate) {
    const go = document.createElement("button");
    go.type = "button";
    go.className = "sm-popup-btn";
    go.textContent = "এখান থেকে যান · Navigate here";
    go.addEventListener("click", onNavigate);
    root.appendChild(go);
  } else {
    const a = document.createElement("a");
    a.href = directionsUrl(s);
    a.target = "_blank";
    a.rel = "noreferrer";
    a.textContent = "দিকনির্দেশ · Directions ↗";
    root.appendChild(a);
  }
  if (onReview) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sm-popup-btn";
    b.textContent = "রিভিউ দেখুন · See reviews";
    b.addEventListener("click", onReview);
    root.appendChild(b);
  }
  return root;
}

export default function SellerMap({ sellers, color, colorOf, controlPos = "top-right", userPos, accuracy, selectedId, onSelect, onReview, onNavigate, route, follow, navigating, picking, onPick }: Props) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const popupRef = useRef<mapboxgl.Popup | null>(null);
  const markers = useRef<Map<string, { marker: mapboxgl.Marker; pin: HTMLElement; seller: Seller }>>(new Map());
  const userMarker = useRef<mapboxgl.Marker | null>(null);
  const onSelectRef = useRef(onSelect);
  const onReviewRef = useRef(onReview);
  const onNavigateRef = useRef(onNavigate);
  const pickingRef = useRef(picking);
  const onPickRef = useRef(onPick);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const enabled = mapboxEnabled();

  useEffect(() => {
    onSelectRef.current = onSelect;
    onReviewRef.current = onReview;
    onNavigateRef.current = onNavigate;
    onPickRef.current = onPick;
  }, [onSelect, onReview, onNavigate, onPick]);

  useEffect(() => {
    pickingRef.current = picking;
    const canvas = mapRef.current?.getCanvas();
    if (canvas) canvas.style.cursor = picking ? "crosshair" : "";
  }, [picking, ready]);

  // Create the map once.
  useEffect(() => {
    if (!enabled || !elRef.current || mapRef.current) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    const markerStore = markers.current;
    let loaded = false;
    const map = new mapboxgl.Map({
      container: elRef.current,
      style: MAPBOX_STYLE,
      // First the whole of Bangladesh; the map zooms into the visitor's location once it is found (see below).
      center: [90.35, 23.7],
      zoom: window.innerWidth < 700 ? 5.4 : 6.2
    });
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), controlPos);
    map.addControl(new mapboxgl.FullscreenControl(), controlPos);
    popupRef.current = new mapboxgl.Popup({ maxWidth: "260px", offset: [0, -36] });
    map.on("click", (e) => { if (pickingRef.current) onPickRef.current?.({ lat: e.lngLat.lat, lng: e.lngLat.lng }); });
    map.on("load", () => {
      loaded = true;
      map.addSource("accuracy", { type: "geojson", data: EMPTY_FC });
      map.addLayer({ id: "accuracy-fill", type: "fill", source: "accuracy", paint: { "fill-color": "#3b82f6", "fill-opacity": 0.12 } });
      map.addLayer({ id: "accuracy-line", type: "line", source: "accuracy", paint: { "line-color": "#3b82f6", "line-width": 1 } });
      map.addSource("route", { type: "geojson", data: EMPTY_FC });
      map.addLayer({ id: "route-casing", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#0b3d91", "line-width": 9, "line-opacity": 0.55 } });
      map.addLayer({ id: "route-line", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#3b82f6", "line-width": 5 } });
      setReady(true);
    });
    // Before the map has loaded, an error almost always means a bad token or style URL.
    map.on("error", (e) => {
      if (!loaded) setError(e.error?.message || "Could not load the map. Check the Mapbox token.");
    });
    mapRef.current = map;
    return () => {
      popupRef.current?.remove();
      popupRef.current = null;
      markerStore.forEach(({ marker }) => marker.remove());
      markerStore.clear();
      userMarker.current?.remove();
      userMarker.current = null;
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, [enabled, controlPos]);

  // Seller pins for the current (already category-filtered) list, then fit the view.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    markers.current.forEach(({ marker }) => marker.remove());
    markers.current.clear();
    popupRef.current?.remove();

    for (const s of sellers) {
      const { wrap, pin } = pinEl(colorOf ? colorOf(s) : color, s.rating, s.reviewCount, s.sub);
      wrap.title = s.name;
      wrap.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onSelectRef.current(s.id);
      });
      const marker = new mapboxgl.Marker({ element: wrap, anchor: "bottom", offset: [0, 2] }).setLngLat([s.lng, s.lat]).addTo(map);
      markers.current.set(s.id, { marker, pin, seller: s });
    }

    if (navigating) return; // directions are open: keep the route in view
    // A short list (e.g. the demo product search) is framed on its own; otherwise the view stays where it is (all of Bangladesh, or the visitor's area).
    if (sellers.length > 0 && sellers.length <= 10) {
      const bounds = new mapboxgl.LngLatBounds([sellers[0].lng, sellers[0].lat], [sellers[0].lng, sellers[0].lat]);
      sellers.forEach((s) => bounds.extend([s.lng, s.lat]));
      map.fitBounds(bounds, { padding: 70, maxZoom: 14, duration: 1200 });
    }
  }, [sellers, color, colorOf, ready, navigating]);

  // Once the visitor's location is found, zoom in from the country view to it.
  const sellersCount = useRef(0);
  useEffect(() => { sellersCount.current = sellers.length; }, [sellers]);
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !userPos || navigating) return;
    if (sellersCount.current > 0 && sellersCount.current <= 10) return; // demo search keeps its own framing
    map.flyTo({ center: [userPos.lng, userPos.lat], zoom: 14, duration: 2800, essential: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPos, ready]);

  // "You are here" marker + accuracy circle.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    userMarker.current?.remove();
    userMarker.current = null;
    const src = map.getSource("accuracy") as mapboxgl.GeoJSONSource | undefined;
    if (!userPos) {
      src?.setData(EMPTY_FC);
      return;
    }
    src?.setData(accuracy && accuracy > 0 && accuracy < 3000 ? accuracyCircle(userPos, accuracy) : EMPTY_FC);
    const me = document.createElement("span");
    me.className = "sm-me";
    me.title = "You are here";
    userMarker.current = new mapboxgl.Marker({ element: me }).setLngLat([userPos.lng, userPos.lat]).addTo(map);
  }, [userPos, accuracy, ready]);

  // Highlight + open the selected seller.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    markers.current.forEach(({ pin }, id) => pin.classList.toggle("active", id === selectedId));
    if (navigating) { popupRef.current?.remove(); return; }
    if (!selectedId) return;
    const entry = markers.current.get(selectedId);
    if (!entry) return;
    const { seller } = entry;
    map.flyTo({ center: [seller.lng, seller.lat], zoom: Math.max(map.getZoom(), 16), duration: 600 });
    popupRef.current?.setLngLat([seller.lng, seller.lat]).setDOMContent(popupContent(seller, userPos, onReviewRef.current ? () => onReviewRef.current?.(seller.id) : undefined, onNavigateRef.current ? () => onNavigateRef.current?.(seller.id) : undefined)).addTo(map);
  }, [selectedId, color, sellers, userPos, ready, navigating]);

  // Draw the route and frame it.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const src = map.getSource("route") as mapboxgl.GeoJSONSource | undefined;
    src?.setData(route && route.length > 1 ? { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: route } } : EMPTY_FC);
    if (route && route.length > 1) {
      const b = new mapboxgl.LngLatBounds(route[0], route[0]);
      route.forEach((p) => b.extend(p));
      map.fitBounds(b, { padding: { top: 90, bottom: 260, left: 50, right: 50 }, maxZoom: 17, duration: 600 });
    }
  }, [route, ready]);

  // Live mode: keep the visitor in the middle of the map.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !follow || !userPos) return;
    map.easeTo({ center: [userPos.lng, userPos.lat], zoom: 17, duration: 700 });
  }, [follow, userPos, ready]);

  if (!enabled) {
    return (
      <div className="sm-map sm-map-loading" style={{ padding: 20, textAlign: "center" }}>
        ম্যাপ এখনো সেট-আপ হয়নি · Map not set up yet. Add <code>NEXT_PUBLIC_MAPBOX_TOKEN</code> in Vercel and redeploy.
      </div>
    );
  }
  if (error) return <div className="sm-map sm-map-loading" style={{ padding: 20, textAlign: "center" }}>{error}</div>;
  return (
    <div className="sm-map" style={{ position: "relative" }}>
      <div ref={elRef} style={{ position: "absolute", inset: 0 }} role="application" aria-label="Seller map" />
      {!ready && <div className="sm-map-loading" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>ম্যাপ লোড হচ্ছে… · Loading map…</div>}
    </div>
  );
}
