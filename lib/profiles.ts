/**
 * Leaderboard faces. The old build hot-linked 50 photos from an image host, and those links stopped loading,
 * so every face is now drawn locally (components/Avatar.tsx) from a small token: "m:7" = male face #7, "f:12" = female face #12.
 * Names and faces are NOT tied together any more: faces are handed out at random, except that the top of the board always gets male faces.
 */
export type Gender = "m" | "f";
export const FACE_COUNT = 24;

export const faceToken = (g: Gender, n: number) => `${g}:${((n % FACE_COUNT) + FACE_COUNT) % FACE_COUNT}`;

/** "m:7" → { g: "m", n: 7 }. Anything else (old photo links, empty) → null. */
export function parseFace(src?: string): { g: Gender; n: number } | null {
  const m = /^([mf]):(\d{1,3})$/.exec(src ?? "");
  return m ? { g: m[1] as Gender, n: Number(m[2]) % FACE_COUNT } : null;
}

export const MALE_FACES: string[] = Array.from({ length: FACE_COUNT }, (_, i) => faceToken("m", i));
export const FEMALE_FACES: string[] = Array.from({ length: FACE_COUNT }, (_, i) => faceToken("f", i));

export const MALE_NAMES = [
  "রাকিব হাসান", "তানভীর আহমেদ", "মেহেদী হাসান", "সাকিব আল মামুন", "আরিফুর রহমান", "তুহিন আহমেদ", "নাফিস ইকবাল", "ইমরান হোসেন",
  "ফাহিম ইসলাম", "রাশেদ করিম", "জাহিদুল ইসলাম", "শফিকুল আলম", "কামরুল হাসান", "মাহমুদুল হক", "সাজ্জাদ হোসেন", "রফিকুল ইসলাম",
  "আদনান সামি", "হাসিবুর রহমান", "তারেক আজিজ", "সোহেল রানা", "নাজমুল হুদা", "আশরাফুল আলম", "বোরহান উদ্দিন", "মুশফিকুর রহিম", "হাবিবুর রহমান"
];
export const FEMALE_NAMES = [
  "সাবিনা ইয়াসমিন", "নুসরাত জাহান", "ফারিহা তাবাসসুম", "মিম আক্তার", "সাদিয়া ইসলাম", "তাসনিম তামান্না", "জেরিন সুলতানা", "মৌসুমী আক্তার",
  "নাফিসা করিম", "রাইসা রহমান", "সুমাইয়া খাতুন", "শিরিন আক্তার", "তানিয়া আহমেদ", "মেহজাবিন চৌধুরী", "নিশাত তাসনিম", "লামিয়া ইসলাম",
  "রেহানা পারভীন", "আনিকা তাবাসসুম", "সাবিহা সুলতানা", "রুবাইয়াত জাহান", "ইশরাত জাহান", "ফারজানা হক", "মাহিরা নূর", "কানিজ ফাতেমা", "শায়লা পারভীন"
];

const MALE_SET = new Set(MALE_NAMES);
const FEMALE_SET = new Set(FEMALE_NAMES);
/** Best guess of a face for a member who only has an old (broken) photo link: use the name's gender if we know it, else a stable pick. */
export function faceFromName(name: string): { g: Gender; n: number } {
  let h = 2166136261;
  for (const ch of name) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  const g: Gender = FEMALE_SET.has(name) ? "f" : MALE_SET.has(name) || (h & 3) !== 0 ? "m" : "f";
  return { g, n: (h >>> 3) % FACE_COUNT };
}
