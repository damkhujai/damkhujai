"use client";

import { useState } from "react";
import AccountMenu from "@/components/AccountMenu";
import Bi from "@/components/Bi";
import Brand from "@/components/Brand";
import HomeMap from "@/components/HomeMap";
// Search is switched off for now. To bring it back, uncomment this import and the <SearchSection /> below.
// import SearchSection from "@/components/SearchSection";

export default function Home() {
  const [, setLocation] = useState("Dhaka, Bangladesh");

  return (
    <main className="site-shell">
      {/* compact header: small logo + name on the left, login / account on the right */}
      <header className="home-head wrap">
        <Brand />
        <AccountMenu />
      </header>

      {/* the map, with our own filters (big) and Google filters (second line) on top */}
      <div className="wrap home-map">
        <HomeMap onLocationFound={setLocation} />
      </div>

      {/* search box (Tavily + Gemini) — hidden for now; the component and /api/search are untouched */}
      {/* <SearchSection location={location} onLocationChange={setLocation} /> */}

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
