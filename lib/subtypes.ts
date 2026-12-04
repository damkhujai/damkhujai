import type { CategoryId } from "@/lib/sellers";

/**
 * Sub-types shown as a second filter row once a category is chosen.
 * `featured` ones are visible straight away; the rest sit behind "See more".
 * Stored on a seller as `sub` (data/sellers.json) or as a `sub:<id>` tag (seller form / database).
 */
export type SubType = { id: string; category: CategoryId; bn: string; en: string; featured: boolean; icon: string };

// Icons are 24x24, drawn with a 1.8 round stroke in currentColor (see components/SubIcon.tsx).
const I = {
  tea: '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3c-1 1 1 2 0 3M12 3c-1 1 1 2 0 3"/>',
  rice: '<path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M6 12c0-3 2.5-5 6-5s6 2 6 5"/><path d="M9 4c-1 1 1 1.5 0 3M15 4c-1 1 1 1.5 0 3"/>',
  cobbler: '<path d="M3 17V6l5 1 3 4 7 2c2 .5 3 1.5 3 3v1H3z"/><path d="M3 20h18"/><path d="M8 11l2 2"/>',
  cycle: '<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M10 8l4 8M9 6h3"/>',
  copy: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><rect x="7" y="14" width="10" height="7"/><path d="M17 12h.01"/>',
  fastfood: '<path d="M4 11a8 6 0 0 1 16 0z"/><path d="M3 14h18"/><path d="M4 17h16v1a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M9 8h.01M13 7h.01M16 9h.01"/>',
  clothvan: '<path d="M8 4l-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
  momo: '<path d="M3 17c0-6 4-10 9-10s9 4 9 10z"/><path d="M8 11l1 6M12 9v8M16 11l-1 6"/><path d="M3 20h18"/>',
  pan: '<path d="M12 21C5 17 3 11 6 6c2-3 5-3 6-1 1-2 4-2 6 1 3 5 1 11-6 15z"/><path d="M12 8v13"/>',
  pitha: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0M12 8.5a3.5 3.5 0 1 1-3.5 3.5"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2"/>',
  phuchka: '<circle cx="12" cy="13" r="7"/><path d="M9.5 6.5L12 9l2.5-2.5"/><path d="M12 2c-1.5 2-2 3-2 4a2 2 0 0 0 4 0c0-1-.5-2-2-4z"/>',
  peyara: '<path d="M12 21c-5 0-8-3-8-7 0-3 2-5 4-6l4-2 4 2c2 1 4 3 4 6 0 4-3 7-8 7z"/><path d="M12 6c0-2 1-3 3-3 0 2-1 3-3 3z"/><path d="M9 14h.01M13 12h.01M14 16h.01"/>',
  badam: '<path d="M8 3c-3 0-4 3-3 5 .5 1 1 1.5 1 2.5S5 12 5 14c0 3 2 7 6 7s5-2 5-5c0-1.500 1-2 2-3 2-2 1-5-1-6-1.500-.7-2.500 0-3.500-1C12 4 10.500 3 8 3z"/><path d="M9 9h.01M13 15h.01M9 14h.01"/>',
  iceLocal: '<path d="M8 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M12 16v5"/><path d="M9 8h6"/>',
  iceBrand: '<path d="M7 11a5 5 0 0 1 10 0z"/><path d="M7 11l5 11 5-11"/><path d="M9.500 14l3 5M14.500 14l-3 5"/><path d="M12 4V2"/>',
  jhalmuri: '<path d="M5 10h14l-2 11H7z"/><path d="M4 10c0-3 2-5 4-4 1-2 4-2 5 0 2-1 4 1 4 3"/><path d="M9 14h.01M12 17h.01M15 14h.01"/>',
  achar: '<rect x="6" y="8" width="12" height="13" rx="3"/><path d="M8 8V5h8v3"/><path d="M6 13h12"/><path d="M10 17h.01M14 17h.01"/>',
  chanachur: '<path d="M6 4h12l-1 17H7z"/><path d="M6 4l1 2 1-2 1 2 1-2 1 2 1-2 1 2 1-2 1 2 1-2"/><path d="M10 11h.01M14 14h.01M10 17h.01M14 10h.01"/>',
  vutta: '<path d="M12 2c3 0 5 4 5 9s-2 9-5 9-5-4-5-9 2-9 5-9z"/><path d="M7.500 8h9M7 12h10M7.500 16h9M12 2v18"/><path d="M12 20c-4 0-6 1-8 3M12 20c4 0 6 1 8 3"/>',
  akher: '<path d="M7 9h10l-1.500 12h-7z"/><path d="M7.500 13h9"/><path d="M14 9L19 2M17 9l3-5"/>'
};

const T = (id: string, category: CategoryId, bn: string, en: string, featured: boolean, icon: keyof typeof I): SubType => ({ id, category, bn, en, featured, icon: I[icon] });

export const SUBTYPES: SubType[] = [
  // Local Shops
  T("tea", "local-shops", "চায়ের দোকান", "Tea stall", true, "tea"),
  T("rice", "local-shops", "ভাতের দোকান", "Rice hotel", true, "rice"),
  T("cobbler", "local-shops", "মুচির দোকান", "Cobbler", true, "cobbler"),
  T("cycle", "local-shops", "সাইকেল মেরামত", "Cycle repair", true, "cycle"),
  T("photocopy", "local-shops", "ফটোকপির দোকান", "Photocopy", true, "copy"),
  // Street Food
  T("fastfood", "food-court", "ফাস্ট ফুড কার্ট", "Fast food cart", true, "fastfood"),
  T("clothvan", "food-court", "কাপড়ের ভ্যান", "Cloth van", true, "clothvan"),
  T("momo", "food-court", "মোমোওয়ালা", "Momo", false, "momo"),
  T("pan", "food-court", "পান-সিগারেটওয়ালা", "Pan & cigarette", false, "pan"),
  T("pitha", "food-court", "পিঠাওয়ালা", "Pitha", false, "pitha"),
  T("phuchka", "food-court", "ফুচকাওয়ালা", "Fuchka", true, "phuchka"),
  T("peyara", "food-court", "পেয়ারাওয়ালা", "Guava", false, "peyara"),
  T("badam", "food-court", "বাদামওয়ালা", "Peanuts", false, "badam"),
  T("ice-local", "food-court", "আইসক্রিমওয়ালা (লোকাল)", "Ice cream (local)", true, "iceLocal"),
  T("ice-brand", "food-court", "আইসক্রিমওয়ালা (ব্র্যান্ডেড)", "Ice cream (branded)", false, "iceBrand"),
  T("jhalmuri", "food-court", "ঝালমুড়িওয়ালা", "Jhalmuri", false, "jhalmuri"),
  T("achar", "food-court", "আচারওয়ালা", "Achar", false, "achar"),
  T("chanachur", "food-court", "চানাচুরওয়ালা", "Chanachur", false, "chanachur"),
  T("vutta", "food-court", "ভুট্টাওয়ালা", "Corn", false, "vutta"),
  T("akher-ros", "food-court", "আখের রসওয়ালা", "Sugarcane juice", true, "akher")
];

export const subtypesOf = (c: CategoryId) => SUBTYPES.filter((s) => s.category === c);
export const SUB_IDS = new Set(SUBTYPES.map((s) => s.id));
