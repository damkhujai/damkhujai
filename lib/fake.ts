import { CATEGORIES, type CategoryId } from "@/lib/sellers";
import { SUBTYPES, subtypesOf } from "@/lib/subtypes";
import { POINTS, weekStart } from "@/lib/leaderboard";
import { DEFAULT_TAGLINE } from "@/lib/site";
import { DEFAULT_VISIBLE_GOOGLE } from "@/lib/filters";
import type { Contribution, Member, Page, Review, Shop, SiteData } from "@/lib/data";

// ---------- random helpers ----------
export type Rng = () => number;

/** Small seeded generator so the starter data is identical on the server and in the browser. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
const between = (r: Rng, a: number, b: number) => a + r() * (b - a);
const int = (r: Rng, a: number, b: number) => Math.floor(between(r, a, b + 1));
export const uid = (r: Rng = Math.random, p = "id") => `${p}_${Math.floor(r() * 36 ** 6).toString(36).padStart(6, "0")}${Math.floor(r() * 36 ** 5).toString(36).padStart(5, "0")}`;

// "Now" for the generators. The starter data pins it to the start of today so the server and the browser build identical data.
let clock = () => Date.now();

// ---------- Bangla word lists ----------
export const GEO_AREAS = [
  { en: "Dhanmondi", bn: "ধানমন্ডি", lat: 23.7461, lng: 90.3742 },
  { en: "Mirpur", bn: "মিরপুর", lat: 23.8069, lng: 90.3687 },
  { en: "Uttara", bn: "উত্তরা", lat: 23.8759, lng: 90.3795 },
  { en: "Old Dhaka", bn: "পুরান ঢাকা", lat: 23.7104, lng: 90.4074 },
  { en: "Mohammadpur", bn: "মোহাম্মদপুর", lat: 23.7662, lng: 90.3589 },
  { en: "Gulshan", bn: "গুলশান", lat: 23.7925, lng: 90.4078 },
  { en: "Banani", bn: "বনানী", lat: 23.7937, lng: 90.4066 },
  { en: "Farmgate", bn: "ফার্মগেট", lat: 23.7561, lng: 90.3872 },
  { en: "Motijheel", bn: "মতিঝিল", lat: 23.733, lng: 90.4172 },
  { en: "Shahbagh", bn: "শাহবাগ", lat: 23.7389, lng: 90.3958 }
];
const MALE = ["রহিম", "করিম", "সালাম", "জব্বার", "মিন্টু", "হাসান", "রুবেল", "শরীফ", "বাবুল", "কামাল", "নাসির", "জামাল", "সুমন", "রনি", "আলম", "মামুন", "ফারুক", "তারেক", "মাহবুব", "সোহেল"];
const FEMALE = ["নুসরাত", "তানিয়া", "সাদিয়া", "মৌসুমী", "ফারিয়া", "জান্নাত", "সুমাইয়া", "নাজিয়া", "রিমা", "শিউলি"];
const LAST = ["আহমেদ", "হোসেন", "ইসলাম", "খান", "রহমান", "চৌধুরী", "সরকার", "মিয়া", "উদ্দিন", "আক্তার", "সিদ্দিকী", "দাস"];
const SUFFIX = ["", "", "", " স্পেশাল", " কর্নার", " হাউস"];

const OTHER_NAMES: Partial<Record<CategoryId, string[]>> = {
  thrifting: ["থ্রিফট কর্নার", "ফুটপাথ কালেকশন", "জ্যাকেট পট্টি", "ভিন্টেজ পোশাকের দোকান"],
  accessories: ["মোবাইল এক্সেসরিজ", "গয়না ও ব্যাগ স্টল", "হ্যান্ডমেড কালেকশন"],
  "local-markets": ["কাঁচাবাজার", "বইয়ের মার্কেট", "পাইকারি বাজার"],
  others: ["ভ্যান-দোকান", "হকার কর্নার", "ফুটপাথের দোকান"]
};
const DESCRIPTIONS: Record<CategoryId, string[]> = {
  "food-court": ["স্বাদে-দামে সেরা, বিকেলে ভিড় থাকে।", "এলাকার পুরনো ও জনপ্রিয় স্টল।", "ঝাল-টক-মিষ্টির পারফেক্ট মিশেল।"],
  thrifting: ["কম দামে ভালো মানের সেকেন্ড-হ্যান্ড পোশাক।", "দর-কষাকষি করলে আরও কম।"],
  "local-shops": ["পাড়ার দরকারি দোকান, দাম ঠিকঠাক।", "অনেক বছরের পুরনো বিশ্বস্ত দোকান।"],
  accessories: ["ফোনের কভার, চার্জার, গয়না — সব পাবেন।", "নতুন নতুন কালেকশন প্রতি সপ্তাহে।"],
  "local-markets": ["সকাল থেকে রাত পর্যন্ত জমজমাট।", "পাইকারি ও খুচরা দুই দামেই পাবেন।"],
  others: ["ভ্রাম্যমাণ দোকান, প্রায়ই জায়গা বদলায়।", "হরেক রকম জিনিসের পসরা।"]
};
const HOURS = ["সকাল ৮টা – রাত ১০টা", "বিকাল ৪টা – রাত ১১টা", "১০:০০ AM – ১০:০০ PM", "দুপুর ১২টা – রাত ১২টা", "সন্ধ্যা ৬টা – রাত ১১টা"];
const COMMENTS: Record<number, string[]> = {
  5: ["অসাধারণ স্বাদ, আবার আসব!", "দাম কম, মান দারুণ।", "এলাকার সেরা, বন্ধুদেরও নিয়ে আসব।", "একদম পারফেক্ট! মিস করবেন না।"],
  4: ["ভালো, তবে একটু ভিড় ছিল।", "মোটামুটি দামে ভালো জিনিস।", "সার্ভিস দ্রুত, স্বাদ ভালো।"],
  3: ["চলনসই, আহামরি কিছু না।", "দাম একটু বেশি মনে হলো।", "একবার ট্রাই করা যায়।"],
  2: ["আশা অনুযায়ী ভালো না।", "অপেক্ষা করতে হয়েছে অনেক।"],
  1: ["একদম ভালো লাগেনি।"]
};

const randomRating = (r: Rng) => { const x = r(); return x < 0.45 ? 5 : x < 0.78 ? 4 : x < 0.92 ? 3 : x < 0.98 ? 2 : 1; };
export const personName = (r: Rng) => `${pick(r, r() < 0.7 ? MALE : FEMALE)} ${pick(r, LAST)}`;

// ---------- entity makers ----------
export function makeMember(r: Rng, name?: string): Member {
  return { id: uid(r, "m"), name: name ?? personName(r), area: pick(r, GEO_AREAS).bn, fake: true };
}

export function makeShop(r: Rng, opts: { category?: CategoryId; sub?: string; ownerId?: string; ts?: number } = {}): Shop {
  const w = r();
  const category: CategoryId = opts.category ?? (w < 0.5 ? "food-court" : w < 0.75 ? "local-shops" : w < 0.83 ? "thrifting" : w < 0.89 ? "accessories" : w < 0.95 ? "local-markets" : "others");
  const area = pick(r, GEO_AREAS);
  const subs = subtypesOf(category);
  const sub = opts.sub ?? (subs.length ? pick(r, subs).id : undefined);
  const st = SUBTYPES.find((s) => s.id === sub);
  const core = st ? st.bn.replace(/ওয়ালা.*$/, "") : pick(r, OTHER_NAMES[category] ?? ["দোকান"]);
  const name = st ? `${pick(r, MALE)} ভাইয়ের ${core}${pick(r, SUFFIX)}` : `${area.bn} ${core}`;
  return {
    id: uid(r, "s"), name, category, sub,
    lat: Math.round((area.lat + between(r, -0.008, 0.008)) * 1e6) / 1e6,
    lng: Math.round((area.lng + between(r, -0.008, 0.008)) * 1e6) / 1e6,
    area: area.bn, address: `${area.bn}, ঢাকা`, description: pick(r, DESCRIPTIONS[category]), hours: pick(r, HOURS),
    priceLevel: int(r, 1, 3), createdAt: opts.ts ?? clock(), ownerId: opts.ownerId, fake: true
  };
}

export function makeReview(r: Rng, shopId: string, opts: { author?: string; rating?: number; withComment?: boolean; ts?: number } = {}): Review {
  const rating = opts.rating ?? randomRating(r);
  const comment = (opts.withComment ?? r() < 0.75) ? pick(r, COMMENTS[rating]) : undefined;
  return { id: uid(r, "r"), shopId, author: opts.author ?? personName(r), rating, comment, createdAt: opts.ts ?? clock() - int(r, 0, 20 * 24) * 3600_000, fake: true };
}

const DAY = 86400_000;

// ---------- bulk generators (pure: data in, new data out) ----------
export function addFakeShops(d: SiteData, n: number, r: Rng = Math.random, o: { category?: CategoryId; withReviews?: boolean } = {}): SiteData {
  const shops: Shop[] = [], reviews: Review[] = [];
  for (let i = 0; i < n; i++) {
    const s = makeShop(r, { category: o.category });
    shops.push(s);
    if (o.withReviews) for (let k = int(r, 2, 5); k > 0; k--) reviews.push(makeReview(r, s.id));
  }
  return { ...d, shops: [...d.shops, ...shops], reviews: [...d.reviews, ...reviews] };
}

export function addFakeReviews(d: SiteData, n: number, shopId: string | null, r: Rng = Math.random, targetAvg?: number): SiteData {
  const live = d.shops.filter((s) => !s.hidden);
  if (!live.length) return d;
  const out: Review[] = [];
  for (let i = 0; i < n; i++) {
    const sid = shopId ?? pick(r, live).id;
    let rating = randomRating(r);
    if (targetAvg) { const x = Math.round(targetAvg + between(r, -1.2, 1.2)); rating = Math.max(1, Math.min(5, x)); }
    out.push(makeReview(r, sid, { rating }));
  }
  return { ...d, reviews: [...d.reviews, ...out] };
}

/** Fake member contributions: members add shops, write reviews and give ratings. Each one creates the real shop / review too. */
export function addFakeContributions(d: SiteData, n: number, r: Rng = Math.random, spreadDays = 12, within?: { from: number; to: number }): SiteData {
  const members = [...d.members], shops = [...d.shops], reviews = [...d.reviews], contributions: Contribution[] = [];
  for (let i = 0; i < n; i++) {
    let m: Member;
    if (members.length < 6 || r() < 0.2) { m = makeMember(r); members.push(m); } else m = pick(r, members);
    const ts = within ? Math.floor(within.from + r() * (within.to - within.from)) : clock() - Math.floor(r() * spreadDays * DAY);
    const k = r();
    if (k < 0.25 || shops.length === 0) {
      const s = makeShop(r, { ownerId: m.id, ts });
      shops.push(s);
      contributions.push({ id: uid(r, "c"), memberId: m.id, kind: "shop", shopId: s.id, count: 1, pts: POINTS.shop, ts, fake: true });
    } else {
      const others = shops.filter((s) => s.ownerId !== m.id && !s.hidden);
      const target = pick(r, others.length ? others : shops);
      const written = k < 0.7;
      reviews.push(makeReview(r, target.id, { author: m.name, withComment: written, ts }));
      contributions.push({ id: uid(r, "c"), memberId: m.id, kind: written ? "review" : "rating", shopId: target.id, count: 1, pts: written ? POINTS.review : POINTS.rating, ts, fake: true });
    }
  }
  return { ...d, members, shops, reviews, contributions: [...d.contributions, ...contributions] };
}

/** Fake contributors: `n` brand-new people, each with a few shops / reviews / ratings, so the leaderboard fills up with distinct names. */
export function addFakeContributors(d: SiteData, n: number, r: Rng = Math.random, spreadDays = 13): SiteData {
  const members = [...d.members], shops = [...d.shops], reviews = [...d.reviews], contributions: Contribution[] = [];
  for (let i = 0; i < n; i++) {
    const m = makeMember(r);
    members.push(m);
    // a few big contributors, many small ones, so the ranking looks natural
    const acts = r() < 0.15 ? int(r, 8, 16) : int(r, 1, 7);
    for (let k = 0; k < acts; k++) {
      const ts = clock() - Math.floor(r() * spreadDays * DAY);
      const x = r();
      if (x < 0.2 || shops.length === 0) {
        const s = makeShop(r, { ownerId: m.id, ts });
        shops.push(s);
        contributions.push({ id: uid(r, "c"), memberId: m.id, kind: "shop", shopId: s.id, count: 1, pts: POINTS.shop, ts, fake: true });
      } else {
        const others = shops.filter((s) => s.ownerId !== m.id && !s.hidden);
        const target = pick(r, others.length ? others : shops);
        const written = x < 0.7;
        reviews.push(makeReview(r, target.id, { author: m.name, withComment: written, ts }));
        contributions.push({ id: uid(r, "c"), memberId: m.id, kind: written ? "review" : "rating", shopId: target.id, count: 1, pts: written ? POINTS.review : POINTS.rating, ts, fake: true });
      }
    }
  }
  return { ...d, members, shops, reviews, contributions: [...d.contributions, ...contributions] };
}

// ---------- starter data ----------
export function seedData(): SiteData {
  const base = Math.floor(Date.now() / DAY) * DAY;
  clock = () => base;
  try { return buildSeed(); } finally { clock = () => Date.now(); }
}

function buildSeed(): SiteData {
  const r = seeded(20260905);
  let d: SiteData = {
    rev: 1,
    settings: {
      tagline: DEFAULT_TAGLINE,
      visibleSubtypes: SUBTYPES.filter((s) => s.featured).map((s) => s.id),
      visibleGoogle: DEFAULT_VISIBLE_GOOGLE,
      showSeeMore: true,
      leaderboardNote: ""
    },
    shops: [], reviews: [], members: [], contributions: [],
    pages: [
      { id: "p_about", slug: "about", title: "আমাদের সম্পর্কে · About", showInNav: true, published: true, updatedAt: clock(),
        body: "# দেশি ম্যাপস কী?\nদেশি ম্যাপস বাংলাদেশের স্ট্রিট ফুড, থ্রিফটিং শপ আর পাড়ার দরকারি দোকান এক ম্যাপে খুঁজে পাওয়ার জায়গা।\n\n# কীভাবে কাজ করে\n- ম্যাপ খুলুন, লোকেশন দিন\n- ফিল্টার থেকে পছন্দের দোকানের ধরন বাছুন\n- রিভিউ দেখে যাওয়ার সিদ্ধান্ত নিন\n\nএই সাইটের সব তথ্য ডেমো।" }
    ]
  };
  // one shop of every vendor type, plus a few of every plain category, so every filter shows something
  for (const s of SUBTYPES) d.shops.push(makeShop(r, { category: s.category, sub: s.id, ts: clock() - 20 * DAY }));
  for (const c of CATEGORIES) if (!subtypesOf(c.id).length) for (let i = 0; i < 2; i++) d.shops.push(makeShop(r, { category: c.id, ts: clock() - 20 * DAY }));
  d = addFakeContributions(d, 40, r, 13);
  d = addFakeContributors(d, 50, r, 13); // 50 distinct contributors on the leaderboard from the start
  // make sure both "this week" and last week's hero have activity, whatever day it is
  const ws = weekStart(clock());
  d = addFakeContributions(d, 14, r, 7, { from: ws - 7 * DAY, to: ws });
  d = addFakeContributions(d, 12, r, 1, { from: ws, to: clock() });
  for (const s of d.shops) if (r() < 0.8) for (let k = int(r, 1, 4); k > 0; k--) d.reviews.push(makeReview(r, s.id));
  return d;
}
