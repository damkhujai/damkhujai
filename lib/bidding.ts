// Weekly advertising bids. Shop owners (sellers) bid an amount in taka for the banner of a week (Saturday to Friday).
// The highest bid of the week wins the banner. Its money is split 75% profit / 25% prizes: the week's top 3
// contributors on the leaderboard each get a voucher for free products from the winning shop.
import type { Bid, Shop, SiteData } from "@/lib/data";
import { bn, weekStart } from "@/lib/leaderboard";

type Rng = () => number;
const DAY = 86400_000;
const TZ = 6 * 3600_000; // Bangladesh: UTC+6

export const SHARE = { profit: 0.75, prize: 0.25 };
export const PRIZE_WINNERS = 3;

/** Bidding window 1: Saturday 05.12.26 – Friday 11.12.26 (Bangladesh time). Window 2 is the week after. */
export const WEEK_1 = Date.UTC(2026, 11, 5) - TZ;
export const DEFAULT_WEEKS = [WEEK_1, WEEK_1 + 7 * DAY];

const p2 = (n: number) => String(n).padStart(2, "0");
/** 05.12.26 */
export function dmy(ts: number): string {
  const d = new Date(ts + TZ);
  return `${p2(d.getUTCDate())}.${p2(d.getUTCMonth() + 1)}.${p2(d.getUTCFullYear() % 100)}`;
}
/** "05.12.26 – 11.12.26" */
export const weekLabel = (ws: number) => `${dmy(ws)} – ${dmy(ws + 6 * DAY)}`;
export const taka = (n: number) => `৳${bn(Math.round(n).toLocaleString("en-US"))}`;

export type WeekState = "live" | "next" | "past";
export function weekState(ws: number, now: number): WeekState {
  const cur = weekStart(now);
  return ws === cur ? "live" : ws > cur ? "next" : "past";
}

/** Every bidding window: the ones added by the admin plus any week that has a bid. */
export function allWeeks(d: Pick<SiteData, "bidWeeks" | "bids">): number[] {
  return [...new Set([...d.bidWeeks, ...d.bids.map((b) => b.weekStart)])].sort((a, b) => a - b);
}

/** Bids of one week, highest first (bids whose shop is gone are skipped). */
export function bidsOf(d: Pick<SiteData, "bids" | "shops">, ws: number): { bid: Bid; shop: Shop }[] {
  const shops = new Map(d.shops.map((s) => [s.id, s]));
  return d.bids
    .filter((b) => b.weekStart === ws && shops.has(b.shopId))
    .sort((a, b) => b.amount - a.amount)
    .map((bid) => ({ bid, shop: shops.get(bid.shopId)! }));
}

/** The 75 / 25 split of an amount. */
export function split(amount: number) {
  const prize = Math.round(amount * SHARE.prize);
  return { profit: amount - prize, prize };
}

/** Who has the banner right now: the highest bid of the current week. */
export function adWinner(d: Pick<SiteData, "bids" | "shops">, now: number) {
  return bidsOf(d, weekStart(now)).find((x) => !x.shop.hidden) ?? null;
}

const OFFERS = ["এই সপ্তাহে ১০% ছাড়!", "দুটি নিলে একটি ফ্রি!", "ম্যাপ দেখালেই স্পেশাল অফার", "নতুন আইটেম ট্রাই করুন", "সন্ধ্যায় বিশেষ ছাড়", "এই সপ্তাহের স্পেশাল মেন্যু"];

/** `count` fake bids for one week: distinct shops, the highest bid is exactly `top` taka, the rest are lower (multiples of 50). */
export function makeFakeBids(shops: Shop[], ws: number, count: number, top: number, r: Rng, taken: Set<string> = new Set()): Bid[] {
  const pool = shops.filter((s) => !s.hidden && !taken.has(s.id) && (s.category === "food-court" || s.category === "local-shops"));
  const picked: Shop[] = [];
  while (picked.length < count && pool.length) picked.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  const used = new Set<number>([top]);
  const amounts = [top];
  for (let i = 1; i < picked.length; i++) {
    let a = Math.min(top - 50, Math.max(50, Math.round((top * (0.12 + 0.8 * r())) / 50) * 50));
    while (used.has(a) && a > 50) a -= 50;
    used.add(a);
    amounts.push(a);
  }
  return picked.map((s, i) => ({
    id: `b_${Math.floor(r() * 36 ** 8).toString(36).padStart(8, "0")}`,
    weekStart: ws, shopId: s.id, amount: amounts[i],
    headline: `${s.name} — ${OFFERS[Math.floor(r() * OFFERS.length)]}`, fake: true
  }));
}
