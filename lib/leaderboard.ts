// Leaderboard maths. Pure functions: raw shops + reviews in, ranked rows out.
// Points: approved shop 20, written review 5, rating only 2. Reviews on your own shop never count,
// at most 10 review/rating points per person per day, and only approved shops are counted.

export type RawShop = { id: string; owner_id: string; owner_email: string | null; area: string | null; tags: string[] | null; created_at: string; status: string };
export type RawReview = { shop_id: string; user_id: string; user_email: string | null; rating: number; comment: string | null; created_at: string };

export const POINTS = { shop: 20, review: 5, rating: 2, dailyReviewCap: 10 };

export type Universal = { title: string; points: number; shops: number };
export const UNIVERSAL: Universal[] = [
  { title: "এলাকায় নতুন", points: 0, shops: 0 },
  { title: "এলাকার ছোট ভাই", points: 40, shops: 1 },
  { title: "এলাকার বড় ভাই", points: 200, shops: 5 },
  { title: "নাম তো শুনা হি হোগা", points: 600, shops: 15 }
];

/** Food & drink titles. `types` are vendor-type ids (lib/subtypes.ts); a title with no types is not earnable yet. */
export const FOOD_TITLES: { title: string; types: string[] }[] = [
  { title: "চা খোর", types: ["tea-stall"] },
  { title: "মোমো লাভার", types: ["momo"] },
  { title: "ফুচকা লাভার", types: ["fuchka"] },
  { title: "বিরিয়ানি লাভার", types: ["biryani"] },
  { title: "ঝালমুড়ি খোর", types: ["jhalmuri"] },
  { title: "বাদাম খোর", types: ["peanut"] },
  { title: "সিঙ্গারা খোর", types: ["singara"] },
  { title: "সমুচা লাভার", types: ["samosa"] },
  { title: "চটপটি লাভার", types: ["chotpoti"] },
  { title: "কাচ্চি খোর", types: ["kacchi"] },
  { title: "কফি খোর", types: ["coffee"] },
  { title: "সিগারেট খোর", types: ["pan-cigarette"] },
  { title: "আইসক্রিম লাভার", types: ["ice-cream-local", "ice-cream-branded"] },
  { title: "পিঠা লাভার", types: ["pitha"] }
];
const FOOD_NEEDS = { score: 5, shops: 2 };
const FOOD_SHOP_WEIGHT = 3;

export const AREAS: { label: string; match: string[] }[] = [
  { label: "ধানমন্ডি", match: ["ধানমন্ডি", "dhanmondi"] },
  { label: "মিরপুর", match: ["মিরপুর", "mirpur"] },
  { label: "উত্তরা", match: ["উত্তরা", "uttara"] },
  { label: "পুরান ঢাকা", match: ["পুরান ঢাকা", "পুরানা ঢাকা", "old dhaka", "puran dhaka"] },
  { label: "মোহাম্মদপুর", match: ["মোহাম্মদপুর", "mohammadpur"] },
  { label: "গুলশান", match: ["গুলশান", "gulshan"] }
];

export type Row = { userId: string; name: string; points: number; shops: number; reviews: number; ratings: number; universal: string; foods: string[]; lastTs: number };

type Ev = { userId: string; email: string; ts: number; kind: "shop" | "review" | "rating"; shopId: string; area: string; sub?: string; pts: number };

const HOUR = 3600_000;
const TZ = 6 * HOUR; // Bangladesh: UTC+6, no daylight saving

/** Start of the current week: Saturday 00:00 in Bangladesh. */
export function weekStart(now: number): number {
  const d = new Date(now + TZ);
  const since = (d.getUTCDay() + 1) % 7; // Sat=0 … Fri=6
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - since) - TZ;
}
export function monthStart(now: number): number {
  const d = new Date(now + TZ);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - TZ;
}
const dayKey = (ts: number) => Math.floor((ts + TZ) / (24 * HOUR));

export function subOf(tags: string[] | null | undefined): string | undefined {
  return tags?.find((t) => t.startsWith("sub:"))?.slice(4);
}

function events(shops: RawShop[], reviews: RawReview[]): Ev[] {
  const byId = new Map(shops.filter((s) => s.status === "approved").map((s) => [s.id, s]));
  const out: Ev[] = [];
  for (const s of byId.values()) {
    out.push({ userId: s.owner_id, email: s.owner_email ?? "", ts: Date.parse(s.created_at), kind: "shop", shopId: s.id, area: s.area ?? "", sub: subOf(s.tags), pts: POINTS.shop });
  }
  // Reviews: skip unknown/unapproved shops and self-reviews; apply the per-day cap in time order.
  const used = new Map<string, number>();
  for (const r of [...reviews].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))) {
    const s = byId.get(r.shop_id);
    if (!s || s.owner_id === r.user_id) continue;
    const ts = Date.parse(r.created_at);
    const written = Boolean(r.comment && r.comment.trim());
    const want = written ? POINTS.review : POINTS.rating;
    const key = `${r.user_id}|${dayKey(ts)}`;
    const left = POINTS.dailyReviewCap - (used.get(key) ?? 0);
    const pts = Math.max(0, Math.min(want, left));
    used.set(key, (used.get(key) ?? 0) + pts);
    out.push({ userId: r.user_id, email: r.user_email ?? "", ts, kind: written ? "review" : "rating", shopId: r.shop_id, area: s.area ?? "", sub: subOf(s.tags), pts });
  }
  return out;
}

export function universalTitle(points: number, shops: number): string {
  let t = UNIVERSAL[0].title;
  for (const u of UNIVERSAL) if (points >= u.points && shops >= u.shops) t = u.title;
  return t;
}

function foodTitles(evs: Ev[]): string[] {
  const score = new Map<string, number>();
  const shopsSeen = new Map<string, Set<string>>();
  for (const e of evs) {
    const ft = e.sub ? FOOD_TITLES.find((f) => f.types.includes(e.sub!)) : undefined;
    if (!ft) continue;
    score.set(ft.title, (score.get(ft.title) ?? 0) + (e.kind === "shop" ? FOOD_SHOP_WEIGHT : 1));
    if (!shopsSeen.has(ft.title)) shopsSeen.set(ft.title, new Set());
    shopsSeen.get(ft.title)!.add(e.shopId);
  }
  return [...score.entries()]
    .filter(([t, sc]) => sc >= FOOD_NEEDS.score && (shopsSeen.get(t)?.size ?? 0) >= FOOD_NEEDS.shops)
    .sort((a, b) => b[1] - a[1])
    .map(([t]) => t);
}

const nameFrom = (email: string) => {
  const n = email.split("@")[0] || "সদস্য";
  return n.length > 16 ? `${n.slice(0, 16)}…` : n;
};

export type Window = { from?: number; to?: number; area?: string };

/** Ranked rows for a time window / area. Titles are always all-time so they never flicker between tabs. */
export function computeBoard(shops: RawShop[], reviews: RawReview[], win: Window = {}, profiles: Record<string, string> = {}): Row[] {
  const all = events(shops, reviews);
  const areaOk = (e: Ev) => {
    if (!win.area) return true;
    const a = AREAS.find((x) => x.label === win.area);
    const hay = e.area.toLowerCase();
    return Boolean(a && a.match.some((m) => hay.includes(m.toLowerCase())));
  };
  const inWin = all.filter((e) => (win.from === undefined || e.ts >= win.from) && (win.to === undefined || e.ts < win.to) && areaOk(e));

  const lifetime = new Map<string, Ev[]>();
  for (const e of all) { if (!lifetime.has(e.userId)) lifetime.set(e.userId, []); lifetime.get(e.userId)!.push(e); }

  const rows = new Map<string, Row>();
  for (const e of inWin) {
    let r = rows.get(e.userId);
    if (!r) {
      const life = lifetime.get(e.userId) ?? [];
      const lp = life.reduce((s, x) => s + x.pts, 0);
      const ls = life.filter((x) => x.kind === "shop").length;
      r = { userId: e.userId, name: profiles[e.userId] || nameFrom(e.email), points: 0, shops: 0, reviews: 0, ratings: 0, universal: universalTitle(lp, ls), foods: foodTitles(life).slice(0, 2), lastTs: 0 };
      rows.set(e.userId, r);
    }
    r.points += e.pts;
    if (e.kind === "shop") r.shops++; else if (e.kind === "review") r.reviews++; else r.ratings++;
    r.lastTs = Math.max(r.lastTs, e.ts);
    if (!profiles[e.userId] && e.email && r.name === "সদস্য") r.name = nameFrom(e.email);
  }
  return [...rows.values()].filter((r) => r.points > 0).sort((a, b) => b.points - a.points || b.shops - a.shops || a.lastTs - b.lastTs);
}

/** Last completed week's winner: needs at least one approved shop that week. */
export function weeklyHero(shops: RawShop[], reviews: RawReview[], now: number, profiles: Record<string, string> = {}): Row | null {
  const end = weekStart(now);
  const start = end - 7 * 24 * HOUR;
  return computeBoard(shops, reviews, { from: start, to: end }, profiles).find((r) => r.shops > 0) ?? null;
}

export function nextUniversal(points: number, shops: number): { title: string; needPoints: number; needShops: number; pct: number } | null {
  const nxt = UNIVERSAL.find((u) => points < u.points || shops < u.shops);
  if (!nxt) return null;
  return { title: nxt.title, needPoints: Math.max(0, nxt.points - points), needShops: Math.max(0, nxt.shops - shops), pct: Math.min(100, Math.round((points / Math.max(1, nxt.points)) * 100)) };
}

export const bn = (n: number | string) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);
