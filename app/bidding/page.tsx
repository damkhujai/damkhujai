"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Gavel, Gift, Store } from "lucide-react";
import Brand from "@/components/Brand";
import SiteMenu from "@/components/SiteMenu";
import Avatar from "@/components/Avatar";
import { LoginModal } from "@/components/FakeLogin";
import { useSite } from "@/lib/store";
import { useMounted } from "@/lib/useMounted";
import { bn, computeBoard, weekStart } from "@/lib/leaderboard";
import { PRIZE_WINNERS, SHARE, allWeeks, bidsOf, split, taka, weekLabel, weekState, type WeekState } from "@/lib/bidding";

const STATE: Record<WeekState, string> = { live: "চলছে", next: "আসছে", past: "শেষ" };

export default function BiddingPage() {
  const data = useSite();
  const mounted = useMounted();
  const [now] = useState(() => Date.now());
  const [picked, setPicked] = useState<number | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);

  const weeks = useMemo(() => allWeeks(data), [data]);
  const cur = weekStart(now);
  const ws = picked ?? (weeks.includes(cur) ? cur : weeks[0]);
  const rows = useMemo(() => (ws === undefined ? [] : bidsOf(data, ws)), [data, ws]);
  const top = rows[0];
  const money = top ? split(top.bid.amount) : null;
  const winners = useMemo(() => (ws === undefined ? [] : computeBoard(data, { from: ws, to: ws + 7 * 86400000 }).slice(0, PRIZE_WINNERS)), [data, ws]);
  const pct = (n: number) => bn(Math.round(n * 100));

  return (
    <main className="lb">
      <header className="home-head"><Brand /><SiteMenu /></header>

      <div className="lb-titlebar">
        <div className="lb-titlebar-in">
          <Link href="/" className="lb-back" aria-label="পেছনে যান"><ArrowLeft size={18} /></Link>
          <div>
            <h1 className="bn" lang="bn"><Gavel size={22} /> সাপ্তাহিক বিজ্ঞাপন বিড</h1>
            <p className="bn" lang="bn">দোকানের মালিকরা টাকায় বিড করেন, সবচেয়ে বেশি বিড পেলে সেই সপ্তাহের ব্যানার</p>
          </div>
          <span className="lb-note bn" lang="bn">প্রতিটি সপ্তাহ শনিবার থেকে শুক্রবার।</span>
        </div>
      </div>

      <div className="lb-grid">
        <div className="lb-main">
          <div className="lb-tabs" role="tablist" aria-label="বিডিং সপ্তাহ">
            {weeks.map((w) => (
              <button key={w} type="button" role="tab" aria-selected={w === ws} className={`bn${w === ws ? " on" : ""}`} lang="bn" onClick={() => setPicked(w)}>
                {weekLabel(w)}{mounted && <> · {STATE[weekState(w, now)]}</>}
              </button>
            ))}
          </div>

          {weeks.length === 0 && <div className="lb-empty-card"><p className="bn" lang="bn">এখনো কোনো বিডিং সপ্তাহ নেই।</p></div>}

          {top && money && (
            <section className="lb-hero" aria-label="সর্বোচ্চ বিড">
              <div className="lb-hero-who">
                <div>
                  <div className="lb-hero-tag bn" lang="bn"><Gavel size={15} /> সর্বোচ্চ বিড · ব্যানার পাচ্ছে</div>
                  <h2 className="bn" lang="bn">{top.shop.name}</h2>
                  <span className="lb-chip main bn" lang="bn">{taka(top.bid.amount)}</span>
                </div>
              </div>
              <div className="bid-split bn" lang="bn">
                <div><b>{taka(money.profit)}</b><span>লাভ ({pct(SHARE.profit)}%)</span></div>
                <div><b>{taka(money.prize)}</b><span>পুরস্কার ({pct(SHARE.prize)}%)</span></div>
              </div>
            </section>
          )}

          {ws !== undefined && rows.length === 0 && weeks.length > 0 && <div className="lb-empty-card"><p className="bn" lang="bn">এই সপ্তাহে এখনো কেউ বিড করেনি।</p></div>}

          <section className="lb-list">
            {rows.map(({ bid, shop }, i) => (
              <article key={bid.id} className={`lb-row${i === 0 ? " me" : ""}`}>
                <span className="lb-rank">{bn(i + 1)}</span>
                <div className="lb-row-main">
                  <h3 className="bn" lang="bn">{shop.name}</h3>
                  <span className="lb-titles">
                    {shop.area && <span className="lb-chip bn" lang="bn">{shop.area}</span>}
                    <span className="lb-chip bn" lang="bn"><Store size={11} /> {shop.listedBy === "public" ? "ভিজিটরের যোগ করা" : "বিক্রেতার দোকান"}</span>
                  </span>
                </div>
                <span className="lb-rowpts">{taka(bid.amount)}</span>
              </article>
            ))}
          </section>

          {top && (
            <section className="lb-card">
              <h3 className="bn" lang="bn"><Gift size={16} /> সপ্তাহের ভাউচার — {top.shop.name} থেকে ফ্রি প্রোডাক্ট</h3>
              <p className="lb-hint bn" lang="bn">এই সপ্তাহের টপ {bn(PRIZE_WINNERS)} কন্ট্রিবিউটর পাবেন ভাউচার। পুরস্কারের পুল {money ? taka(money.prize) : ""}।</p>
              {mounted && winners.length === 0 && <p className="lb-empty bn" lang="bn">এই সপ্তাহে এখনো কোনো কন্ট্রিবিউটর নেই।</p>}
              {mounted && winners.map((r, i) => (
                <div key={r.userId} className="lb-row" style={{ marginTop: 8 }}>
                  <span className="lb-rank">{bn(i + 1)}</span>
                  <Avatar name={r.name} src={r.avatar} />
                  <div className="lb-row-main"><h3>{r.name}</h3></div>
                  <span className="lb-chip main bn" lang="bn">ভাউচার</span>
                </div>
              ))}
            </section>
          )}
        </div>

        <aside className="lb-side">
          <div className="lb-card">
            <h3 className="bn" lang="bn"><Gavel size={16} /> কীভাবে কাজ করে</h3>
            <div className="lb-step bn" lang="bn"><span>দোকান ম্যাপে যোগ করুন</span><em>বিক্রেতা ও সাধারণ মানুষ, দুজনেই পারেন</em></div>
            <div className="lb-step bn" lang="bn"><span>প্রতি সপ্তাহে বিড করুন</span><em>দোকানের মালিক টাকায় অঙ্ক লেখেন</em></div>
            <div className="lb-step bn" lang="bn"><span>সর্বোচ্চ বিড ব্যানার পায়</span><em>ম্যাপের নিচে ও লিডারবোর্ডে</em></div>
            <div className="lb-step bn" lang="bn"><span>টাকার {pct(SHARE.profit)}% লাভ</span><em>বাকি {pct(SHARE.prize)}% পুরস্কার</em></div>
            <div className="lb-step bn" lang="bn"><span>টপ {bn(PRIZE_WINNERS)} কন্ট্রিবিউটর</span><em>সেই দোকানের ফ্রি প্রোডাক্ট ভাউচার</em></div>
            <button type="button" className="lb-go bn" lang="bn" style={{ marginTop: 12, cursor: "pointer", border: 0 }} onClick={() => setLoginOpen(true)}>আপনার দোকানের জন্য বিড করুন</button>
          </div>
        </aside>
      </div>
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </main>
  );
}
