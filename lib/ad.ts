import type { Ad } from "@/lib/data";

export const SAKIB_ID = "m_sakib";
export const SAKIB_NAME = "Sakib Al Hasan";

/** Look of the banner. What it says and which shop it shows come from the week's highest bid (lib/bidding.ts). */
export function defaultAd(): Ad {
  return { enabled: true, cta: "ম্যাপে দেখুন", link: "", emoji: "📣", accent: "#ffba4b" };
}

/** Only plain web links or links inside this site. */
export function safeHref(link: string): string | null {
  const t = link.trim();
  if (!t) return null;
  if (t.startsWith("/") && !t.startsWith("//")) return t;
  return /^https?:\/\//i.test(t) ? t : null;
}
