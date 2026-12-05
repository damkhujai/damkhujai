"use client";

import { useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, LogOut } from "lucide-react";
import Brand from "@/components/Brand";
import SiteMenu from "@/components/SiteMenu";
import { adminLogin, adminLogout, useIsAdmin } from "@/lib/adminAuth";
import GeneratorAdmin from "@/components/admin/GeneratorAdmin";
import ShopsAdmin from "@/components/admin/ShopsAdmin";
import ReviewsAdmin from "@/components/admin/ReviewsAdmin";
import LeaderboardAdmin from "@/components/admin/LeaderboardAdmin";
import PagesAdmin from "@/components/admin/PagesAdmin";
import SettingsAdmin from "@/components/admin/SettingsAdmin";
import DataAdmin from "@/components/admin/DataAdmin";
import AdAdmin from "@/components/admin/AdAdmin";
import BiddingAdmin from "@/components/admin/BiddingAdmin";

const TABS = [
  { id: "fake", label: "Fake data" },
  { id: "shops", label: "Shops" },
  { id: "reviews", label: "Reviews" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "bidding", label: "Bidding" },
  { id: "ad", label: "Advertisement" },
  { id: "pages", label: "Pages" },
  { id: "settings", label: "Filters & text" },
  { id: "data", label: "Publish / backup" }
] as const;
type TabId = (typeof TABS)[number]["id"];

function Gate() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  return (
    <form className="auth-box" onSubmit={(e) => { e.preventDefault(); if (!adminLogin(pw)) { setErr("Wrong password."); setPw(""); } }}>
      <h2>Admin log in</h2>
      <label>Password<input type="password" autoFocus required value={pw} onChange={(e) => { setPw(e.target.value); setErr(""); }} autoComplete="current-password" /></label>
      {err && <p className="auth-msg" role="alert">{err}</p>}
      <button className="primary-cta" type="submit">Log in</button>
    </form>
  );
}

export default function AdminPage() {
  const isAdmin = useIsAdmin();
  const [tab, setTab] = useState<TabId>("fake");
  const [msg, setMsg] = useState("");
  const [reviewShop, setReviewShop] = useState("");

  const timer = useRef<number | undefined>(undefined);
  const say = (m: string) => { setMsg(m); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setMsg(""), 4000); };

  return (
    <main className="site-shell">
      <header className="site-nav wrap">
        <Brand />
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Link className="nav-cta" href="/">Map <ArrowLeft size={14} /></Link>
          <SiteMenu />
        </div>
      </header>
      <section className="page-main wrap">
        <div className="page-heading"><div>
          <div className="section-kicker">ADMIN</div>
          <h1>Control panel</h1>
          <p>Everything on the site is fake data you control from here: shops, reviews, ratings, the leaderboard, pages and which filters show.</p>
        </div></div>

        {!isAdmin ? <Gate /> : (
          <>
            <div className="sm-tabs" role="tablist" aria-label="Admin sections">
              {TABS.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "active" : ""} style={{ "--c": "var(--green)" } as CSSProperties} onClick={() => setTab(t.id)}>{t.label}</button>
              ))}
              <button type="button" className="detail-link" onClick={adminLogout}><LogOut size={14} /> Log out</button>
            </div>

            {msg && <div className="ad-ok" role="status">{msg}</div>}

            {tab === "fake" && <GeneratorAdmin say={say} />}
            {tab === "shops" && <ShopsAdmin say={say} goReviews={(id) => { setReviewShop(id); setTab("reviews"); }} />}
            {tab === "reviews" && <ReviewsAdmin say={say} shopId={reviewShop} setShopId={setReviewShop} />}
            {tab === "leaderboard" && <LeaderboardAdmin say={say} />}
            {tab === "bidding" && <BiddingAdmin say={say} />}
            {tab === "ad" && <AdAdmin say={say} />}
            {tab === "pages" && <PagesAdmin say={say} />}
            {tab === "settings" && <SettingsAdmin say={say} />}
            {tab === "data" && <DataAdmin say={say} />}
          </>
        )}
      </section>
    </main>
  );
}
