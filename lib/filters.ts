/** Google Maps embed filters (the "general places" chips). The admin chooses which of these are shown. */
export type GoogleFilter = { id: string; bn: string; en: string; query: string };

export const GOOGLE_FILTERS: GoogleFilter[] = [
  { id: "restaurants", bn: "রেস্টুরেন্ট", en: "Restaurants", query: "restaurants" },
  { id: "hotels", bn: "হোটেল", en: "Hotels", query: "hotels" },
  { id: "hospitals", bn: "হাসপাতাল", en: "Hospitals", query: "hospitals" },
  { id: "pharmacy", bn: "ফার্মেসি", en: "Pharmacy", query: "pharmacy" },
  { id: "cafes", bn: "ক্যাফে", en: "Cafes", query: "cafes" },
  { id: "grocery", bn: "মুদি দোকান", en: "Grocery", query: "grocery stores" },
  { id: "mobile", bn: "মোবাইল শপ", en: "Mobile shops", query: "mobile phone shops" },
  { id: "atm", bn: "এটিএম / ব্যাংক", en: "ATM & Bank", query: "atm bank" },
  { id: "mosques", bn: "মসজিদ", en: "Mosques", query: "mosques" }
];

export const DEFAULT_VISIBLE_GOOGLE = ["restaurants", "hospitals", "pharmacy", "atm"];
