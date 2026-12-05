import type { CategoryId } from "@/lib/sellers";
import { SUBTYPES, SUB_IDS, subtypesOf } from "@/lib/subtypes";
import { FOOD_TITLES, POINTS, weekStart } from "@/lib/leaderboard";
import { DHAKA_PLACES, OTHER_PLACES, type Place } from "@/lib/places";
import { FEMALE_FACES, MALE_FACES, PROFILES } from "@/lib/profiles";
import { SAKIB_ID, SAKIB_NAME, defaultAd } from "@/lib/ad";
import { DEFAULT_TAGLINE } from "@/lib/site";
import { DEFAULT_VISIBLE_GOOGLE } from "@/lib/filters";
import type { Contribution, Member, Review, Shop, SiteData } from "@/lib/data";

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
const clock = () => Date.now();

// ---------- Bangla word lists ----------
export const GEO_AREAS = DHAKA_PLACES;
/** About 40% of starter shops are in Dhaka, the rest are spread over the other cities. */
export const pickPlace = (r: Rng): Place => (r() < 0.4 ? pick(r, DHAKA_PLACES) : pick(r, OTHER_PLACES));
const MALE = ["রহিম", "করিম", "সালাম", "জব্বার", "মিন্টু", "হাসান", "রুবেল", "শরীফ", "বাবুল", "কামাল", "নাসির", "জামাল", "সুমন", "রনি", "আলম", "মামুন", "ফারুক", "তারেক", "মাহবুব", "সোহেল"];
const FEMALE = ["নুসরাত", "তানিয়া", "সাদিয়া", "মৌসুমী", "ফারিয়া", "জান্নাত", "সুমাইয়া", "নাজিয়া", "রিমা", "শিউলি"];
const LAST = ["আহমেদ", "হোসেন", "ইসলাম", "খান", "রহমান", "চৌধুরী", "সরকার", "মিয়া", "উদ্দিন", "আক্তার", "সিদ্দিকী", "দাস"];
const SUFFIX = ["", "", "", " স্পেশাল", " কর্নার", " হাউস"];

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
  // gender picks both the name and the portrait, so the face always matches the name
  const female = r() >= 0.7;
  const face = pick(r, female ? FEMALE_FACES : MALE_FACES);
  const nm = name ?? `${pick(r, female ? FEMALE : MALE)} ${pick(r, LAST)}`;
  return { id: uid(r, "m"), name: nm, area: pick(r, GEO_AREAS).bn, avatar: face.img, fake: true };
}

export function makeShop(r: Rng, opts: { category?: CategoryId; sub?: string; ownerId?: string; ts?: number; place?: Place } = {}): Shop {
  const w = r();
  const category: CategoryId = opts.category ?? (w < 0.5 ? "food-court" : w < 0.75 ? "local-shops" : w < 0.83 ? "thrifting" : w < 0.89 ? "accessories" : w < 0.95 ? "local-markets" : "others");
  const place = opts.place ?? pickPlace(r);
  // Every shop gets a vendor type, so every shop has a map icon.
  const subs = subtypesOf(category);
  const st = (opts.sub ? SUBTYPES.find((x) => x.id === opts.sub) : undefined) ?? pick(r, subs);
  const core = st.bn.replace(/ওয়ালা.*$/, "");
  const owned = st.category === "food-court" || st.category === "local-shops";
  const name = owned ? `${pick(r, MALE)} ভাইয়ের ${core}${pick(r, SUFFIX)}` : `${place.bn} ${core}${pick(r, SUFFIX)}`;
  return {
    id: uid(r, "s"), name, category: st.category, sub: st.id,
    lat: Math.round((place.lat + between(r, -0.008, 0.008)) * 1e6) / 1e6,
    lng: Math.round((place.lng + between(r, -0.008, 0.008)) * 1e6) / 1e6,
    area: place.bn, address: `${place.bn}, ${place.cityBn}`, description: pick(r, DESCRIPTIONS[st.category]), hours: pick(r, HOURS),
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

/**
 * Give one member a score of about `target` points, spread over three time windows (this week, last week, older) by `shares`.
 * Points are 50% shops, 35% written reviews, 15% ratings, so the titles on the leaderboard follow the usual ladder
 * (এলাকায় নতুন → এলাকার ছোট ভাই → এলাকার বড় ভাই → নাম তো শুনা হি হোগা). Most activity lands on one favourite food type,
 * so food titles (চা খোর, ফুচকা লাভার …) show up too.
 */
const FOOD_TYPE_IDS = FOOD_TITLES.flatMap((f) => f.types).filter((t) => SUB_IDS.has(t));
function contribute(r: Rng, acc: { reviews: Review[]; contributions: Contribution[] }, shops: Shop[], m: Member, target: number, shares: [number, number, number], recent = false) {
  if (!shops.length) return;
  const now = clock(), ws = weekStart(now);
  const thisWeek: [number, number] = recent ? [Math.max(ws, now - 2 * 3600_000), now] : [ws, Math.max(now, ws + 1)];
  const wins: [number, number][] = [thisWeek, [ws - (recent ? 2 : 7) * DAY, ws], [ws - 45 * DAY, ws - 7 * DAY]];
  const fav = pick(r, FOOD_TYPE_IDS);
  const favShops = shops.filter((s) => s.sub === fav);
  const pickShop = () => (favShops.length && r() < 0.65 ? pick(r, favShops) : pick(r, shops));
  const kinds: { kind: "shop" | "review" | "rating"; share: number; pts: number }[] = [
    { kind: "shop", share: 0.5, pts: POINTS.shop },
    { kind: "review", share: 0.35, pts: POINTS.review },
    { kind: "rating", share: 0.15, pts: POINTS.rating }
  ];
  wins.forEach(([from, to], wi) => {
    for (const k of kinds) {
      let count = Math.round((target * shares[wi] * k.share) / k.pts);
      if (k.kind === "shop" && wi === 2 && target >= 40 && count === 0) count = 1; // everyone above the first title has added at least one shop
      if (count <= 0) continue;
      const shop = pickShop();
      const ts = Math.floor(from + r() * (to - from));
      acc.contributions.push({ id: uid(r, "c"), memberId: m.id, kind: k.kind, shopId: shop.id, count, pts: count * k.pts, ts, fake: true });
      if (k.kind !== "shop") acc.reviews.push(makeReview(r, shop.id, { author: m.name, withComment: k.kind === "review", ts }));
    }
  });
}

/** Fake contributors: `n` brand-new people with their own points (up to ~1,400, always below the top spot), so the leaderboard fills with distinct names. */
export function addFakeContributors(d: SiteData, n: number, r: Rng = Math.random): SiteData {
  const members = [...d.members];
  const acc = { reviews: [...d.reviews], contributions: [...d.contributions] };
  const live = d.shops.filter((s) => !s.hidden);
  for (let i = 0; i < n; i++) {
    const m = makeMember(r);
    members.push(m);
    contribute(r, acc, live, m, Math.round(30 + r() ** 2.5 * 1400), [0.3, 0.2, 0.5]);
  }
  return { ...d, members, reviews: acc.reviews, contributions: acc.contributions };
}

// ---------- starter data ----------
export function seedData(): SiteData {
  return buildSeed();
}

const STARTER_SHOPS = 1000;
const STARTER_CONTRIBUTORS = 50;

function buildSeed(): SiteData {
  const r = seeded(20260905);
  const d: SiteData = {
    rev: 2,
    ad: defaultAd(),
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
  // one shop of every vendor type (in Dhaka), so every filter shows something ...
  for (const s of SUBTYPES) d.shops.push(makeShop(r, { category: s.category, sub: s.id, ts: clock() - 20 * DAY, place: pick(r, DHAKA_PLACES) }));
  // ... then shops all over Bangladesh. Every one has a vendor type, so every one has an icon on the map.
  while (d.shops.length < STARTER_SHOPS) d.shops.push(makeShop(r, { ts: clock() - Math.floor(r() * 40) * DAY }));

  // the leaderboard: Sakib Al Hasan is number 1, then 49 others with falling scores
  const members: Member[] = [{ id: SAKIB_ID, name: SAKIB_NAME, area: "ধানমন্ডি", avatar: PROFILES[0].img, fake: true }];
  const acc = { reviews: d.reviews, contributions: d.contributions };
  contribute(r, acc, d.shops, members[0], 2600, [0.5, 0.3, 0.2], true);
  // the other 49 use the 49 remaining portraits with their own names, alternating male / female down the board
  const rest = [...MALE_FACES.slice(1)], fem = [...FEMALE_FACES];
  const order: typeof PROFILES = [];
  while (rest.length || fem.length) { if (fem.length) order.push(fem.shift()!); if (rest.length) order.push(rest.shift()!); }
  for (let i = 1; i < STARTER_CONTRIBUTORS; i++) {
    const face = order[i - 1];
    const m: Member = { id: uid(r, "m"), name: face.name, area: pick(r, GEO_AREAS).bn, avatar: face.img, fake: true };
    members.push(m);
    const p = (i - 1) / (STARTER_CONTRIBUTORS - 1);
    contribute(r, acc, d.shops, m, Math.round(2000 * (1 - p) ** 3.5 + 25 + r() * 30), [0.25, 0.2, 0.55]);
  }
  d.members = members;

  for (const s of d.shops) if (r() < 0.75) for (let k = int(r, 1, 3); k > 0; k--) d.reviews.push(makeReview(r, s.id));
  return d;
}
