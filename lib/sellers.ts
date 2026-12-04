import raw from "@/data/sellers.json";

export type CategoryId = "food-court" | "thrifting" | "local-shops" | "accessories" | "local-markets" | "others";

export type Seller = {
  id: string;
  name: string;
  category: CategoryId;
  lat: number;
  lng: number;
  area?: string;
  address?: string;
  description?: string;
  hours?: string;
  phone?: string;
  tags?: string[];
  /** Sub-type id from lib/subtypes.ts (e.g. "tea", "phuchka"). */
  sub?: string;
  /** Average rating (1-5) and review count; only for shops added by sellers. */
  rating?: number;
  reviewCount?: number;
  /** 1 = budget, 2 = moderate, 3 = premium */
  priceLevel?: number;
};

// NOTE: the ids are stored in the database. food-court = Street Food.
export const CATEGORIES: { id: CategoryId; label: string; bn: string; short: string; color: string; blurb: string; blurbBn: string }[] = [
  { id: "food-court", label: "Street Food", bn: "স্ট্রিট ফুড", short: "Street Food", color: "#ffba4b", blurb: "Street food stalls, food courts and eating halls.", blurbBn: "ফুচকা-চটপটি থেকে ভুনা খিচুড়ি — রাস্তার খাবারের ঠিকানা।" },
  { id: "thrifting", label: "Thrifting Shops", bn: "থ্রিফটিং শপ", short: "Thrifting", color: "#b98bff", blurb: "Street thrift markets and second-hand clothing spots.", blurbBn: "ফুটপাত ও মার্কেটের সস্তা সেকেন্ড-হ্যান্ড পোশাকের দোকান।" },
  { id: "local-shops", label: "Local Shops", bn: "লোকাল দোকান", short: "Local Shops", color: "#4cc9f0", blurb: "Budget clothing, footwear, groceries and everyday neighbourhood shops.", blurbBn: "কম দামে জামা-জুতা, মুদি আর পাড়ার দরকারি দোকান।" },
  { id: "accessories", label: "Accessories", bn: "অ্যাক্সেসরিজ", short: "Accessories", color: "#ff7ab6", blurb: "Street-side electronics accessories, bags, jewellery and handmade products.", blurbBn: "ফোনের এক্সেসরিজ, ব্যাগ, গয়না আর হাতে বানানো জিনিস।" },
  { id: "local-markets", label: "Local Markets", bn: "লোকাল মার্কেট", short: "Local Markets", color: "#ff8a4c", blurb: "Bazaars, book markets and wholesale markets.", blurbBn: "বাজার, বইয়ের মার্কেট আর পাইকারি মার্কেট।" },
  { id: "others", label: "Others", bn: "অন্যান্য", short: "Others", color: "#39ff9a", blurb: "Street vendors and everything else.", blurbBn: "হকার, ভ্যান-দোকান আর বাকি সবকিছু।" }
];

export const PRICE_LEVELS = [
  { n: 1, sign: "৳", label: "Budget", bn: "সস্তা" },
  { n: 2, sign: "৳৳", label: "Moderate", bn: "মাঝারি" },
  { n: 3, sign: "৳৳৳", label: "Premium", bn: "দামি" }
] as const;
export const priceSign = (n?: number) => PRICE_LEVELS.find((p) => p.n === n)?.sign;

export type LatLng = { lat: number; lng: number };

function isValid(s: unknown): s is Seller {
  if (!s || typeof s !== "object") return false;
  const x = s as Record<string, unknown>;
  return (
    typeof x.id === "string" &&
    typeof x.name === "string" &&
    CATEGORIES.some((c) => c.id === x.category) &&
    typeof x.lat === "number" && x.lat >= -90 && x.lat <= 90 &&
    typeof x.lng === "number" && x.lng >= -180 && x.lng <= 180
  );
}

/** All valid sellers from data/sellers.json. Entries with a bad category or coordinates are skipped. */
export const ALL_SELLERS: Seller[] = (Array.isArray(raw) ? (raw as unknown[]) : []).filter(isValid);

/** Strict category filter: a seller only ever appears under its own category. */
export function sellersIn(category: CategoryId): Seller[] {
  return ALL_SELLERS.filter((s) => s.category === category);
}

/** Great-circle distance in metres. */
export function distanceM(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
}

export function directionsUrl(s: Pick<Seller, "lat" | "lng">): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`;
}
