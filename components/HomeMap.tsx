"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { ExternalLink, Loader2, LocateFixed, MapPin, SlidersHorizontal, Star } from "lucide-react";
import Bi from "@/components/Bi";
import { CATEGORIES, distanceM, formatDistance, type LatLng, type Seller } from "@/lib/sellers";
import SubFilter from "@/components/SubFilter";
import { SUBTYPES, subtypeById } from "@/lib/subtypes";
import SubIcon from "@/components/SubIcon";
import ReviewModal from "@/components/ReviewModal";
import NavPanel from "@/components/NavPanel";
import { GeoError, geoMessage, getPosition, onPermissionChange, type GeoFail } from "@/lib/geo";
import { useSellers } from "@/lib/store";
import { GOOGLE_FILTERS } from "@/lib/filters";
import { SITE_NAME, SITE_NAME_BN } from "@/lib/site";

// Mapbox touches `window`, so it only loads in the browser.
const SellerMap = dynamic(() => import("@/components/SellerMap"), {
  ssr: false,
  loading: () => <div className="sm-map-loading hm-fill">ম্যাপ লোড হচ্ছে… · Loading map…</div>
});

const DHAKA: LatLng = { lat: 23.8103, lng: 90.4125 };

// With shops all over Bangladesh, only the nearest ones are drawn at once (keeps the map quick).
const MAX_PINS = 300;
const bnNum = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);

type Locate = "idle" | "locating" | "found" | "denied" | "unsupported" | "error";

export default function HomeMap({ onLocationFound, demoIds }: { onLocationFound?: (text: string) => void; /** When set, only these shops are shown (the demo product search). */ demoIds?: string[] | null }) {
  const { sellers: allSellers, data } = useSellers();
  const { settings } = data;
  const suggestions = SUBTYPES.filter((t) => settings.visibleSubtypes.includes(t.id)).slice(0, 10);
  const googleChips = GOOGLE_FILTERS.filter((f) => settings.visibleGoogle.includes(f.id));
  const [dest, setDest] = useState<Seller | null>(null);
  const [routeCoords, setRouteCoords] = useState<[number, number][] | null>(null);
  const [follow, setFollow] = useState(false);
  const [reviewing, setReviewing] = useState<Seller | null>(null);

  // Our own vendor type (null = all of them) ...
  // ... or one of the Google filters. Only one of the two is active at a time.
  const [google, setGoogle] = useState<string | null>(null);
  const googleNow = GOOGLE_FILTERS.find((f) => f.id === google) ?? null;
  const [subType, setSubType] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false); // filter drawer (vendor types + Google places)
  const [sheetOpen, setSheetOpen] = useState(false); // nearby sheet: peek / expanded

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
    setUserPos(p); setAccuracy(undefined); setSelectedId(null); setStatus("found"); setGeoFail(null); setPicking(false);
    onLocationFound?.(`${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`);
  }
  function startPicking() { setGoogle(null); setPicking(true); }

  // Ask for location as soon as the map appears, and again whenever the visitor changes the browser permission.
  useEffect(() => {
    locate();
    return onPermissionChange(locate);
  }, [locate]);

  const filtered: Seller[] = useMemo(() => {
    if (demoIds && demoIds.length) return allSellers.filter((s) => demoIds.includes(s.id));
    return subType ? allSellers.filter((s) => s.sub === subType) : allSellers;
  }, [allSellers, subType, demoIds]);
  // Pins are spread over the whole country: shops are grouped into ~28 km squares and each square gets a few pins,
  // nearest squares first (to the visitor, else to Dhaka). So Dhaka never uses up every pin.
  const listed = useMemo(() => {
    if (demoIds && demoIds.length) return filtered; // demo search: just the matching shops
    const from: LatLng = userPos ?? DHAKA;
    const sorted = [...filtered].sort((a, b) => distanceM(from, a) - distanceM(from, b));
    const perCell = new Map<string, number>();
    const out: Seller[] = [];
    for (const sh of sorted) {
      const key = `${Math.round(sh.lat / 0.25)}:${Math.round(sh.lng / 0.25)}`;
      const n = perCell.get(key) ?? 0;
      if (n >= 3) continue;
      perCell.set(key, n + 1);
      out.push(sh);
      if (out.length >= MAX_PINS) break;
    }
    return out;
  }, [filtered, userPos, demoIds]);
  const colorOf = useCallback((s: Seller) => subtypeById(s.sub)?.color ?? CATEGORIES.find((c) => c.id === s.category)?.color ?? "#39ff9a", []);

  function pickGoogle(id: string) {
    setDest(null); setRouteCoords(null); setFollow(false);
    setGoogle((cur) => (cur === id ? null : id)); // tap again to return to our own map
    setSelectedId(null);
  }

  // Google embed (no API key needed).
  const here = userPos ?? DHAKA;
  const hereStr = `${here.lat.toFixed(6)},${here.lng.toFixed(6)}`;
  const term = googleNow ? googleNow.query : "";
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

  return (
    <section className="hm" aria-label={`${SITE_NAME_BN} · ${SITE_NAME}`}>
      <div className={`hm-frame${!dest && google === null ? " has-sheet" : ""}`}>
        {/* ---- the map itself ---- */}
        {google === null ? (
          <div className="hm-fill">
            <SellerMap
              sellers={listed}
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
              onReview={(id) => { const s = allSellers.find((x) => x.id === id); if (s) setReviewing(s); }}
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
              <span className="hm-you" aria-label="You are here"><i /><b><Bi bn="আপনি" en="You" sep=" · " /></b></span>
            )}
            {userPos && gMoved && (
              <button type="button" className="hm-recenter" onClick={() => { setGMoved(false); setGKey((k) => k + 1); }}>
                <LocateFixed size={14} /> <Bi bn="আমার লোকেশনে ফিরুন" en="Back to my location" />
              </button>
            )}
          </>
        )}

        {/* ---- top controls + filter drawer floating over the map ---- */}
        <div className={`hm-overlay${dest ? " navigating" : ""}`}>
          <div className="hm-top">
            <button type="button" className={`hm-filter-btn${filtersOpen ? " on" : ""}`} aria-expanded={filtersOpen} onClick={() => setFiltersOpen((o) => !o)}>
              <SlidersHorizontal size={16} />
              <span className="bn" lang="bn">ফিল্টার{subType ? ` · ${SUBTYPES.find((x) => x.id === subType)?.bn ?? ""}` : googleNow ? ` · ${googleNow.bn}` : ""} {filtersOpen ? "▴" : "▾"}</span>
            </button>
            <div className="hm-top-right">
              <button type="button" className="hm-pillbtn" onClick={startPicking}><MapPin size={16} /><span className="bn" lang="bn">ম্যাপে বসান</span></button>
              <button type="button" className="hm-iconbtn" aria-label="আমার অবস্থান ব্যবহার করুন" onClick={locate} disabled={locating}>
                {locating ? <Loader2 size={17} className="spin" /> : <LocateFixed size={17} />}
              </button>
            </div>
          </div>

          {/* quick suggestions: a few popular types, one tap to filter (hidden while the full filter window is open) */}
          {!filtersOpen && suggestions.length > 0 && (
            <div className="hm-suggest" role="group" aria-label="সাজেশন">
              {suggestions.map((t) => (
                <button key={t.id} type="button" style={{ "--c": t.color } as CSSProperties} className={`sub-chip${subType === t.id ? " active" : ""}`} aria-pressed={subType === t.id}
                  onClick={() => { setGoogle(null); setSelectedId(null); setSubType(subType === t.id ? null : t.id); }}>
                  <SubIcon id={t.id} size={20} /><span className="bn" lang="bn">{t.bn}</span>
                </button>
              ))}
            </div>
          )}

          {filtersOpen && (
            <div className="hm-drawer">
              <div className="hm-drawer-title bn" lang="bn">দোকানের ধরন</div>
              <SubFilter visible={settings.visibleSubtypes} allowMore={settings.showSeeMore} value={subType} onChange={(id) => { setGoogle(null); setSelectedId(null); setSubType(id); setFiltersOpen(false); }} className="hm-sub" />
              {googleChips.length > 0 && (
                <div className="hm-drawer-sep">
                  <div className="hm-drawer-sub bn" lang="bn">সাধারণ স্থান (Google ম্যাপ)</div>
                  <div className="hm-google-row" role="group" aria-label="Google Maps filter">
                    {googleChips.map((f) => (
                      <button key={f.id} type="button" className={`hm-chip${google === f.id ? " active" : ""}`} aria-pressed={google === f.id} onClick={() => { pickGoogle(f.id); setFiltersOpen(false); }}>
                        <span className="bn" lang="bn">{f.bn}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {(subType !== null || google !== null) && (
                <button type="button" className="hm-clear" onClick={() => { setSubType(null); setGoogle(null); setSelectedId(null); setFiltersOpen(false); }}><span className="bn" lang="bn">সব ফিল্টার মুছুন</span></button>
              )}
            </div>
          )}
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

        {/* ---- bottom dock: notices + nearby sheet ---- */}
        {!dest && (
          <div className="hm-dock">
            {picking && (
              <span className="hm-pill warn"><Bi bn="ম্যাপে ট্যাপ করে আপনার অবস্থান বসান" en="Tap the map to set your location" /> <button type="button" className="hm-mini" onClick={() => setPicking(false)}>✕</button></span>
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
            {google !== null ? (
              <div className="hm-sheet">
                <a className="hm-sheet-link" href={openSrc} target="_blank" rel="noreferrer"><span className="bn" lang="bn">গুগল ম্যাপে খুলুন</span> <ExternalLink size={13} /></a>
                <span className="hm-sheet-note bn" lang="bn">{userPos ? "আপনার লোকেশনের আশেপাশে" : "ঢাকা দেখানো হচ্ছে (লোকেশন বন্ধ)"}</span>
              </div>
            ) : (
              <div className={`hm-sheet${sheetOpen ? " open" : ""}`}>
                <button type="button" className="hm-handle" aria-label="কাছাকাছি দোকানের তালিকা" aria-expanded={sheetOpen} onClick={() => setSheetOpen((o) => !o)}><i /></button>
                <div className="hm-sheet-head">
                  <span className="hm-sheet-title bn" lang="bn">কাছাকাছি দোকান ({bnNum(filtered.length)})</span>
                </div>
                <div className="hm-list">
                  {listed.length === 0 && <p className="hm-empty bn" lang="bn">এখানে কোনো দোকান পাওয়া যায়নি</p>}
                  {listed.map((x) => {
                    const t = subtypeById(x.sub);
                    return (
                      <button key={x.id} type="button" className={`hm-card${selectedId === x.id ? " on" : ""}`} onClick={() => setSelectedId(x.id)}>
                        <span className="hm-card-ico">{t ? <SubIcon id={t.id} size={34} /> : <i style={{ background: colorOf(x) }} />}</span>
                        <span className="hm-card-main">
                          <strong className="bn" lang="bn">{x.name}</strong>
                          <small className="bn" lang="bn">{[t?.bn, x.area].filter(Boolean).join(" · ")}</small>
                        </span>
                        <span className="hm-card-side">
                          {userPos && <b>{formatDistance(distanceM(userPos, x))}</b>}
                          {x.rating ? <em><Star size={11} fill="currentColor" /> {x.rating.toFixed(1)}{x.reviewCount ? ` (${bnNum(x.reviewCount)})` : ""}</em> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <ReviewModal seller={reviewing} onClose={() => setReviewing(null)} />
    </section>
  );
}
