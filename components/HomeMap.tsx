"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { ExternalLink, Loader2, LocateFixed } from "lucide-react";
import Bi from "@/components/Bi";
import { CATEGORIES, distanceM, type CategoryId, type LatLng, type Seller } from "@/lib/sellers";
import ReviewModal from "@/components/ReviewModal";
import NavPanel from "@/components/NavPanel";
import { GeoError, geoMessage, getPosition, saveManualPosition, type GeoFail } from "@/lib/geo";
import { isReviewable, useSellers } from "@/lib/useSellers";

// Mapbox touches `window`, so it only loads in the browser.
const SellerMap = dynamic(() => import("@/components/SellerMap"), {
  ssr: false,
  loading: () => <div className="sm-map-loading hm-fill">ম্যাপ লোড হচ্ছে… · Loading map…</div>
});

const DHAKA: LatLng = { lat: 23.8103, lng: 90.4125 };

// Row 2: traditional places, served by the free Google Maps embed.
const GOOGLE_FILTERS: { bn: string; en: string; query: string }[] = [
  { bn: "রেস্টুরেন্ট", en: "Restaurants", query: "restaurants" },
  { bn: "হোটেল", en: "Hotels", query: "hotels" },
  { bn: "হাসপাতাল", en: "Hospitals", query: "hospitals" },
  { bn: "ফার্মেসি", en: "Pharmacy", query: "pharmacy" },
  { bn: "ক্যাফে", en: "Cafes", query: "cafes" },
  { bn: "মুদি দোকান", en: "Grocery", query: "grocery stores" },
  { bn: "মোবাইল শপ", en: "Mobile shops", query: "mobile phone shops" },
  { bn: "এটিএম / ব্যাংক", en: "ATM & Bank", query: "atm bank" },
  { bn: "মসজিদ", en: "Mosques", query: "mosques" }
];

const RADII = [{ l: "500 m", m: 500 }, { l: "1 km", m: 1000 }, { l: "3 km", m: 3000 }, { l: "5 km", m: 5000 }, { l: "All", m: Infinity }];

type Locate = "idle" | "locating" | "found" | "denied" | "unsupported" | "error";

export default function HomeMap({ onLocationFound }: { onLocationFound?: (text: string) => void }) {
  const { sellers: allSellers, reload } = useSellers();
  const [dest, setDest] = useState<Seller | null>(null);
  const [routeCoords, setRouteCoords] = useState<[number, number][] | null>(null);
  const [follow, setFollow] = useState(false);
  const [radius, setRadius] = useState<number>(Infinity);
  const [reviewing, setReviewing] = useState<Seller | null>(null);

  // Either one of our own categories (null = all of them) ...
  const [cat, setCat] = useState<CategoryId | null>(null);
  // ... or one of the Google filters. Only one of the two is active at a time.
  const [google, setGoogle] = useState<number | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [userPos, setUserPos] = useState<LatLng | null>(null);
  const [accuracy, setAccuracy] = useState<number | undefined>();
  const [status, setStatus] = useState<Locate>("idle");

  const [geoFail, setGeoFail] = useState<GeoFail | null>(null);
  const [picking, setPicking] = useState(false);
  // Google's embed cannot show a live blue dot, so we draw our own at the exact centre of the map until the visitor moves it.
  const gRef = useRef<HTMLIFrameElement>(null);
  const [gMoved, setGMoved] = useState(false);
  const [gKey, setGKey] = useState(0);

  const locate = useCallback(() => {
    setStatus("locating"); setGeoFail(null);
    getPosition()
      .then(({ pos, accuracy }) => {
        setUserPos(pos);
        setAccuracy(accuracy);
        setSelectedId(null);
        setStatus("found");
        onLocationFound?.(`${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`);
      })
      .catch((e) => {
        const kind = e instanceof GeoError ? e.kind : "unavailable";
        setGeoFail(kind);
        setStatus(kind === "unsupported" ? "unsupported" : kind === "denied" ? "denied" : "error");
      });
  }, [onLocationFound]);

  // The visitor taps the map to say where they are (when GPS / permission is not available).
  function setManualLocation(p: LatLng) {
    saveManualPosition(p);
    setUserPos(p); setAccuracy(undefined); setSelectedId(null); setStatus("found"); setGeoFail(null); setPicking(false);
    onLocationFound?.(`${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`);
  }
  function startPicking() { setGoogle(null); setPicking(true); }

  // Try the visitor's location as soon as the map appears.
  useEffect(() => {
    locate();
  }, [locate]);

  const shown: Seller[] = useMemo(() => {
    const byCat = cat ? allSellers.filter((s) => s.category === cat) : allSellers;
    return userPos && Number.isFinite(radius) ? byCat.filter((s) => distanceM(userPos, s) <= radius) : byCat;
  }, [allSellers, cat, userPos, radius]);
  const colorOf = useCallback((s: Seller) => CATEGORIES.find((c) => c.id === s.category)?.color ?? "#39ff9a", []);

  function pickOwn(id: CategoryId) {
    setGoogle(null);
    setSelectedId(null);
    setCat((cur) => (cur === id ? null : id)); // tap again to go back to "all"
  }
  function pickGoogle(i: number) {
    setDest(null); setRouteCoords(null); setFollow(false);
    setGoogle((cur) => (cur === i ? null : i)); // tap again to return to our own map
    setSelectedId(null);
  }

  // Google embed (no API key needed).
  const here = userPos ?? DHAKA;
  const hereStr = `${here.lat.toFixed(6)},${here.lng.toFixed(6)}`;
  const term = google !== null ? GOOGLE_FILTERS[google].query : "";
  const q = term ? `${term} near ${hereStr}` : hereStr;
  const GKEY = process.env.NEXT_PUBLIC_GOOGLE_EMBED_KEY || "";
  const embedSrc = GKEY
    ? term
      ? `https://www.google.com/maps/embed/v1/search?key=${GKEY}&q=${encodeURIComponent(term)}&center=${hereStr}&zoom=15`
      : `https://www.google.com/maps/embed/v1/view?key=${GKEY}&center=${hereStr}&zoom=16`
    : term
      ? `https://www.google.com/maps?q=${encodeURIComponent(`${term} near ${hereStr}`)}&ll=${hereStr}&z=15&output=embed`
      : `https://www.google.com/maps?ll=${hereStr}&z=16&output=embed`;

  useEffect(() => {
    if (google === null) return;
    setGMoved(false);
    // A click or tap inside the iframe moves focus into it: after that the map may no longer be centred on the visitor.
    const onBlur = () => { if (document.activeElement === gRef.current) setGMoved(true); };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [google, embedSrc]);
  const openSrc = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

  const locating = status === "locating";
  const noLocation = status === "denied" || status === "unsupported" || status === "error";
  // A fix from Wi-Fi / mobile network / IP can be kilometres off. Never present it as an exact point.
  const approx = userPos !== null && accuracy !== undefined && accuracy > 1000;
  const approxKm = accuracy === undefined ? "" : accuracy < 10000 ? (accuracy / 1000).toFixed(1) : String(Math.round(accuracy / 1000));

  return (
    <section className="hm" aria-label="দেশি ম্যাপ · Deshi Map">
      <div className="hm-frame">
        {/* ---- the map itself ---- */}
        {google === null ? (
          <div className="hm-fill">
            <SellerMap
              sellers={shown}
              color="#39ff9a"
              colorOf={colorOf}
              controlPos="bottom-right"
              userPos={userPos}
              accuracy={accuracy}
              selectedId={selectedId}
              onSelect={setSelectedId}
              picking={picking}
              onPick={setManualLocation}
              route={routeCoords}
              follow={follow}
              navigating={dest !== null}
              onNavigate={(id) => { const x = allSellers.find((v) => v.id === id); if (x) { setSelectedId(null); setDest(x); } }}
              onReview={(id) => { const s = allSellers.find((x) => x.id === id); if (s && isReviewable(s)) setReviewing(s); }}
            />
          </div>
        ) : (
          <>
            <iframe
              ref={gRef}
              key={`${embedSrc}|${gKey}`}
              className="hm-fill hm-google"
              title="Google Map"
              src={embedSrc}
              loading="lazy"
              referrerPolicy={GKEY ? "strict-origin-when-cross-origin" : "no-referrer-when-downgrade"}
              allowFullScreen
            />
            {userPos && !gMoved && (
              <span className="hm-you" aria-label="You are here"><i /><b>{approx ? <Bi bn="আনুমানিক" en="Approx." sep=" · " /> : <Bi bn="আপনি" en="You" sep=" · " />}</b></span>
            )}
            {userPos && gMoved && (
              <button type="button" className="hm-recenter" onClick={() => { setGMoved(false); setGKey((k) => k + 1); }}>
                <LocateFixed size={14} /> <Bi bn="আমার লোকেশনে ফিরুন" en="Back to my location" />
              </button>
            )}
          </>
        )}

        {/* ---- filters floating over the map ---- */}
        <div className="hm-overlay">
          <div className="hm-row hm-own" role="group" aria-label="Deshi Map filter">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`hm-chip-lg${google === null && cat === c.id ? " active" : ""}`}
                style={{ "--c": c.color } as CSSProperties}
                aria-pressed={google === null && cat === c.id}
                onClick={() => pickOwn(c.id)}
              >
                <i />
                <Bi bn={c.bn} en={c.label} stack />
              </button>
            ))}
          </div>

          <div className="hm-row hm-google-row" role="group" aria-label="Google Maps filter">
            {GOOGLE_FILTERS.map((f, i) => (
              <button
                key={f.query}
                type="button"
                className={`hm-chip${google === i ? " active" : ""}`}
                aria-pressed={google === i}
                onClick={() => pickGoogle(i)}
              >
                <Bi bn={f.bn} en={f.en} sep=" " />
              </button>
            ))}
          </div>
        </div>

        {google === null && dest && (
          <NavPanel
            key={dest.id}
            dest={dest}
            userPos={userPos}
            onUserPos={(p, acc) => { setUserPos(p); setAccuracy(acc); setStatus("found"); }}
            onRoute={setRouteCoords}
            onFollow={setFollow}
            onClose={() => { setDest(null); setRouteCoords(null); setFollow(false); }}
            onPickLocation={startPicking}
          />
        )}

        {/* ---- small status bar at the bottom of the map ---- */}
        {!dest && <div className="hm-bottom">
          <button type="button" className="hm-locate" onClick={locate} disabled={locating}>
            {locating ? <Loader2 size={15} className="spin" /> : <LocateFixed size={15} />}
            <Bi bn="আমার লোকেশন" en="My location" />
          </button>

          {google === null ? (
            <span className="hm-pill">
              {shown.length === 0 ? (
                <Bi bn="এখনো কোনো দোকান যোগ হয়নি" en="No shops added yet" />
              ) : (
                <Bi bn={`${shown.length}টি দোকান`} en={`${shown.length} ${shown.length === 1 ? "shop" : "shops"}`} />
              )}
            </span>
          ) : (
            <a className="hm-pill hm-link" href={openSrc} target="_blank" rel="noreferrer">
              <Bi bn="গুগল ম্যাপে খুলুন" en="Open in Google Maps" /> <ExternalLink size={12} />
            </a>
          )}

          {google === null && userPos && (
            <span className="hm-pill hm-radius" role="group" aria-label="Distance filter">
              {RADII.map((r) => <button key={r.l} type="button" className={radius === r.m ? "active" : ""} aria-pressed={radius === r.m} onClick={() => setRadius(r.m)}>{r.l}</button>)}
            </span>
          )}

          {approx && !picking && (
            <span className="hm-pill warn">
              <Bi bn={`লোকেশন আনুমানিক (±${approxKm} কিমি)`} en={`Location is approximate (±${approxKm} km)`} />
              <button type="button" className="hm-mini hm-fix" onClick={startPicking}><Bi bn="ম্যাপে বসান" en="Set on map" /></button>
            </span>
          )}
          {picking && (
            <span className="hm-pill warn"><Bi bn="ম্যাপে ট্যাপ করে আপনার অবস্থান বসান" en="Tap the map to set your location" /> <button type="button" className="hm-mini" onClick={() => setPicking(false)}>✕</button></span>
          )}
          {google !== null && (
            <span className="hm-pill">{userPos ? <Bi bn="আপনার লোকেশনের আশেপাশে" en="Near your location" /> : <Bi bn="ঢাকা দেখানো হচ্ছে (লোকেশন বন্ধ)" en="Showing Dhaka (location off)" />}</span>
          )}
          {noLocation && !picking && geoFail && (
            <div className="hm-geo">
              <Bi bn={geoMessage(geoFail).bn} en={geoMessage(geoFail).en} stack />
              <div className="hm-geo-actions">
                <button type="button" onClick={locate}><Bi bn="আবার চেষ্টা" en="Try again" /></button>
                <button type="button" onClick={startPicking}><Bi bn="ম্যাপে বসান" en="Set on map" /></button>
              </div>
            </div>
          )}
        </div>}
      </div>
      <ReviewModal seller={reviewing} onClose={() => setReviewing(null)} onChanged={reload} />
    </section>
  );
}
