"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Loader2, LocateFixed, MapPin, Navigation } from "lucide-react";
import Brand from "@/components/Brand";
import { ALL_SELLERS, CATEGORIES, directionsUrl, distanceM, formatDistance, type CategoryId, type LatLng, type Seller } from "@/lib/sellers";
import { sb, supabaseReady, type Shop } from "@/lib/supabase";
import { googleMapsEnabled } from "@/lib/googleMaps";

// Map libraries touch `window`, so they only load in the browser.
// Google Maps is used when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set; otherwise the old OpenStreetMap map is the fallback.
const GoogleSellerMap = dynamic(() => import("@/components/GoogleSellerMap"), {
  ssr: false,
  loading: () => <div className="sm-map sm-map-loading">Loading map…</div>
});
const LeafletSellerMap = dynamic(() => import("@/components/SellerMap"), {
  ssr: false,
  loading: () => <div className="sm-map sm-map-loading">Loading map…</div>
});
const SellerMap = googleMapsEnabled() ? GoogleSellerMap : LeafletSellerMap;

const RADII = [
  { label: "1 km", m: 1000 },
  { label: "3 km", m: 3000 },
  { label: "5 km", m: 5000 },
  { label: "All", m: Infinity }
] as const;

type Locate = "idle" | "locating" | "found" | "denied" | "unsupported" | "error";

export default function MapPage() {
  const [category, setCategory] = useState<CategoryId>("food-court");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [userPos, setUserPos] = useState<LatLng | null>(null);
  const [accuracy, setAccuracy] = useState<number | undefined>();
  const [status, setStatus] = useState<Locate>("idle");
  const [radius, setRadius] = useState<number>(Infinity);
  const [approved, setApproved] = useState<Seller[]>([]);

  // Shops approved by the admin (Supabase) are added to the hand-picked list.
  useEffect(() => {
    if (!supabaseReady()) return;
    sb().from("shops").select("*").eq("status", "approved").then(({ data }) => {
      setApproved(((data as Shop[]) || []).map((s) => ({
        id: `u-${s.id}`, name: s.name, category: s.category, lat: s.lat, lng: s.lng,
        area: s.area ?? undefined, address: s.address ?? undefined, description: s.description ?? undefined,
        hours: s.hours ?? undefined, phone: s.phone ?? undefined, tags: s.tags?.length ? s.tags : undefined
      })));
    });
  }, []);
  const sellersIn = (c: CategoryId) => [...ALL_SELLERS, ...approved].filter((s) => s.category === c);

  // Allow deep links such as /map?c=thrifting
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c");
    if (CATEGORIES.some((x) => x.id === c)) setCategory(c as CategoryId);
  }, []);

  function pick(id: CategoryId) {
    setCategory(id);
    setSelectedId(null);
    window.history.replaceState(null, "", `/map?c=${id}`);
  }

  function locate() {
    if (!navigator.geolocation) return setStatus("unsupported");
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUserPos({ lat: coords.latitude, lng: coords.longitude });
        setAccuracy(coords.accuracy);
        setSelectedId(null);
        setStatus("found");
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "error"),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  }

  // Always try the visitor's current location as soon as the page opens.
  useEffect(() => {
    locate();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const active = CATEGORIES.find((c) => c.id === category)!;
  const inCategory = useMemo(() => sellersIn(category), [category, approved]); // eslint-disable-line react-hooks/exhaustive-deps

  // Only this category's sellers, sorted by distance when we know where the visitor is.
  const visible = useMemo(() => {
    const withDist = inCategory.map((s) => ({ s, d: userPos ? distanceM(userPos, s) : null }));
    const filtered = userPos ? withDist.filter((x) => (x.d as number) <= radius) : withDist;
    return filtered.sort((a, b) => (a.d !== null && b.d !== null ? a.d - b.d : a.s.name.localeCompare(b.s.name)));
  }, [inCategory, userPos, radius]);

  const mapSellers = useMemo(() => visible.map((x) => x.s), [visible]);

  const note =
    status === "locating" ? "Finding your location… allow access in the browser prompt."
    : status === "found" ? `Showing your location and ${active.short.toLowerCase()} nearby.`
    : status === "denied" ? "Location is blocked. Allow it for this site in your browser settings, then try again."
    : status === "unsupported" ? "Your browser does not support location access."
    : status === "error" ? "Couldn't get your location. Check GPS/connection and try again."
    : "Finding your location to show the nearest vendors…";

  return (
    <main className="site-shell">
      <header className="site-nav wrap">
        <Brand />
        <div style={{ display: "flex", gap: 10 }}><Link className="nav-cta" href="/seller">Sell on the map</Link><Link className="nav-cta" href="/">Home <ArrowLeft size={14} /></Link></div>
      </header>

      <section className="page-main wrap">
        <div className="page-heading">
          <div>
            <div className="section-kicker">SELLER MAPS</div>
            <h1>{active.label}</h1>
            <p>{active.blurb} Each category has its own map: only {active.label.toLowerCase()} are shown here.</p>
          </div>
        </div>

        <div className="sm-tabs" role="tablist" aria-label="Seller category">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={c.id === category}
              className={c.id === category ? "active" : ""}
              onClick={() => pick(c.id)}
              style={{ "--c": c.color } as CSSProperties}
            >
              <i /> {c.label} <small>{sellersIn(c.id).length}</small>
            </button>
          ))}
        </div>

        <div className="sm-toolbar">
          <button type="button" className="sm-locate" onClick={locate} disabled={status === "locating"}>
            {status === "locating" ? <Loader2 size={15} className="spin" /> : <LocateFixed size={15} />}
            {status === "found" ? "Update my location" : "Use my location"}
          </button>
          <span className={status === "denied" || status === "error" ? "sm-note warn" : "sm-note"}>{note}</span>
        </div>

        {userPos && (
          <div className="sort-row" role="group" aria-label="Distance filter">
            <span><MapPin size={13} /> Show vendors within:</span>
            {RADII.map((r) => (
              <button key={r.label} type="button" className={radius === r.m ? "active" : ""} aria-pressed={radius === r.m} onClick={() => setRadius(r.m)}>
                {r.label}
              </button>
            ))}
          </div>
        )}

        <div className="sm-layout">
          <SellerMap sellers={mapSellers} color={active.color} userPos={userPos} accuracy={accuracy} selectedId={selectedId} onSelect={setSelectedId} />

          <aside className="sm-list" aria-label={`${active.label} list`}>
            <div className="sm-list-head">
              {visible.length} {visible.length === 1 ? "place" : "places"}
              {userPos ? " · nearest first" : ""}
            </div>
            {visible.length === 0 ? (
              <div className="sm-empty">
                {inCategory.length === 0
                  ? `No ${active.label.toLowerCase()} added yet.`
                  : "Nothing within that distance. Try a wider radius."}
              </div>
            ) : (
              visible.map(({ s, d }) => (
                <div key={s.id} className={`sm-item${s.id === selectedId ? " active" : ""}`}>
                  <button type="button" className="sm-item-main" onClick={() => setSelectedId(s.id)}>
                    <strong>{s.name}</strong>
                    <span>{[s.area, s.address].filter(Boolean).join(" · ") || "Location on map"}</span>
                    {s.hours && <span>🕒 {s.hours}</span>}
                    {s.tags?.length ? <span className="sm-tags">{s.tags.map((t) => <em key={t}>{t}</em>)}</span> : null}
                  </button>
                  <div className="sm-item-side">
                    {d !== null && <b>{formatDistance(d)}</b>}
                    <a href={directionsUrl(s)} target="_blank" rel="noreferrer" aria-label={`Directions to ${s.name}`}>
                      <Navigation size={12} /> Go
                    </a>
                  </div>
                </div>
              ))
            )}
          </aside>
        </div>

        <p className="disclaimer">
          Pins are placed from coordinates entered by DAMKHUJ AI. Vendors and hours can change, so confirm before you go. {googleMapsEnabled() ? "Map data © Google." : <>Map data © OpenStreetMap contributors.{" "}<a className="source-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">License <ExternalLink size={10} /></a></>}
        </p>
      </section>
    </main>
  );
}
