import { computeBoard, weeklyHero, type Row } from "@/lib/leaderboard";
import type { Ad, SiteData } from "@/lib/data";

export const SAKIB_ID = "m_sakib";
export const SAKIB_NAME = "Sakib Al Hasan";

/** The example banner. It belongs to Sakib Al Hasan, the leaderboard's number 1. */
export function defaultAd(): Ad {
  return {
    enabled: true,
    ownerId: SAKIB_ID,
    brand: "সাকিবের স্পেশাল চটপটি",
    headline: "সাকিব ভাইয়ের স্পেশাল চটপটি — এই সপ্তাহে ১০% ছাড়!",
    text: "ধানমন্ডি লেকের পাশে, প্রতিদিন বিকেল ৪টা থেকে রাত ১০টা। ম্যাপ দেখিয়ে বললেই ছাড়।",
    cta: "ম্যাপে দেখুন",
    link: "/leaderboard",
    emoji: "🥘",
    accent: "#ffba4b"
  };
}

/** Who may advertise this week: last week's leaderboard winner (or, if there was none, the current leader). */
export function adHolder(data: Pick<SiteData, "members" | "contributions" | "shops">, now: number): Row | null {
  return weeklyHero(data, now) ?? computeBoard(data, {})[0] ?? null;
}

/** Only plain web links or links inside this site. */
export function safeHref(link: string): string | null {
  const t = link.trim();
  if (!t) return null;
  if (t.startsWith("/") && !t.startsWith("//")) return t;
  return /^https?:\/\//i.test(t) ? t : null;
}
