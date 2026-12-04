"use client";

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { DHAKA, MAPBOX_STYLE, MAPBOX_TOKEN, mapboxEnabled } from "@/lib/mapbox";

type Props = { query: string; height: number; title: string };

/** Looks up a text address/place with the Mapbox Geocoding API and shows it on a small map. */
export default function QueryMap({ query, height, title }: Props) {
  const elRef = useRef<HTMLDivElement>(null);
  const [msg, setMsg] = useState("");
  const enabled = mapboxEnabled();

  useEffect(() => {
    if (!enabled || !elRef.current) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    const ctrl = new AbortController();
    const map = new mapboxgl.Map({
      container: elRef.current,
      style: MAPBOX_STYLE,
      center: [DHAKA.lng, DHAKA.lat],
      zoom: 10
    });
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

    (async () => {
      try {
        const url =
          `https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(query || "Bangladesh")}` +
          `&country=bd&limit=1&access_token=${encodeURIComponent(MAPBOX_TOKEN)}`;
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) throw new Error("lookup failed");
        const data = (await res.json()) as { features?: { geometry?: { coordinates?: [number, number] } }[] };
        const c = data.features?.[0]?.geometry?.coordinates;
        if (!c) {
          setMsg("Couldn't find this location on the map.");
          return;
        }
        new mapboxgl.Marker({ color: "#0a7a3e" }).setLngLat(c).addTo(map);
        map.jumpTo({ center: c, zoom: 14 });
      } catch (e) {
        if ((e as Error).name !== "AbortError") setMsg("Couldn't load this location.");
      }
    })();

    return () => {
      ctrl.abort();
      map.remove();
    };
  }, [enabled, query]);

  if (!enabled) {
    return (
      <div style={{ height, display: "grid", placeItems: "center", padding: 16, textAlign: "center", fontSize: 12, color: "#91a096" }}>
        Map not set up yet. Add <code>NEXT_PUBLIC_MAPBOX_TOKEN</code> in Vercel.
      </div>
    );
  }
  return (
    <div style={{ position: "relative", height }}>
      <div ref={elRef} style={{ position: "absolute", inset: 0 }} role="application" aria-label={title} />
      {msg && (
        <div style={{ position: "absolute", left: 8, right: 8, bottom: 8, padding: "6px 10px", borderRadius: 8, background: "rgba(8,13,11,.85)", color: "#efb4a9", fontSize: 11 }}>{msg}</div>
      )}
    </div>
  );
}
