/** Places across Bangladesh used for the starter shops, the admin's "fill location" picker and the map's city chooser. */
export type Place = { en: string; bn: string; city: string; cityBn: string; lat: number; lng: number };

const P = (city: string, cityBn: string, en: string, bn: string, lat: number, lng: number): Place => ({ en, bn, city, cityBn, lat, lng });

export const DHAKA_PLACES: Place[] = [
  P("Dhaka", "ঢাকা", "Dhanmondi", "ধানমন্ডি", 23.7461, 90.3742),
  P("Dhaka", "ঢাকা", "Mirpur", "মিরপুর", 23.8069, 90.3687),
  P("Dhaka", "ঢাকা", "Uttara", "উত্তরা", 23.8759, 90.3795),
  P("Dhaka", "ঢাকা", "Old Dhaka", "পুরান ঢাকা", 23.7104, 90.4074),
  P("Dhaka", "ঢাকা", "Mohammadpur", "মোহাম্মদপুর", 23.7662, 90.3589),
  P("Dhaka", "ঢাকা", "Gulshan", "গুলশান", 23.7925, 90.4078),
  P("Dhaka", "ঢাকা", "Banani", "বনানী", 23.7937, 90.4066),
  P("Dhaka", "ঢাকা", "Farmgate", "ফার্মগেট", 23.7561, 90.3872),
  P("Dhaka", "ঢাকা", "Motijheel", "মতিঝিল", 23.733, 90.4172),
  P("Dhaka", "ঢাকা", "Shahbagh", "শাহবাগ", 23.7389, 90.3958)
];

export const OTHER_PLACES: Place[] = [
  P("Chattogram", "চট্টগ্রাম", "Agrabad", "আগ্রাবাদ", 22.325, 91.811),
  P("Chattogram", "চট্টগ্রাম", "GEC Circle", "জিইসি মোড়", 22.359, 91.822),
  P("Chattogram", "চট্টগ্রাম", "New Market", "নিউমার্কেট", 22.338, 91.828),
  P("Chattogram", "চট্টগ্রাম", "Chawkbazar", "চকবাজার", 22.351, 91.841),
  P("Chattogram", "চট্টগ্রাম", "Pahartali", "পাহাড়তলী", 22.372, 91.797),
  P("Cox's Bazar", "কক্সবাজার", "Laboni Beach", "লাবণী বিচ", 21.4272, 91.979),
  P("Cox's Bazar", "কক্সবাজার", "Bazar Ghata", "বাজারঘাটা", 21.45, 91.977),
  P("Sylhet", "সিলেট", "Zindabazar", "জিন্দাবাজার", 24.8949, 91.8687),
  P("Sylhet", "সিলেট", "Ambarkhana", "আম্বরখানা", 24.9077, 91.87),
  P("Sylhet", "সিলেট", "Subid Bazar", "সুবিদ বাজার", 24.8985, 91.879),
  P("Rajshahi", "রাজশাহী", "Shaheb Bazar", "সাহেব বাজার", 24.369, 88.601),
  P("Rajshahi", "রাজশাহী", "Kazla", "কাজলা", 24.3605, 88.6395),
  P("Khulna", "খুলনা", "Sonadanga", "সোনাডাঙ্গা", 22.8130, 89.5600),
  P("Khulna", "খুলনা", "Boyra", "বয়রা", 22.823, 89.543),
  P("Barishal", "বরিশাল", "Barishal Sadar", "বরিশাল সদর", 22.701, 90.3535),
  P("Rangpur", "রংপুর", "Rangpur Sadar", "রংপুর সদর", 25.7439, 89.2752),
  P("Mymensingh", "ময়মনসিংহ", "Mymensingh Sadar", "ময়মনসিংহ সদর", 24.7471, 90.4203),
  P("Cumilla", "কুমিল্লা", "Kandirpar", "কান্দিরপাড়", 23.4607, 91.1809),
  P("Gazipur", "গাজীপুর", "Joydebpur", "জয়দেবপুর", 23.9999, 90.4203),
  P("Narayanganj", "নারায়ণগঞ্জ", "Chashara", "চাষাঢ়া", 23.6238, 90.5),
  P("Savar", "সাভার", "Savar Bazar", "সাভার বাজার", 23.8583, 90.2667),
  P("Bogura", "বগুড়া", "Satmatha", "সাতমাথা", 24.8465, 89.3776),
  P("Jashore", "যশোর", "Jashore Town", "যশোর শহর", 23.1664, 89.2081),
  P("Dinajpur", "দিনাজপুর", "Dinajpur Town", "দিনাজপুর শহর", 25.6279, 88.6332),
  P("Tangail", "টাঙ্গাইল", "Tangail Town", "টাঙ্গাইল শহর", 24.2513, 89.9167),
  P("Faridpur", "ফরিদপুর", "Faridpur Town", "ফরিদপুর শহর", 23.607, 89.8429),
  P("Noakhali", "নোয়াখালী", "Maijdee", "মাইজদী", 22.8696, 91.0995),
  P("Pabna", "পাবনা", "Pabna Town", "পাবনা শহর", 24.0064, 89.2372),
  P("Kushtia", "কুষ্টিয়া", "Kushtia Town", "কুষ্টিয়া শহর", 23.9013, 89.1205),
  P("Feni", "ফেনী", "Feni Town", "ফেনী শহর", 23.0159, 91.3976),
  P("Brahmanbaria", "ব্রাহ্মণবাড়িয়া", "Brahmanbaria Town", "ব্রাহ্মণবাড়িয়া শহর", 23.9608, 91.1115)
];

export const PLACES: Place[] = [...DHAKA_PLACES, ...OTHER_PLACES];

/** The map's city chooser. Centre = average of the city's places. */
export type City = { id: string; bn: string; lat: number; lng: number };
export const CITIES: City[] = (() => {
  const m = new Map<string, { bn: string; la: number; ln: number; n: number }>();
  for (const p of PLACES) { const c = m.get(p.city) ?? { bn: p.cityBn, la: 0, ln: 0, n: 0 }; c.la += p.lat; c.ln += p.lng; c.n++; m.set(p.city, c); }
  return [...m.entries()].map(([id, c]) => ({ id, bn: c.bn, lat: c.la / c.n, lng: c.ln / c.n }));
})();

// ---------- scattered starter shops ----------
/** District headquarters over all of Bangladesh. `j` is how far (in degrees) a random shop may sit from the centre; coastal and border districts get a small value so shops stay on land. */
type District = { bn: string; lat: number; lng: number; j?: number };
const D = (bn: string, lat: number, lng: number, j?: number): District => ({ bn, lat, lng, j });
export const DISTRICTS: District[] = [
  D("ঢাকা", 23.8103, 90.4125, 0.1), D("গাজীপুর", 23.9999, 90.4203), D("নারায়ণগঞ্জ", 23.6238, 90.5, 0.06), D("মুন্সীগঞ্জ", 23.5422, 90.5305, 0.05), D("মানিকগঞ্জ", 23.8644, 90.0047),
  D("নরসিংদী", 23.9322, 90.7151), D("কিশোরগঞ্জ", 24.4449, 90.7766), D("টাঙ্গাইল", 24.2513, 89.9167), D("ফরিদপুর", 23.607, 89.8429), D("গোপালগঞ্জ", 23.005, 89.8266, 0.07),
  D("মাদারীপুর", 23.1641, 90.1896, 0.06), D("রাজবাড়ী", 23.7574, 89.6445), D("শরীয়তপুর", 23.2423, 90.4348, 0.05), D("ময়মনসিংহ", 24.7471, 90.4203), D("নেত্রকোনা", 24.8703, 90.7279),
  D("জামালপুর", 24.9375, 89.9372), D("শেরপুর", 25.0204, 90.0152, 0.06), D("চট্টগ্রাম", 22.3569, 91.7832, 0.08), D("কক্সবাজার", 21.4535, 91.9686, 0.03), D("কুমিল্লা", 23.4607, 91.1809),
  D("ফেনী", 23.0159, 91.3976, 0.05), D("নোয়াখালী", 22.8696, 91.0995, 0.04), D("লক্ষ্মীপুর", 22.9425, 90.8412, 0.04), D("চাঁদপুর", 23.2333, 90.6713, 0.05), D("ব্রাহ্মণবাড়িয়া", 23.9608, 91.1115, 0.06),
  D("খাগড়াছড়ি", 23.1193, 91.9847, 0.08), D("রাঙামাটি", 22.6372, 92.2013, 0.08), D("বান্দরবান", 22.1953, 92.2184, 0.08), D("সিলেট", 24.8949, 91.8687, 0.08), D("মৌলভীবাজার", 24.4829, 91.7774),
  D("হবিগঞ্জ", 24.3745, 91.4155), D("সুনামগঞ্জ", 25.0658, 91.4073, 0.07), D("রাজশাহী", 24.3745, 88.6042, 0.07), D("নাটোর", 24.4206, 89.0), D("নওগাঁ", 24.7936, 88.9318),
  D("চাঁপাইনবাবগঞ্জ", 24.5965, 88.2775, 0.05), D("পাবনা", 24.0064, 89.2372), D("সিরাজগঞ্জ", 24.4534, 89.7006), D("বগুড়া", 24.8465, 89.3776), D("জয়পুরহাট", 25.0968, 89.0227, 0.06),
  D("রংপুর", 25.7439, 89.2752), D("দিনাজপুর", 25.6279, 88.6332), D("ঠাকুরগাঁও", 26.0337, 88.4616, 0.06), D("পঞ্চগড়", 26.3411, 88.5541, 0.05), D("নীলফামারী", 25.9318, 88.856, 0.06),
  D("লালমনিরহাট", 25.9923, 89.4477, 0.06), D("কুড়িগ্রাম", 25.8054, 89.6361, 0.06), D("গাইবান্ধা", 25.3297, 89.543), D("খুলনা", 22.8456, 89.5403, 0.06), D("যশোর", 23.1664, 89.2081),
  D("সাতক্ষীরা", 22.7185, 89.0705, 0.05), D("বাগেরহাট", 22.6602, 89.7895, 0.05), D("নড়াইল", 23.1725, 89.5127, 0.06), D("মাগুরা", 23.4873, 89.4199), D("ঝিনাইদহ", 23.545, 89.1726),
  D("চুয়াডাঙ্গা", 23.6402, 88.8418, 0.06), D("মেহেরপুর", 23.7622, 88.6318, 0.05), D("কুষ্টিয়া", 23.9013, 89.1205), D("বরিশাল", 22.701, 90.3535, 0.06), D("ভোলা", 22.6859, 90.6482, 0.04),
  D("পটুয়াখালী", 22.3596, 90.329, 0.04), D("বরগুনা", 22.1591, 90.1256, 0.04), D("ঝালকাঠি", 22.6406, 90.1987, 0.04), D("পিরোজপুর", 22.5841, 89.972, 0.04)
];

/** Big cities, where extra random shops are spread over the whole built-up area (not around a few spots). w = how many shops it gets compared to the others. */
const METROS = [
  { bn: "ঢাকা", lat: 23.79, lng: 90.395, dLat: 0.1, dLng: 0.075, w: 28 },
  { bn: "চট্টগ্রাম", lat: 22.35, lng: 91.82, dLat: 0.06, dLng: 0.06, w: 3 },
  { bn: "সিলেট", lat: 24.9, lng: 91.87, dLat: 0.04, dLng: 0.04, w: 1.5 },
  { bn: "রাজশাহী", lat: 24.37, lng: 88.61, dLat: 0.04, dLng: 0.04, w: 1.5 },
  { bn: "খুলনা", lat: 22.82, lng: 89.55, dLat: 0.04, dLng: 0.04, w: 1.5 },
  { bn: "গাজীপুর", lat: 23.99, lng: 90.4, dLat: 0.05, dLng: 0.05, w: 1.5 },
  { bn: "নারায়ণগঞ্জ", lat: 23.63, lng: 90.5, dLat: 0.03, dLng: 0.03, w: 1.5 },
  { bn: "ময়মনসিংহ", lat: 24.75, lng: 90.41, dLat: 0.03, dLng: 0.03, w: 1 },
  { bn: "রংপুর", lat: 25.74, lng: 89.27, dLat: 0.03, dLng: 0.03, w: 1 },
  { bn: "বরিশাল", lat: 22.7, lng: 90.36, dLat: 0.03, dLng: 0.03, w: 1 },
  { bn: "কুমিল্লা", lat: 23.46, lng: 91.18, dLat: 0.03, dLng: 0.03, w: 1 }
];
const METRO_W = METROS.reduce((a, m) => a + m.w, 0);

/** A random point somewhere in Bangladesh: about half inside the big cities (spread over the whole city), the rest around any of the 64 districts. */
export function randomBdPoint(r: () => number): { lat: number; lng: number; bn: string; cityBn: string } {
  if (r() < 0.6) {
    let x = r() * METRO_W, m = METROS[0];
    for (const c of METROS) { if (x < c.w) { m = c; break; } x -= c.w; }
    return { lat: m.lat + (r() * 2 - 1) * m.dLat, lng: m.lng + (r() * 2 - 1) * m.dLng, bn: m.bn, cityBn: m.bn };
  }
  const d = DISTRICTS[Math.floor(r() * DISTRICTS.length)];
  const j = d.j ?? 0.09;
  return { lat: d.lat + (r() * 2 - 1) * j, lng: d.lng + (r() * 2 - 1) * j, bn: d.bn, cityBn: d.bn };
}
