"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Loader2, LocateFixed, MapPin, Navigation, Star } from "lucide-react";
import Brand from "@/components/Brand";
import SubFilter from "@/components/SubFilter";
import Bi from "@/components/Bi";
import AccountMenu from "@/components/AccountMenu";
import ReviewModal from "@/components/ReviewModal";
import NavPanel from "@/components/NavPanel";
import { GeoError, geoMessage, getPosition, onPermissionChange, type GeoFail } from "@/lib/geo";
import { isReviewable, useSellers } from "@/lib/useSellers";
import { CATEGORIES, priceSign, distanceM, formatDistance, type CategoryId, type LatLng, type Seller } from "@/lib/sellers";

// The map library touches `window`, so it only loads in the browser.
const SellerMap = dynamic(() => import("@/components/SellerMap"), {
  ssr: false,
  loading: () => <div className="sm-map sm-map-loading">ম্যাপ লোড হচ্ছে… · Loading map…</div>
});

const RADII = [
  { label: "500 m", m: 500 },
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
  const { sellers: allSellers, reload } = useSellers();
  const [reviewing, setReviewing] = useState<Seller | null>(null);
  const [dest, setDest] = useState<Seller | null>(null);
  const [routeCoords, setRouteCoords] = useState<[number, number][] | null>(null);
  const [follow, setFollow] = useState(false);
  const endNav = () => { setDest(null); setRouteCoords(null); setFollow(false); };

  const [subType, setSubType] = useState<string | null>(null);
  const sellersIn = (c: CategoryId) => allSellers.filter((s) => s.category === c);

  // Allow deep links such as /map?c=thrifting
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c");
    if (CATEGORIES.some((x) => x.id === c)) setCategory(c as CategoryId);
  }, []);

  function pick(id: CategoryId) {
    setCategory(id);
    setSubType(null);
    setSelectedId(null);
    endNav();
    window.history.replaceState(null, "", `/map?c=${id}`);
  }

  const [geoFail, setGeoFail] = useState<GeoFail | null>(null);
  const [picking, setPicking] = useState(false);

  function locate() {
    setStatus("locating"); setGeoFail(null);
    getPosition()
      .then(({ pos, accuracy }) => { setUserPos(pos); setAccuracy(accuracy); setSelectedId(null); setStatus("found"); })
      .catch((e) => {
        const kind = e instanceof GeoError ? e.kind : "unavailable";
        setGeoFail(kind);
        setStatus(kind === "unsupported" ? "unsupported" : kind === "denied" ? "denied" : "error");
      });
  }
  function setManualLocation(p: LatLng) { setUserPos(p); setAccuracy(undefined); setSelectedId(null); setStatus("found"); setGeoFail(null); setPicking(false); }

  // Always try the visitor's current location as soon as the page opens.
  useEffect(() => {
    locate();
    return onPermissionChange(locate);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const active = CATEGORIES.find((c) => c.id === category)!;
  const inCategory = useMemo(() => sellersIn(category).filter((s) => !subType || s.sub === subType), [category, subType, allSellers]); // eslint-disable-line react-hooks/exhaustive-deps

  // Only this category's sellers, sorted by distance when we know where the visitor is.
  const visible = useMemo(() => {
    const withDist = inCategory.map((s) => ({ s, d: userPos ? distanceM(userPos, s) : null }));
    const filtered = userPos ? withDist.filter((x) => (x.d as number) <= radius) : withDist;
    return filtered.sort((a, b) => (a.d !== null && b.d !== null ? a.d - b.d : a.s.name.localeCompare(b.s.name)));
  }, [inCategory, userPos, radius]);

  const mapSellers = useMemo(() => visible.map((x) => x.s), [visible]);

  const note =
    status === "locating" ? "লোকেশন খোঁজা হচ্ছে… ব্রাউজারে অনুমতি দিন · Finding your location… allow access."
    : status === "found" ? `আপনার লোকেশন ও কাছের ${active.bn} দেখানো হচ্ছে · Showing ${active.short.toLowerCase()} near you.`
    : status === "denied" ? "লোকেশন বন্ধ — ব্রাউজার সেটিংসে অনুমতি দিন · Location is blocked. Allow it in your browser settings."
    : status === "unsupported" ? "এই ব্রাউজারে লোকেশন চলে না · Your browser does not support location access."
    : status === "error" ? "লোকেশন পাওয়া যায়নি, GPS/ইন্টারনেট দেখুন · Couldn't get your location. Check GPS/connection."
    : "কাছের দোকান দেখাতে লোকেশন খোঁজা হচ্ছে… · Finding your location to show the nearest vendors…";

  return (
    <main className="site-shell">
      <header className="site-nav wrap">
        <Brand />
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}><Link className="nav-cta" href="/"><Bi bn="হোম" en="Home" /> <ArrowLeft size={14} /></Link><AccountMenu /></div>
      </header>

      <section className="page-main wrap">
        <div className="page-heading">
          <div>
            <div className="section-kicker"><Bi bn="দেশি ম্যাপ" en="DESHI MAP" /></div>
            <h1><Bi bn={active.bn} en={active.label} /></h1>
            <p><span className="bn" lang="bn">{active.blurbBn}</span> · {active.blurb}</p>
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
              <i /> <Bi bn={c.bn} en={c.label} sep=" · " /> <small>{sellersIn(c.id).length}</small>
            </button>
          ))}
        </div>

        <SubFilter category={category} color={active.color} value={subType} onChange={setSubType} className="sm-sub" />

        <div className="sm-toolbar">
          <button type="button" className="sm-locate" onClick={locate} disabled={status === "locating"}>
            {status === "locating" ? <Loader2 size={15} className="spin" /> : <LocateFixed size={15} />}
            {status === "found" ? <Bi bn="লোকেশন আপডেট" en="Update my location" /> : <Bi bn="আমার লোকেশন" en="Use my location" />}
          </button>
          <span className={status === "denied" || status === "error" ? "sm-note warn" : "sm-note"}>
            {picking ? <Bi bn="ম্যাপে ট্যাপ করে আপনার অবস্থান বসান" en="Tap the map to set your location" /> : geoFail && status !== "found" ? <Bi bn={geoMessage(geoFail).bn} en={geoMessage(geoFail).en} stack /> : note}
          </span>
          {geoFail && status !== "found" && !picking && <button type="button" className="sm-locate" onClick={() => setPicking(true)}><Bi bn="ম্যাপে বসান" en="Set on map" /></button>}
        </div>

        {userPos && (
          <div className="sort-row" role="group" aria-label="Distance filter">
            <span><MapPin size={13} /> <Bi bn="দূরত্ব" en="Within" />:</span>
            {RADII.map((r) => (
              <button key={r.label} type="button" className={radius === r.m ? "active" : ""} aria-pressed={radius === r.m} onClick={() => setRadius(r.m)}>
                {r.label}
              </button>
            ))}
          </div>
        )}

        <div className="sm-layout">
          <div style={{ position: "relative" }}>
            <SellerMap sellers={mapSellers} color={active.color} userPos={userPos} accuracy={accuracy} selectedId={selectedId} onSelect={setSelectedId} picking={picking} onPick={setManualLocation} route={routeCoords} follow={follow} navigating={dest !== null}
              onNavigate={(id) => { const x = allSellers.find((v) => v.id === id); if (x) { setSelectedId(null); setDest(x); } }}
              onReview={(id) => { const x = allSellers.find((v) => v.id === id); if (x && isReviewable(x)) setReviewing(x); }} />
            {dest && (
              <NavPanel key={dest.id} dest={dest} userPos={userPos}
                onUserPos={(p, acc) => { setUserPos(p); setAccuracy(acc); setStatus("found"); }}
                onRoute={setRouteCoords} onFollow={setFollow} onClose={endNav} onPickLocation={() => setPicking(true)} />
            )}
          </div>

          <aside className="sm-list" aria-label={`${active.label} list`}>
            <div className="sm-list-head">
              <Bi bn={`${visible.length}টি জায়গা`} en={`${visible.length} ${visible.length === 1 ? "place" : "places"}`} />
              {userPos ? <> · <Bi bn="কাছেরটি আগে" en="nearest first" /></> : null}
            </div>
            {visible.length === 0 ? (
              <div className="sm-empty">
                {inCategory.length === 0
                  ? `এখনো কিছু যোগ হয়নি · No ${active.label.toLowerCase()} added yet.`
                  : "এই দূরত্বে কিছু নেই, পরিধি বাড়ান · Nothing within that distance. Try a wider radius."}
              </div>
            ) : (
              visible.map(({ s, d }) => (
                <div key={s.id} className={`sm-item${s.id === selectedId ? " active" : ""}`}>
                  <button type="button" className="sm-item-main" onClick={() => setSelectedId(s.id)}>
                    <strong>{s.name}</strong>
                    {isReviewable(s) && <span className="sm-stars">{s.reviewCount && s.rating ? `★ ${s.rating.toFixed(1)} (${s.reviewCount})` : "☆ No ratings yet"}</span>}
                    <span>{[s.area, s.address].filter(Boolean).join(" · ") || "Location on map"}</span>
                    {s.hours && <span>🕒 {s.hours}</span>}
                    {priceSign(s.priceLevel) && <span>💰 {priceSign(s.priceLevel)}</span>}
                    {s.tags?.length ? <span className="sm-tags">{s.tags.map((t) => <em key={t}>{t}</em>)}</span> : null}
                  </button>
                  <div className="sm-item-side">
                    {d !== null && <b>{formatDistance(d)}</b>}
                    <button type="button" className="sm-go" aria-label={`Navigate to ${s.name}`} onClick={() => { setSelectedId(null); setDest(s); }}>
                      <Navigation size={12} /> <Bi bn="যান" en="Go" />
                    </button>
                    {isReviewable(s) && <button type="button" className="sm-rate-btn" onClick={() => setReviewing(s)}><Star size={12} /> <Bi bn="রেটিং" en="Rate" /></button>}
                  </div>
                </div>
              ))
            )}
          </aside>
        </div>

        <p className="disclaimer">
          পিন বসানো হয়েছে DESHI MAP-এর দেওয়া স্থানাঙ্ক থেকে; দোকান ও সময় বদলাতে পারে, যাওয়ার আগে নিশ্চিত হয়ে নিন · Pins use coordinates entered by DESHI MAP. Vendors and hours can change, so confirm before you go. Map data © Mapbox © OpenStreetMap contributors.{" "}<a className="source-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">License <ExternalLink size={10} /></a>
        </p>
      </section>
      <ReviewModal seller={reviewing} onClose={() => setReviewing(null)} onChanged={reload} />
    </main>
  );
}
