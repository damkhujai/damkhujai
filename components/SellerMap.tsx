"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { directionsUrl, distanceM, formatDistance, type LatLng, type Seller } from "@/lib/sellers";

const DHAKA: [number, number] = [23.8103, 90.4125];

type Props = {
  sellers: Seller[];
  color: string;
  userPos: LatLng | null;
  accuracy?: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

function pinIcon(color: string, active: boolean) {
  return L.divIcon({
    className: "sm-pin-wrap",
    html: `<span class="sm-pin${active ? " active" : ""}" style="--c:${color}"></span>`,
    iconSize: [30, 38],
    iconAnchor: [15, 36],
    popupAnchor: [0, -32]
  });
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

export default function SellerMap({ sellers, color, userPos, accuracy, selectedId, onSelect }: Props) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const sellerLayer = useRef<L.LayerGroup | null>(null);
  const userLayer = useRef<L.LayerGroup | null>(null);
  const markers = useRef<Map<string, L.Marker>>(new Map());
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Create the map once.
  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const map = L.map(elRef.current, { zoomControl: true }).setView(DHAKA, 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
    }).addTo(map);
    sellerLayer.current = L.layerGroup().addTo(map);
    userLayer.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const markerStore = markers.current;
    return () => {
      map.remove();
      mapRef.current = null;
      sellerLayer.current = null;
      userLayer.current = null;
      markerStore.clear();
    };
  }, []);

  // Draw seller pins for the current (already category-filtered) list, then fit the view.
  useEffect(() => {
    const map = mapRef.current;
    const layer = sellerLayer.current;
    if (!map || !layer) return;
    layer.clearLayers();
    markers.current.clear();

    for (const s of sellers) {
      const m = L.marker([s.lat, s.lng], { icon: pinIcon(color, false), title: s.name, keyboard: true });
      m.bindPopup(popupContent(s, userPos), { maxWidth: 260 });
      m.on("click", () => onSelectRef.current(s.id));
      m.addTo(layer);
      markers.current.set(s.id, m);
    }

    const points: L.LatLngTuple[] = sellers.map((s) => [s.lat, s.lng]);
    if (userPos) points.push([userPos.lat, userPos.lng]);
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 16 });
    else if (points.length === 1) map.setView(points[0], 15);
    else map.setView(DHAKA, 12);
  }, [sellers, color, userPos]);

  // "You are here" marker.
  useEffect(() => {
    const layer = userLayer.current;
    if (!layer) return;
    layer.clearLayers();
    if (!userPos) return;
    if (accuracy && accuracy > 0 && accuracy < 3000) {
      L.circle([userPos.lat, userPos.lng], { radius: accuracy, color: "#3b82f6", weight: 1, fillColor: "#3b82f6", fillOpacity: 0.12, interactive: false }).addTo(layer);
    }
    L.marker([userPos.lat, userPos.lng], {
      icon: L.divIcon({ className: "sm-pin-wrap", html: '<span class="sm-me"></span>', iconSize: [22, 22], iconAnchor: [11, 11] }),
      title: "You are here",
      zIndexOffset: 1000
    })
      .bindTooltip("You are here", { direction: "top", offset: [0, -10] })
      .addTo(layer);
  }, [userPos, accuracy]);

  // Highlight + open the selected seller.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    for (const [id, m] of markers.current) m.setIcon(pinIcon(color, id === selectedId));
    if (!selectedId) return;
    const m = markers.current.get(selectedId);
    if (!m) return;
    map.flyTo(m.getLatLng(), Math.max(map.getZoom(), 16), { duration: 0.6 });
    m.openPopup();
  }, [selectedId, color, sellers]);

  return <div ref={elRef} className="sm-map" role="application" aria-label="Seller map" />;
}
