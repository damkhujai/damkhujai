"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Award, Gift, MessageSquare, Star, Store, Trophy, Zap } from "lucide-react";
import Brand from "@/components/Brand";
import SiteMenu from "@/components/SiteMenu";
import Avatar from "@/components/Avatar";
import AdBanner from "@/components/AdBanner";
import { useSite } from "@/lib/store";
import { useMounted } from "@/lib/useMounted";
import { adWinner, PRIZE_WINNERS, split, taka } from "@/lib/bidding";
import { AREAS, FOOD_TITLES, POINTS, UNIVERSAL, bn, computeBoard, monthStart, weekStart, weeklyHero, type Row } from "@/lib/leaderboard";

type Period = "week" | "month" | "all";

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
  const data = useSite();
  const mounted = useMounted();
  const [period, setPeriod] = useState<Period>("week");
  const [area, setArea] = useState<string>("");
  const [now] = useState(() => Date.now());

  const wStart = weekStart(now);
  const from = period === "week" ? wStart : period === "month" ? monthStart(now) : undefined;
  const rows = useMemo(() => computeBoard(data, { from, area: area || undefined }), [data, from, area]);
  const hero = useMemo(() => weeklyHero(data, now), [data, now]);
  const prize = useMemo(() => adWinner(data, now), [data, now]);

  // Everything below depends on the current time, so it is drawn only in the browser (keeps server and browser HTML identical).
  const top3 = rows.slice(0, 3);
  const rest = rows.slice(3, 30);
  const podium = [top3[1], top3[0], top3[2]]; // 2nd · 1st · 3rd

  return (
    <main className="lb">
      <header className="home-head">
        <Brand />
        <SiteMenu />
      </header>

      <div className="lb-titlebar">
        <div className="lb-titlebar-in">
          <Link href="/" className="lb-back" aria-label="পেছনে যান"><ArrowLeft size={18} /></Link>
          <div>
            <h1 className="bn" lang="bn"><Trophy size={22} /> লিডারবোর্ড</h1>
            <p className="bn" lang="bn">যত বেশি দোকান ও রিভিউ, তত বেশি পয়েন্ট</p>
          </div>
          <span className="lb-note bn" lang="bn">{data.settings.leaderboardNote || "এই সপ্তাহ শনিবার থেকে শুক্রবার পর্যন্ত। প্রতি শনিবার নতুন করে শুরু।"}</span>
        </div>
      </div>

      <div className="lb-grid">
        <div className="lb-main">
          {mounted && hero && (
            <section className="lb-hero" aria-label="সপ্তাহের হিরো">
              <div className="lb-hero-who">
                <Avatar name={hero.name} src={hero.avatar} big />
                <div>
                  <div className="lb-hero-tag bn" lang="bn"><Award size={15} /> সপ্তাহের হিরো <span className="lb-count">{countdown(wStart + 7 * 86400000 - now)}</span></div>
                  <h2>{hero.name}</h2>
                  <Titles r={hero} />
                </div>
              </div>
            </section>
          )}

          <AdBanner />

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

          {!mounted && <p className="lb-empty bn" lang="bn">লোড হচ্ছে…</p>}

          {mounted && rows.length === 0 && (
            <div className="lb-empty-card">
              <p className="bn" lang="bn">{period === "week" ? "এই সপ্তাহে এখনো কেউ নেই।" : "এখানে এখনো কেউ নেই।"}</p>
            </div>
          )}

          {mounted && top3.length > 0 && (
            <section className="lb-podium">
              {podium.map((r, i) => {
                if (!r) return <div key={i} />;
                const rank = i === 1 ? 1 : i === 0 ? 2 : 3;
                return (
                  <div key={r.userId} className={`lb-pod r${rank}`}>
                    {rank === 1 ? <Award size={22} className="lb-crown" /> : <span className="lb-rankbadge">{bn(rank)}</span>}
                    <Avatar name={r.name} src={r.avatar} big={rank === 1} />
                    <strong className="lb-name">{r.name}</strong>
                    <span className="lb-pts bn" lang="bn">{bn(r.points)} পয়েন্ট</span>
                  </div>
                );
              })}
            </section>
          )}

          <section className="lb-list">
            {mounted && rest.map((r, i) => (
              <article key={r.userId} className="lb-row">
                <span className="lb-rank">{bn(i + 4)}</span>
                <Avatar name={r.name} src={r.avatar} />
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
          {mounted && prize && (
            <div className="lb-card">
              <h3 className="bn" lang="bn"><Gift size={16} /> এই সপ্তাহের ভাউচার</h3>
              <p className="lb-hint bn" lang="bn">এই সপ্তাহের টপ {bn(PRIZE_WINNERS)} কন্ট্রিবিউটর পাবেন {prize.shop.name} থেকে ফ্রি প্রোডাক্ট ভাউচার (পুল {taka(split(prize.bid.amount).prize)})।</p>
              <Link href="/bidding" className="lb-go bn" lang="bn" style={{ marginTop: 10 }}>বিড ও পুরস্কার দেখুন</Link>
            </div>
          )}
          <div className="lb-card">
            <h3 className="bn" lang="bn"><Zap size={16} /> কীভাবে পয়েন্ট পাবেন</h3>
            <div className="lb-earn bn" lang="bn"><span>দোকান যোগ করুন</span><b>{bn(POINTS.shop)} পয়েন্ট</b></div>
            <div className="lb-earn bn" lang="bn"><span>লিখিত রিভিউ</span><b>{bn(POINTS.review)} পয়েন্ট</b></div>
            <div className="lb-earn bn" lang="bn"><span>শুধু রেটিং</span><b>{bn(POINTS.rating)} পয়েন্ট</b></div>
          </div>

          <div className="lb-card">
            <h3 className="bn" lang="bn">টাইটেলসমূহ</h3>
            <div className="lb-ladder">
              {UNIVERSAL.map((u) => (
                <div key={u.title} className="lb-step">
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
