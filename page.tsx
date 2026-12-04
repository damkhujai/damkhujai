"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Search, SlidersHorizontal } from "lucide-react";
import Brand from "@/components/Brand";
import ResultCard from "@/components/ResultCard";
import { searchProducts, type SearchResult } from "@/lib/api";

const SORTS = ["Best Value", "Lowest Price", "Highest Reliability"] as const;
type Sort = (typeof SORTS)[number];

export default function SearchPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("Dhaka, Bangladesh");
  const [heading, setHeading] = useState({ q: "", l: "Dhaka, Bangladesh" });
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sort, setSort] = useState<Sort>("Best Value");
  const requestId = useRef(0);

  const run = useCallback(async (q: string, l: string) => {
    if (!q.trim()) {
      setLoading(false);
      return;
    }
    const id = ++requestId.current; // ignore stale responses if the user searches again quickly
    setLoading(true);
    setError("");
    setResults([]);
    setHeading({ q: q.trim(), l: l.trim() || "Bangladesh" });
    try {
      const data = await searchProducts(q.trim(), l.trim());
      if (id !== requestId.current) return;
      setResults(data.results || []);
      if (!data.results?.length) setError(data.message || "No matching listings found. Try a more specific search.");
    } catch (e) {
      if (id !== requestId.current) return;
      setError(e instanceof Error ? e.message : "Search failed. Please try again.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const q = p.get("q") || "";
    const l = p.get("location") || "Dhaka, Bangladesh";
    setQuery(q);
    setLocation(l);
    void run(q, l);
  }, [run]);

  const sorted = useMemo(() => {
    const copy = [...results];
    if (sort === "Lowest Price") {
      copy.sort((a, b) => (typeof a.price === "number" ? a.price : Infinity) - (typeof b.price === "number" ? b.price : Infinity));
    }
    if (sort === "Highest Reliability") copy.sort((a, b) => (b.reliability_score ?? -1) - (a.reliability_score ?? -1));
    return copy;
  }, [results, sort]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    router.replace(`/search?q=${encodeURIComponent(query.trim())}&location=${encodeURIComponent(location.trim())}`);
    void run(query, location);
  }

  return (
    <main className="site-shell">
      <header className="site-nav wrap">
        <Brand />
        <Link className="nav-cta" href="/">Home <ArrowLeft size={14} /></Link>
      </header>
      <section className="page-main wrap">
        <Link className="back-link" href="/">← Back to home</Link>
        <form className="search-inline" onSubmit={submit}>
          <input aria-label="Search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a product or service" />
          <input aria-label="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
          <button type="submit" disabled={loading || !query.trim()}><Search size={15} /> Search</button>
        </form>

        <div className="page-heading">
          <div>
            <div className="section-kicker">AI DISCOVERY RESULTS</div>
            <h1>Results for “{heading.q}”</h1>
            <p>Public listings analyzed for {heading.l}. Each result has its own shop map and source evidence.</p>
          </div>
          {!loading && !error && <span className="detail-muted">{results.length} listings found</span>}
        </div>

        <div className="sort-row" role="group" aria-label="Sort results">
          <span><SlidersHorizontal size={13} /> Sort by:</span>
          {SORTS.map((x) => (
            <button type="button" key={x} className={sort === x ? "active" : ""} aria-pressed={sort === x} onClick={() => setSort(x)}>{x}</button>
          ))}
        </div>

        {loading ? (
          <div role="status" aria-live="polite">
            <p className="loading-state">Searching public sources and analyzing available evidence… this can take up to 30 seconds.</p>
            <div className="results-grid" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton-card" />)}
            </div>
          </div>
        ) : error ? (
          <div className="empty-state" role="alert">{error}</div>
        ) : (
          <div className="results-grid">
            {sorted.map((item, i) => <ResultCard key={item.id || item.name + i} item={item} index={i} />)}
          </div>
        )}

        <p className="disclaimer">
          AI-generated comparisons are estimates based on available public sources, not verified seller ratings. Prices and stock can change. Confirm directly with the seller. Maps and distance are approximate search aids unless verified coordinates are available.
        </p>
      </section>
      <footer className="site-footer">
        <div className="wrap footer-inner">
          <span>DAMKHUJ AI · Bhai, Last koto rakhben?</span>
          <span>Spend smarter. Choose better.</span>
        </div>
      </footer>
    </main>
  );
}
