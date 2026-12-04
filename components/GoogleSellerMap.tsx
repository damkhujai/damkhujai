"use client";

import { useEffect, useRef, useState } from "react";
import { GOOGLE_MAP_ID, loadGoogleMaps } from "@/lib/googleMaps";
import { directionsUrl, distanceM, formatDistance, type LatLng, type Seller } from "@/lib/sellers";

const DHAKA = { lat: 23.8103, lng: 90.4125 };

type Props = {
  sellers: Seller[];
  color: string;
  userPos: LatLng | null;
  accuracy?: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

function pinEl(color: string, active: boolean): HTMLElement {
  const el = document.createElement("span");
  el.className = `sm-pin${active ? " active" : ""}`;
  el.style.setProperty("--c", color);
  return el;
}

// Built with DOM nodes (not HTML strings) so seller text can never inject markup.
function popupContent(s: Seller, userPos: LatLng | null): HTMLElement {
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
  line([s.area, s.address].filter(Boolean).join(" · "));
  line(s.description);
  line(s.hours ? `Hours: ${s.hours}` : undefined);
  line(s.phone ? `Phone: ${s.phone}` : undefined);
  if (userPos) line(`${formatDistance(distanceM(userPos, s))} from you`);
  const a = document.createElement("a");
  a.href = directionsUrl(s);
  a.target = "_blank";
  a.rel = "noreferrer";
  a.textContent = "Get directions ↗";
  root.appendChild(a);
  return root;
}

export default function GoogleSellerMap({ sellers, color, userPos, accuracy, selectedId, onSelect }: Props) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const infoRef = useRef<google.maps.InfoWindow | null>(null);
  const markers = useRef<Map<string, { marker: google.maps.marker.AdvancedMarkerElement; seller: Seller }>>(new Map());
  const userMarker = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const userCircle = useRef<google.maps.Circle | null>(null);
  const onSelectRef = useRef(onSelect);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    const markerStore = markers.current;
    (async () => {
      try {
        await loadGoogleMaps();
        const { Map, InfoWindow } = (await google.maps.importLibrary("maps")) as google.maps.MapsLibrary;
        await google.maps.importLibrary("marker");
        if (cancelled || !elRef.current) return;
        mapRef.current = new Map(elRef.current, {
          center: DHAKA,
          zoom: 12,
          mapId: GOOGLE_MAP_ID,
          gestureHandling: "greedy",
          fullscreenControl: true,
          streetViewControl: true,
          mapTypeControl: true
        });
        infoRef.current = new InfoWindow({ maxWidth: 260 });
        setReady(true);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load Google Maps.");
      }
    })();
    return () => {
      cancelled = true;
      markerStore.forEach(({ marker }) => (marker.map = null));
      markerStore.clear();
      mapRef.current = null;
    };
  }, []);

  // Seller pins for the current (already category-filtered) list, then fit the view.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    markers.current.forEach(({ marker }) => (marker.map = null));
    markers.current.clear();
    infoRef.current?.close();

    for (const s of sellers) {
      const marker = new google.maps.marker.AdvancedMarkerElement({
        map,
        position: { lat: s.lat, lng: s.lng },
        content: pinEl(color, false),
        title: s.name
      });
      marker.addListener("click", () => onSelectRef.current(s.id));
      markers.current.set(s.id, { marker, seller: s });
    }

    const bounds = new google.maps.LatLngBounds();
    sellers.forEach((s) => bounds.extend({ lat: s.lat, lng: s.lng }));
    if (userPos) bounds.extend(userPos);
    if (sellers.length + (userPos ? 1 : 0) > 1) {
      map.fitBounds(bounds, 40);
      google.maps.event.addListenerOnce(map, "idle", () => {
        if ((map.getZoom() ?? 0) > 16) map.setZoom(16);
      });
    } else if (sellers.length === 1) {
      map.setCenter({ lat: sellers[0].lat, lng: sellers[0].lng });
      map.setZoom(15);
    } else if (userPos) {
      map.setCenter(userPos);
      map.setZoom(15);
    } else {
      map.setCenter(DHAKA);
      map.setZoom(12);
    }
  }, [sellers, color, userPos, ready]);

  // "You are here" marker + accuracy circle.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    if (userMarker.current) userMarker.current.map = null;
    userMarker.current = null;
    userCircle.current?.setMap(null);
    userCircle.current = null;
    if (!userPos) return;
    if (accuracy && accuracy > 0 && accuracy < 3000) {
      userCircle.current = new google.maps.Circle({
        map,
        center: userPos,
        radius: accuracy,
        strokeColor: "#4285f4",
        strokeWeight: 1,
        fillColor: "#4285f4",
        fillOpacity: 0.15,
        clickable: false
      });
    }
    const me = document.createElement("span");
    me.className = "sm-me";
    userMarker.current = new google.maps.marker.AdvancedMarkerElement({
      map,
      position: userPos,
      content: me,
      title: "You are here",
      zIndex: 1000
    });
  }, [userPos, accuracy, ready]);

  // Highlight + open the selected seller.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    markers.current.forEach(({ marker }, id) => {
      marker.content = pinEl(color, id === selectedId);
    });
    if (!selectedId) return;
    const entry = markers.current.get(selectedId);
    if (!entry) return;
    map.panTo({ lat: entry.seller.lat, lng: entry.seller.lng });
    if ((map.getZoom() ?? 0) < 16) map.setZoom(16);
    const info = infoRef.current;
    if (info) {
      info.setContent(popupContent(entry.seller, userPos));
      info.open({ map, anchor: entry.marker });
    }
  }, [selectedId, color, sellers, userPos, ready]);

  if (error) return <div className="sm-map sm-map-loading" style={{ padding: 20, textAlign: "center" }}>{error}</div>;
  return (
    <div className="sm-map" style={{ position: "relative" }}>
      <div ref={elRef} style={{ position: "absolute", inset: 0 }} role="application" aria-label="Seller map" />
      {!ready && <div className="sm-map-loading" style={{ position: "absolute", inset: 0 }}>Loading map…</div>}
    </div>
  );
}
