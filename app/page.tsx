"use client";

import Bi from "@/components/Bi";
import Brand from "@/components/Brand";
import HomeMap from "@/components/HomeMap";
import AdBanner from "@/components/AdBanner";
import SiteMenu from "@/components/SiteMenu";
import { SITE_NAME } from "@/lib/site";

export default function Home() {
  return (
    <main className="site-shell">
      {/* compact header: small logo + name on the left, leaderboard + menu on the right */}
      <header className="home-head wrap">
        <Brand />
        <SiteMenu />
      </header>

      {/* the map; every filter lives behind the single Filter button */}
      <div className="wrap home-map">
        <HomeMap />
      </div>

      {/* sponsored slot: only the leaderboard's number 1 can advertise here */}
      <div className="wrap">
        <AdBanner />
      </div>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <Brand />
          <span><Bi bn="ম্যাপ © Mapbox, OpenStreetMap ও Google Maps" en="Maps © Mapbox, OpenStreetMap & Google Maps" /></span>
          <span>© 2026 {SITE_NAME}</span>
        </div>
      </footer>
    </main>
  );
}
