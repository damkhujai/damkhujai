// Leaderboard maths. Pure functions: the admin's members + contributions in, ranked rows out.
// Points: shop 20, written review 5, rating only 2. The admin can also insert any points by hand ("bonus").
import type { Contribution, Member, Shop, SiteData } from "@/lib/data";

export const POINTS = { shop: 20, review: 5, rating: 2 };

export type Universal = { title: string; points: number; shops: number };
export const UNIVERSAL: Universal[] = [
  { title: "এলাকায় নতুন", points: 0, shops: 0 },
  { title: "এলাকার ছোট ভাই", points: 40, shops: 1 },
  { title: "এলাকার বড় ভাই", points: 200, shops: 5 },
  { title: "নাম তো শুনা হি হোগা", points: 600, shops: 15 }
];

/** Food & drink titles. `types` are vendor-type ids (lib/subtypes.ts). */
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

export type Row = { userId: string; name: string; avatar?: string; points: number; shops: number; reviews: number; ratings: number; universal: string; foods: string[]; lastTs: number };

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

export function universalTitle(points: number, shops: number): string {
  let t = UNIVERSAL[0].title;
  for (const u of UNIVERSAL) if (points >= u.points && shops >= u.shops) t = u.title;
  return t;
}

function foodTitles(list: Contribution[], shopById: Map<string, Shop>): string[] {
  const score = new Map<string, number>();
  const seen = new Map<string, Set<string>>();
  for (const c of list) {
    if (c.kind === "bonus" || !c.shopId) continue;
    const sub = shopById.get(c.shopId)?.sub;
    const ft = sub ? FOOD_TITLES.find((f) => f.types.includes(sub)) : undefined;
    if (!ft) continue;
    score.set(ft.title, (score.get(ft.title) ?? 0) + (c.kind === "shop" ? FOOD_SHOP_WEIGHT : 1) * c.count);
    if (!seen.has(ft.title)) seen.set(ft.title, new Set());
    seen.get(ft.title)!.add(c.shopId);
  }
  return [...score.entries()]
    .filter(([t, sc]) => sc >= FOOD_NEEDS.score && (seen.get(t)?.size ?? 0) >= FOOD_NEEDS.shops)
    .sort((a, b) => b[1] - a[1])
    .map(([t]) => t);
}

export type Window = { from?: number; to?: number; area?: string };

/** Ranked rows for a time window / area. Titles are always all-time so they never flicker between tabs. */
export function computeBoard(data: Pick<SiteData, "members" | "contributions" | "shops">, win: Window = {}): Row[] {
  const members = new Map<string, Member>(data.members.map((m) => [m.id, m]));
  const shopById = new Map(data.shops.map((s) => [s.id, s]));
  const area = AREAS.find((a) => a.label === win.area);

  const areaOk = (c: Contribution, m: Member) => {
    if (!win.area) return true;
    const hay = `${(c.shopId && shopById.get(c.shopId)?.area) || m.area || ""}`.toLowerCase();
    return Boolean(area && area.match.some((x) => hay.includes(x.toLowerCase())));
  };

  const life = new Map<string, Contribution[]>();
  for (const c of data.contributions) { if (!life.has(c.memberId)) life.set(c.memberId, []); life.get(c.memberId)!.push(c); }

  const rows = new Map<string, Row>();
  for (const c of data.contributions) {
    const m = members.get(c.memberId);
    if (!m) continue;
    if ((win.from !== undefined && c.ts < win.from) || (win.to !== undefined && c.ts >= win.to) || !areaOk(c, m)) continue;
    let r = rows.get(m.id);
    if (!r) {
      const all = life.get(m.id) ?? [];
      const lp = all.reduce((s, x) => s + x.pts, 0);
      const ls = all.filter((x) => x.kind === "shop").reduce((s, x) => s + x.count, 0);
      r = { userId: m.id, name: m.name, avatar: m.avatar, points: 0, shops: 0, reviews: 0, ratings: 0, universal: m.title || universalTitle(lp, ls), foods: foodTitles(all, shopById).slice(0, 2), lastTs: 0 };
      rows.set(m.id, r);
    }
    r.points += c.pts;
    if (c.kind === "shop") r.shops += c.count; else if (c.kind === "review") r.reviews += c.count; else if (c.kind === "rating") r.ratings += c.count;
    r.lastTs = Math.max(r.lastTs, c.ts);
  }
  return [...rows.values()].filter((r) => r.points > 0).sort((a, b) => b.points - a.points || b.shops - a.shops || a.lastTs - b.lastTs);
}

/** Last completed week's winner (falls back to nobody). */
export function weeklyHero(data: Pick<SiteData, "members" | "contributions" | "shops">, now: number): Row | null {
  const end = weekStart(now);
  return computeBoard(data, { from: end - 7 * 24 * HOUR, to: end })[0] ?? null;
}

export const bn = (n: number | string) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);
