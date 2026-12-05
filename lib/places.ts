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
