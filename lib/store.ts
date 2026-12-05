"use client";

import { useSyncExternalStore } from "react";
import published from "@/data/site.json";
import { defaultBids, seedData } from "@/lib/fake";
import { defaultAd } from "@/lib/ad";
import { SUB_IDS } from "@/lib/subtypes";
import type { Review, Shop, SiteData } from "@/lib/data";
import type { Seller } from "@/lib/sellers";

/**
 * The site's data store. No database: the starting data is either data/site.json (the "published" snapshot the
 * admin exported) or generated starter data. Admin edits are kept in this browser's localStorage and can be
 * exported to data/site.json to publish them for every visitor.
 */
const KEY = "deshimaps:data:v1";

type Stored = { baseRev: number; data: SiteData };

/** Fills in anything an older export lacks and drops shops that have no vendor type (they would have no map icon). */
function normalize(d: SiteData): SiteData {
  const shops = d.shops.filter((s) => SUB_IDS.has(s.sub ?? ""));
  const ids = new Set(shops.map((s) => s.id));
  // exports from before bidding existed get the starter bids; others keep theirs (minus bids for shops that no longer exist)
  const start = Array.isArray(d.bids) ? null : defaultBids(shops);
  return {
    ...d,
    ad: d.ad ?? defaultAd(),
    bidWeeks: start ? start.bidWeeks : d.bidWeeks ?? [],
    bids: (start ? start.bids : d.bids).filter((b) => ids.has(b.shopId)),
    shops,
    reviews: d.reviews.filter((r) => ids.has(r.shopId)),
    contributions: d.contributions.filter((c) => !c.shopId || ids.has(c.shopId))
  };
}

function baseline(): SiteData {
  const p = published as Partial<SiteData>;
  return p && Array.isArray(p.shops) && p.settings ? normalize(p as SiteData) : seedData();
}

const BASE = baseline();
let current: SiteData = BASE;
let hydrated = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readLocal(): SiteData | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Stored;
    // Edits made on top of an older published snapshot are dropped when a new snapshot is deployed.
    return s && s.baseRev === BASE.rev && s.data && Array.isArray(s.data.shops) ? normalize(s.data) : null;
  } catch { return null; }
}

function writeLocal(d: SiteData) {
  try { window.localStorage.setItem(KEY, JSON.stringify({ baseRev: BASE.rev, data: d } satisfies Stored)); } catch { /* storage full or blocked: edits stay in memory */ }
}

function subscribe(cb: () => void) {
  if (!hydrated && typeof window !== "undefined") {
    hydrated = true;
    const local = readLocal();
    if (local) current = local;
    window.addEventListener("storage", (e) => { if (e.key === KEY) { const l = readLocal(); current = l ?? BASE; emit(); } });
  }
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

export function useSite(): SiteData {
  return useSyncExternalStore(subscribe, () => current, () => BASE);
}

/** Change the data. `fn` gets the current data and returns the new data. */
export function updateSite(fn: (d: SiteData) => SiteData) {
  current = fn(current);
  writeLocal(current);
  emit();
}

export function replaceSite(d: SiteData) { updateSite(() => d); }

/** Throw away every local edit and go back to the published / starter data. */
export function resetSite() {
  try { window.localStorage.removeItem(KEY); } catch { /* ignore */ }
  current = BASE;
  emit();
}

/** The JSON to save as data/site.json (a new `rev` makes the next deploy replace everyone's old local edits). */
export function exportSite(): string {
  return JSON.stringify({ ...current, rev: Date.now() }, null, 2);
}

export function parseSite(text: string): SiteData {
  const d = JSON.parse(text) as Partial<SiteData>;
  if (!d || !Array.isArray(d.shops) || !d.settings || !Array.isArray(d.members) || !Array.isArray(d.contributions) || !Array.isArray(d.reviews) || !Array.isArray(d.pages)) {
    throw new Error("This file is not a Deshi Maps data export.");
  }
  return normalize({ ...(d as SiteData), rev: BASE.rev });
}

// ---------- derived data ----------
export type Rated = { avg: number; n: number };
export function ratingOf(shop: Shop, reviews: Review[]): Rated {
  const mine = reviews.filter((r) => r.shopId === shop.id);
  const auto = mine.length ? mine.reduce((a, r) => a + r.rating, 0) / mine.length : 0;
  return {
    avg: typeof shop.ratingOverride === "number" ? shop.ratingOverride : auto,
    n: typeof shop.countOverride === "number" ? shop.countOverride : mine.length
  };
}

/** Visible shops as map sellers, with their rating and review count worked out. */
export function useSellers(): { sellers: Seller[]; data: SiteData } {
  const data = useSite();
  const sellers: Seller[] = data.shops.filter((s) => !s.hidden).map((s) => {
    const { avg, n } = ratingOf(s, data.reviews);
    const { createdAt, hidden, ratingOverride, countOverride, ownerId, listedBy, fake, ...rest } = s;
    void createdAt; void hidden; void ratingOverride; void countOverride; void ownerId; void listedBy; void fake;
    return { ...rest, rating: avg > 0 ? avg : undefined, reviewCount: n };
  });
  return { sellers, data };
}
