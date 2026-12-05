"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Award, MessageSquare, Star, Store, Trophy, Zap } from "lucide-react";
import Brand from "@/components/Brand";
import AccountMenu from "@/components/AccountMenu";
import { useUser } from "@/components/AuthBox";
import { sb, supabaseReady } from "@/lib/supabase";
import {
  AREAS, FOOD_TITLES, POINTS, UNIVERSAL, bn, computeBoard, monthStart, nextUniversal, universalTitle, weekStart, weeklyHero,
  type RawReview, type RawShop, type Row
} from "@/lib/leaderboard";

type Period = "week" | "month" | "all";
type Promo = { brand: string; tagline: string | null; url: string | null };

/** Supabase returns at most 1000 rows per request, so read everything page by page. */
async function fetchAll<T>(table: string, cols: string): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await sb().from(table).select(cols).range(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as unknown as T[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

const initial = (name: string) => Array.from(name.trim())[0]?.toUpperCase() ?? "?";

function countdown(ms: number) {
  if (ms <= 0) return "শেষ হয়েছে";
  const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000);
  return d > 0 ? `আর ${bn(d)} দিন ${bn(h)} ঘণ্টা` : `আর ${bn(h)} ঘণ্টা`;
}

function Titles({ r }: { r: Row }) {
  return (
    <span className="lb-titles">
      <span className="lb-chip main bn" lang="bn">{r.universal}</span>
      {r.foods.map((f) => <span key={f} className="lb-chip bn" lang="bn">{f}</span>)}
    </span>
  );
}

export default function LeaderboardPage() {
  const user = useUser();
  const [shops, setShops] = useState<RawShop[]>([]);
  const [reviews, setReviews] = useState<RawReview[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [promo, setPromo] = useState<Promo | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [error, setError] = useState("");
  const [period, setPeriod] = useState<Period>("week");
  const [area, setArea] = useState<string>("");
  const [now] = useState(() => Date.now());

  useEffect(() => {
    if (!supabaseReady()) { setState("error"); setError("Supabase is not configured yet."); return; }
    (async () => {
      try {
        const [s, r] = await Promise.all([
          fetchAll<RawShop>("shops", "id,owner_id,owner_email,area,tags,created_at,status"),
          fetchAll<RawReview>("reviews", "shop_id,user_id,user_email,rating,comment,created_at")
        ]);
        setShops(s); setReviews(r); setState("ok");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load the leaderboard."); setState("error");
      }
      // Optional tables (supabase/leaderboard.sql). Missing tables are fine: names fall back to the email prefix.
      const p = await sb().from("profiles").select("user_id,display_name");
      if (!p.error && p.data) setProfiles(Object.fromEntries(p.data.filter((x) => x.display_name).map((x) => [x.user_id as string, x.display_name as string])));
      const pr = await sb().from("promos").select("brand,tagline,url").eq("status", "approved").eq("week_start", new Date(weekStart(Date.now())).toISOString()).limit(1);
      if (!pr.error && pr.data?.[0]) setPromo(pr.data[0] as Promo);
    })();
  }, []);

  const wStart = weekStart(now);
  const from = period === "week" ? wStart : period === "month" ? monthStart(now) : undefined;
  const rows = useMemo(() => computeBoard(shops, reviews, { from, area: area || undefined }, profiles), [shops, reviews, from, area, profiles]);
  const hero = useMemo(() => weeklyHero(shops, reviews, now, profiles), [shops, reviews, now, profiles]);

  const top3 = rows.slice(0, 3);
  const rest = rows.slice(3, 20);
  const meIdx = user ? rows.findIndex((r) => r.userId === user.id) : -1;
  const me = meIdx >= 0 ? rows[meIdx] : null;
  const above = meIdx > 0 ? rows[meIdx - 1] : null;
  // Lifetime figures for "next title", independent of the tab.
  const life = useMemo(() => (user ? computeBoard(shops, reviews, {}, profiles).find((r) => r.userId === user.id) ?? null : null), [user, shops, reviews, profiles]);
  const nextT = life ? nextUniversal(life.points, life.shops) : user ? nextUniversal(0, 0) : null;
  const podium = [top3[1], top3[0], top3[2]]; // 2nd · 1st · 3rd

  return (
    <main className="lb">
      <header className="home-head">
        <Brand />
        <AccountMenu />
      </header>

      <div className="lb-titlebar">
        <div className="lb-titlebar-in">
          <Link href="/" className="lb-back" aria-label="পেছনে যান"><ArrowLeft size={18} /></Link>
          <div>
            <h1 className="bn" lang="bn"><Trophy size={22} /> লিডারবোর্ড</h1>
            <p className="bn" lang="bn">যত বেশি দোকান ও রিভিউ, তত বেশি পয়েন্ট</p>
          </div>
          <span className="lb-note bn" lang="bn">এই সপ্তাহ শনিবার থেকে শুক্রবার পর্যন্ত। প্রতি শনিবার নতুন করে শুরু।</span>
        </div>
      </div>

      <div className="lb-grid">
        <div className="lb-main">
          {/* Hero of the week */}
          {hero && (
            <section className="lb-hero" aria-label="সপ্তাহের হিরো">
              <div className="lb-hero-who">
                <span className="lb-avatar big">{initial(hero.name)}</span>
                <div>
                  <div className="lb-hero-tag bn" lang="bn"><Award size={15} /> সপ্তাহের হিরো{promo ? ", প্রচার" : ""} <span className="lb-count">{countdown(wStart + 7 * 86400000 - now)}</span></div>
                  <h2>{hero.name}</h2>
                  <Titles r={hero} />
                </div>
              </div>
              {promo && (
                <div className="lb-promo">
                  <div>
                    <strong className="bn" lang="bn">{promo.brand}</strong>
                    {promo.tagline && <p className="bn" lang="bn">{promo.tagline}</p>}
                  </div>
                  {promo.url && /^https?:\/\//.test(promo.url) && <a className="lb-go" href={promo.url} target="_blank" rel="noopener noreferrer sponsored"><span className="bn" lang="bn">দেখুন</span></a>}
                </div>
              )}
            </section>
          )}

          {/* filters */}
          <section className="lb-filters">
            <div className="lb-tabs" role="tablist">
              {([["week", "এই সপ্তাহ"], ["month", "এই মাস"], ["all", "সব সময়"]] as const).map(([k, l]) => (
                <button key={k} type="button" role="tab" aria-selected={period === k} className={`bn${period === k ? " on" : ""}`} lang="bn" onClick={() => setPeriod(k)}>{l}</button>
              ))}
            </div>
            <div className="lb-areas">
              <button type="button" className={`bn${area === "" ? " on" : ""}`} lang="bn" onClick={() => setArea("")}>সব এলাকা</button>
              {AREAS.map((a) => <button key={a.label} type="button" className={`bn${area === a.label ? " on" : ""}`} lang="bn" onClick={() => setArea(a.label)}>{a.label}</button>)}
            </div>
          </section>

          {state === "loading" && <p className="lb-empty bn" lang="bn">লোড হচ্ছে…</p>}
          {state === "error" && <p className="lb-error" role="alert">Could not load the leaderboard: {error}</p>}

          {state === "ok" && rows.length === 0 && (
            <div className="lb-empty-card">
              <p className="bn" lang="bn">{period === "week" ? "এই সপ্তাহে এখনো কেউ নেই, প্রথম হয়ে যান!" : "এখানে এখনো কেউ নেই, প্রথম হয়ে যান!"}</p>
              <Link className="lb-cta" href="/seller"><span className="bn" lang="bn">দোকান যোগ করুন</span></Link>
            </div>
          )}

          {/* podium */}
          {top3.length > 0 && (
            <section className="lb-podium">
              {podium.map((r, i) => {
                if (!r) return <div key={i} />;
                const rank = i === 1 ? 1 : i === 0 ? 2 : 3;
                return (
                  <div key={r.userId} className={`lb-pod r${rank}`}>
                    {rank === 1 ? <Award size={22} className="lb-crown" /> : <span className="lb-rankbadge">{bn(rank)}</span>}
                    <span className={`lb-avatar${rank === 1 ? " big" : ""}`}>{initial(r.name)}</span>
                    <strong className="lb-name">{r.name}</strong>
                    <span className="lb-pts bn" lang="bn">{bn(r.points)} পয়েন্ট</span>
                  </div>
                );
              })}
            </section>
          )}

          {/* ranked list */}
          <section className="lb-list">
            {rest.map((r, i) => (
              <article key={r.userId} className={`lb-row${user && r.userId === user.id ? " me" : ""}`}>
                <span className="lb-rank">{bn(i + 4)}</span>
                <span className="lb-avatar">{initial(r.name)}</span>
                <div className="lb-row-main">
                  <h3>{r.name}</h3>
                  <Titles r={r} />
                </div>
                <div className="lb-stats">
                  <span title="দোকান"><Store size={14} /> {bn(r.shops)}</span>
                  <span title="রিভিউ"><MessageSquare size={14} /> {bn(r.reviews)}</span>
                  <span title="রেটিং"><Star size={14} /> {bn(r.ratings)}</span>
                </div>
                <span className="lb-rowpts">{bn(r.points)}</span>
              </article>
            ))}
          </section>
        </div>

        <aside className="lb-side">
          {/* your position */}
          {user === null ? (
            <div className="lb-me">
              <h2 className="bn" lang="bn">লগইন করে পয়েন্ট জমান</h2>
              <Link className="lb-cta" href="/login?next=/leaderboard"><span className="bn" lang="bn">লগইন</span></Link>
            </div>
          ) : user ? (
            <div className="lb-me">
              <div className="lb-me-head">
                <h2 className="bn" lang="bn">{me ? `আপনি ${bn(meIdx + 1)} নম্বরে` : "আপনি এখনো তালিকায় নেই"}</h2>
                <span className="lb-pts bn" lang="bn">{bn(me?.points ?? 0)} পয়েন্ট</span>
              </div>
              {me && above && (
                <div className="lb-bar">
                  <div><span className="bn" lang="bn">আর {bn(above.points - me.points + 1)} পয়েন্টে {bn(meIdx)} নম্বরে</span></div>
                  <i><b style={{ width: `${Math.min(100, Math.round((me.points / (above.points + 1)) * 100))}%` }} /></i>
                </div>
              )}
              {!me && <p className="lb-hint bn" lang="bn">একটি দোকান যোগ করুন বা রিভিউ দিন, পয়েন্ট শুরু হবে।</p>}
              {nextT && (
                <div className="lb-bar alt">
                  <div className="bn" lang="bn">
                    পরের টাইটেল: {nextT.title}{nextT.needPoints > 0 ? `, আর ${bn(nextT.needPoints)} পয়েন্ট` : ""}{nextT.needShops > 0 ? `, আর ${bn(nextT.needShops)}টি দোকান` : ""}
                  </div>
                  <i><b style={{ width: `${nextT.pct}%` }} /></i>
                </div>
              )}
              <p className="lb-hint bn" lang="bn">আপনার টাইটেল: {universalTitle(life?.points ?? 0, life?.shops ?? 0)}</p>
            </div>
          ) : null}

          <div className="lb-card">
            <h3 className="bn" lang="bn"><Zap size={16} /> কীভাবে পয়েন্ট পাবেন</h3>
            <div className="lb-earn bn" lang="bn"><span>দোকান যোগ করুন (অনুমোদনের পর)</span><b>{bn(POINTS.shop)} পয়েন্ট</b></div>
            <div className="lb-earn bn" lang="bn"><span>লিখিত রিভিউ</span><b>{bn(POINTS.review)} পয়েন্ট</b></div>
            <div className="lb-earn bn" lang="bn"><span>শুধু রেটিং</span><b>{bn(POINTS.rating)} পয়েন্ট</b></div>
            <p className="lb-hint bn" lang="bn">অনুমোদিত দোকান ও সত্যিকারের রিভিউ ছাড়া পয়েন্ট যোগ হয় না। নিজের দোকানে রিভিউ গণনা হয় না, আর প্রতিদিন রিভিউ ও রেটিং থেকে সর্বোচ্চ {bn(POINTS.dailyReviewCap)} পয়েন্ট।</p>
          </div>

          <div className="lb-card">
            <h3 className="bn" lang="bn">টাইটেলসমূহ</h3>
            <div className="lb-ladder">
              {UNIVERSAL.map((u) => (
                <div key={u.title} className={`lb-step${life && universalTitle(life.points, life.shops) === u.title ? " on" : ""}`}>
                  <span className="bn" lang="bn">{u.title}</span>
                  <em className="bn" lang="bn">{u.points === 0 ? "শুরু" : `${bn(u.points)} পয়েন্ট · ${bn(u.shops)}টি দোকান`}</em>
                </div>
              ))}
            </div>
            <div className="lb-badges">{FOOD_TITLES.map((f) => <span key={f.title} className="lb-chip bn" lang="bn">{f.title}</span>)}</div>
            <p className="lb-hint bn" lang="bn">কোনো খাবারের ৫টি রিভিউ বা দোকান যোগ করলেই সেই টাইটেল (কমপক্ষে ২টি আলাদা দোকানে)।</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
