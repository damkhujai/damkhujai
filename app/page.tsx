"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { LogIn, Store } from "lucide-react";
import Bi from "@/components/Bi";
import Brand, { TAGLINE } from "@/components/Brand";
import HomeMap from "@/components/HomeMap";
import SearchSection from "@/components/SearchSection";

export default function Home() {
  const [location, setLocation] = useState("Dhaka, Bangladesh");
  const [loginNote, setLoginNote] = useState(false);

  // Login is a placeholder for now: show a short "coming soon" note.
  useEffect(() => {
    if (!loginNote) return;
    const t = setTimeout(() => setLoginNote(false), 3000);
    return () => clearTimeout(t);
  }, [loginNote]);

  return (
    <main className="site-shell">
      {/* top bar: only the account actions, the brand lives in the hero below */}
      <div className="topbar wrap">
        <Link className="topbar-link" href="/seller">
          <Store size={15} /> <Bi bn="দোকান যোগ করুন" en="Add your shop" />
        </Link>
        <div className="login-wrap">
          <button type="button" className="login-btn" onClick={() => setLoginNote(true)}>
            <LogIn size={15} /> <Bi bn="লগইন" en="Login" />
          </button>
          {loginNote && (
            <div className="login-note" role="status">
              <Bi bn="লগইন শীঘ্রই আসছে" en="Login is coming soon" />
            </div>
          )}
        </div>
      </div>

      {/* 1 — logo, name, tagline */}
      <header className="hero wrap">
        <Image className="hero-logo" src="/deshi-map-logo.svg" alt="" width={96} height={96} unoptimized priority />
        <h1>DESHI <span>MAP</span></h1>
        <p className="hero-tagline bn" lang="bn">{TAGLINE}</p>
      </header>

      {/* 2 — the map, with our own filters (big) and Google filters (second line) on top */}
      <div className="wrap">
        <HomeMap onLocationFound={setLocation} />
      </div>

      {/* 3 — search box (Tavily + Gemini) and its results */}
      <SearchSection location={location} onLocationChange={setLocation} />

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <Brand />
          <span><Bi bn="ম্যাপ © Mapbox, OpenStreetMap ও Google Maps" en="Maps © Mapbox, OpenStreetMap & Google Maps" /></span>
          <span>© 2026 DESHI MAP</span>
        </div>
      </footer>
    </main>
  );
}
