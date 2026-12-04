"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, ArrowUpRight, BadgeCheck, Globe2, Github, MapPin, MessageCircle, Search, Sparkles, Zap } from "lucide-react";
import ResultCard from "@/components/ResultCard";
import { searchProducts, type SearchResult } from "@/lib/api";

const suggestions = ["Pizza", "Budget smartphone", "Laptop for students", "Wireless earbuds"];

export default function Home() {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("Dhaka, Bangladesh");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim() || loading) return;
    setLoading(true);
    setError("");
    setSearched(true);
    setResults([]);
    try {
      const data = await searchProducts(query.trim(), location.trim());
      setResults(data.results || []);
      if (!data.results?.length) setError(data.message || "No matches found yet. Try a more specific search.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <nav className="nav wrap">
        <a className="brand" href="#" aria-label="DAMKHUJ AI home"><img className="brand-logo" src="/damkhuj-ai-logo.svg" alt="" /><span>DAMKHUJ<span className="brand-ai"> AI</span><small>Bhai, Last koto rakhben?</small></span></a>
        <div className="nav-right"><span className="status-dot" /> Built for smarter spending <a href="#how-it-works">How it works <ArrowUpRight size={14} /></a></div>
      </nav>

      <section className="hero wrap">
        <div className="eyebrow"><Sparkles size={14} /> YOUR AI-POWERED VALUE FINDER</div>
        <h1>Don&apos;t just find it.<br /><span>Find the best value.</span></h1>
        <p className="hero-copy">One search. A clearer picture. We scan public information, compare real-world feedback, and help you make a smarter buying decision.</p>

        <form className="search-panel" onSubmit={handleSearch}>
          <div className="search-input-wrap"><Search size={21} /><input aria-label="What are you looking for?" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="What are you looking for? Try “best pizza under ৳500”" /></div>
          <div className="search-divider" />
          <div className="location-input"><MapPin size={17} /><input aria-label="Location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" /></div>
          <button className="search-button" type="submit" disabled={!query.trim() || loading}>{loading ? <span className="spinner" /> : <>Search <ArrowRight size={17} /></>}</button>
        </form>
        <div className="suggestions"><span>Try searching</span>{suggestions.map((item) => <button key={item} onClick={() => setQuery(item)}>{item}</button>)}</div>

        {error && <div className={results.length ? "inline-error" : "empty-state"}>{error}</div>}
        {loading && <div className="loading-state"><span className="spinner dark-spinner" /><div><strong>Looking across sources...</strong><p>Collecting listings and comparing available evidence.</p></div></div>}
        {results.length > 0 && <section className="results-section"><div className="results-heading"><div><span className="section-kicker">YOUR SEARCH RESULTS</span><h2>Options worth checking</h2></div><span>{results.length} matches</span></div><div className="results-grid">{results.map((item, index) => <ResultCard key={item.id || `${item.name}-${index}`} item={item} index={index} />)}</div><p className="disclaimer">Prices and reviews may change. Always verify details with the seller before purchasing.</p></section>}
        {searched && !loading && results.length === 0 && !error && <div className="empty-state">No results found. Try another search.</div>}
      </section>

      <section className="trust-strip"><div className="wrap trust-inner"><span>ONE SEARCH, MULTIPLE SIGNALS</span><div><Globe2 /> Public web</div><div><MessageCircle /> Community feedback</div><div><Github /> Developer sources</div><div><MapPin /> Local places</div></div></section>

      <section className="how-section wrap" id="how-it-works">
        <div className="section-kicker">A BETTER WAY TO DECIDE</div><h2>More than a list of links.</h2><p className="section-copy">DAMKHUJ AI brings scattered public information together so you can compare options with context.</p>
        <div className="steps-grid">
          <div className="step"><span className="step-icon"><Search /></span><span className="step-number">01 / DISCOVER</span><h3>Search naturally</h3><p>Tell us what you need, your budget, and where you want to find it.</p></div>
          <div className="step"><span className="step-icon"><Zap /></span><span className="step-number">02 / ANALYSE</span><h3>Connect the evidence</h3><p>Relevant public sources are gathered and checked for useful signals.</p></div>
          <div className="step"><span className="step-icon"><BadgeCheck /></span><span className="step-number">03 / COMPARE</span><h3>Choose with confidence</h3><p>See value, reliability, strengths and trade-offs side by side.</p></div>
        </div>
      </section>

      <footer className="footer"><div className="wrap footer-inner"><a className="brand" href="#" aria-label="DAMKHUJ AI home"><img className="brand-logo footer-logo" src="/damkhuj-ai-logo.svg" alt="" /><span>DAMKHUJ<span className="brand-ai"> AI</span><small>Bhai, Last koto rakhben?</small></span></a><span>Spend smarter. Choose better.</span><span>© 2026 DAMKHUJ AI</span></div></footer>
    </main>
  );
}
