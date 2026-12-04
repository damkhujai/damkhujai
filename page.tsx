"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, ArrowUpRight, BadgeCheck, Globe2, MapPin, MessageCircle, Search, Sparkles, Zap, ShieldCheck, MapPinned, Tag } from "lucide-react";
import { useRouter } from "next/navigation";
import LocationMap from "@/components/LocationMap";

const suggestions = ["Smartphone under ৳20,000", "Laptop for students", "Wireless earbuds", "Refrigerator"];

export default function Home() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("Dhaka, Bangladesh");
  const [locating, setLocating] = useState(false);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim()) return;
    router.push(`/search?q=${encodeURIComponent(query.trim())}&location=${encodeURIComponent(location.trim() || "Bangladesh")}`);
  }

  function useLocation() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setLocation(`${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`); setLocating(false); },
      () => { setLocating(false); setLocation("Dhaka, Bangladesh"); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <main className="site-shell">
      <header className="site-nav wrap">
        <a className="brand" href="/" aria-label="DAMKHUJ AI home"><span className="brand-mark"><img src="/damkhuj-ai-logo.svg" alt="" /></span><span className="brand-word">DAMKHUJ<span> AI</span><small>Bhai, Last koto rakhben?</small></span></a>
        <nav className="nav-links"><a href="/">Home</a><a href="#how-it-works">How It Works</a><a href="#about">About</a><a href="#contact">Contact</a></nav>
        <a className="nav-cta" href="#search">Start Searching <ArrowUpRight size={15}/></a>
      </header>

      <section className="hero wrap" id="search">
        <div className="hero-copy-block">
          <div className="eyebrow"><Sparkles size={14}/> YOUR AI-POWERED DEAL FINDER</div>
          <h1>Find the Best Deal.<br/><span>Pay the Right Price.</span></h1>
          <p>Stop wasting time comparing prices everywhere. Let AI search, analyze, and help you find the best value.</p>
          <div className="tagline-quote">“Bhai, Last koto rakhben?”</div>
        </div>
        <form className="search-panel stitch-search" onSubmit={search}>
          <label className="search-field"><Search size={20}/><span><small>WHAT ARE YOU LOOKING FOR?</small><input aria-label="What are you looking for?" value={query} onChange={e=>setQuery(e.target.value)} placeholder="e.g. iPhone 15, laptop under ৳60,000"/></span></label>
          <label className="search-field location-field"><MapPin size={19}/><span><small>YOUR LOCATION</small><input aria-label="Your location" value={location} onChange={e=>setLocation(e.target.value)} placeholder="Dhaka, Bangladesh"/></span><button type="button" className="locate-button" onClick={useLocation} title="Use my location"><MapPinned size={16}/></button></label>
          <button className="search-button" type="submit" disabled={!query.trim()}>Search <ArrowRight size={17}/></button>
        </form>
        <div className="popular-searches"><span>Popular:</span>{suggestions.map(x=><button key={x} onClick={()=>setQuery(x)}>{x}</button>)}</div>
        <LocationMap onLocationFound={setLocation} />
        <div className="hero-trust">
          <div><Sparkles/><b>AI-Powered Discovery</b></div><div><Tag/><b>Price Comparison</b></div><div><ShieldCheck/><b>Evidence-Based Results</b></div><div><MapPin/><b>Location-Based Discovery</b></div>
        </div>
      </section>

      <section className="how-section wrap" id="how-it-works">
        <div className="section-kicker">A SMARTER WAY TO SHOP</div><h2>Smarter Shopping Starts Here.</h2>
        <p className="section-intro">Built for Bangladeshi shoppers who want transparent pricing, real shop reliability, and shop locations before heading out.</p>
        <div className="steps-grid">
          <article className="step-card"><div className="step-top"><span>01</span><Search/></div><small>01 — SEARCH</small><h3>Tell us what you need.</h3><p>Enter a product, your budget in ৳, and your neighborhood in Dhaka, Chattogram, or anywhere in Bangladesh.</p></article>
          <article className="step-card"><div className="step-top"><span>02</span><Zap/></div><small>02 — ANALYZE</small><h3>Let AI connect the evidence.</h3><p>Relevant public listings are gathered and analyzed for prices, warranty details, seller information, and useful signals.</p></article>
          <article className="step-card"><div className="step-top"><span>03</span><MapPinned/></div><small>03 — DISCOVER</small><h3>Compare and choose.</h3><p>Compare available prices, evidence and seller locations. Open a dedicated map for each result before you visit.</p></article>
        </div>
      </section>

      <section className="map-promise wrap" id="about"><div className="map-promise-copy"><div className="section-kicker">LOCATION-FIRST DISCOVERY</div><h2>Every Shop Has Its Own Map.<br/><span>Every Claim Has Evidence.</span></h2><p>Instead of guessing whether a listing is nearby, DAMKHUJ AI keeps each result connected to its own seller location and source links. Map pins and distances are only shown when location information can be established.</p><div className="promise-stats"><div><strong>1:1</strong><span>Dedicated map per result</span></div><div><strong>৳ BDT</strong><span>Local Bangladeshi pricing</span></div><div><strong><BadgeCheck/></strong><span>Evidence-linked listings</span></div></div></div><div className="map-visual"><div className="map-grid-bg"/><div className="map-pin pin-a"><MapPin/></div><div className="map-pin pin-b"><MapPin/></div><div className="map-center"><Search/></div><div className="map-label">SHOP DISCOVERY <span>MAP VIEW</span></div><div className="map-route"/></div></section>

      <section className="bottom-cta wrap" id="contact"><div className="section-kicker">YOUR NEXT GREAT DEAL</div><h2>One search away.</h2><p>Search smarter. Compare better. Spend wisely.</p><a href="#search" className="primary-cta">Find My Best Deal <ArrowUpRight size={17}/></a></section>
      <footer className="site-footer"><div className="wrap footer-inner"><a className="brand" href="/"><span className="brand-mark"><img src="/damkhuj-ai-logo.svg" alt=""/></span><span className="brand-word">DAMKHUJ<span> AI</span><small>Bhai, Last koto rakhben?</small></span></a><span>Spend smarter. Choose better.</span><span>© 2026 DAMKHUJ AI</span></div></footer>
    </main>
  );
}