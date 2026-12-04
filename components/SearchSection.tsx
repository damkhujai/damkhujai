"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import Bi from "@/components/Bi";
import ResultCard from "@/components/ResultCard";
import { searchProducts, type SearchResult } from "@/lib/api";

const SUGGESTIONS: { bn: string; en: string; q: string }[] = [
  { bn: "ঢাকায় ভালো বিরিয়ানি", en: "Good biryani in Dhaka", q: "ঢাকায় ভালো বিরিয়ানি" },
  { bn: "সেকেন্ড-হ্যান্ড জ্যাকেট", en: "Thrift jackets", q: "second hand jacket Dhaka" },
  { bn: "২০ হাজারের নিচে ফোন", en: "Phone under ৳20,000", q: "smartphone under 20000 taka" },
  { bn: "ফুচকা-চটপটি", en: "Fuchka & chotpoti", q: "fuchka chotpoti Dhaka" }
];

const SORTS = [
  { id: "value", bn: "সেরা মূল্য", en: "Best Value" },
  { id: "price", bn: "কম দাম", en: "Lowest Price" },
  { id: "trust", bn: "বেশি ভরসাযোগ্য", en: "Most Reliable" }
] as const;
type SortId = (typeof SORTS)[number]["id"];

export default function SearchSection({ location, onLocationChange }: { location: string; onLocationChange: (v: string) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [asked, setAsked] = useState<{ q: string; l: string } | null>(null);
  const [sort, setSort] = useState<SortId>("value");
  const requestId = useRef(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  const run = useCallback(async (q: string, l: string) => {
    if (!q.trim()) return;
    const id = ++requestId.current; // ignore stale responses if the visitor searches again quickly
    setLoading(true);
    setError("");
    setResults([]);
    setAsked({ q: q.trim(), l: l.trim() || "Bangladesh" });
    try {
      const data = await searchProducts(q.trim(), l.trim());
      if (id !== requestId.current) return;
      setResults(data.results || []);
      if (!data.results?.length) setError(data.message || "কিছু পাওয়া যায়নি — আরেকটু নির্দিষ্ট করে লিখুন · No matching listings found. Try a more specific search.");
    } catch (e) {
      if (id !== requestId.current) return;
      setError(e instanceof Error ? e.message : "সার্চ ব্যর্থ হয়েছে, আবার চেষ্টা করুন · Search failed. Please try again.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  // Old links like /search?q=... redirect to /?q=...; run them once on load.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const q = p.get("q");
    if (!q) return;
    const l = p.get("location") || "";
    setQuery(q);
    if (l) onLocationChange(l);
    void run(q, l || location);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!query.trim() || loading) return;
    void run(query, location);
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }

  const sorted = useMemo(() => {
    const copy = [...results];
    if (sort === "price") copy.sort((a, b) => (typeof a.price === "number" ? a.price : Infinity) - (typeof b.price === "number" ? b.price : Infinity));
    if (sort === "trust") copy.sort((a, b) => (b.reliability_score ?? -1) - (a.reliability_score ?? -1));
    return copy;
  }, [results, sort]);

  return (
    <section className="ss wrap" id="search" aria-label="সার্চ · Search">
      <div className="ss-head">
        <div className="section-kicker"><Bi bn="খুঁজে দেখুন" en="SEARCH" /></div>
        <h2><Bi bn="কী খুঁজছেন?" en="What are you looking for?" /></h2>
        <p className="ss-sub">
          <Sparkles size={13} />
          <Bi bn="ওয়েব সার্চ করে Tavily, আর Gemini বেছে সাজিয়ে দেয়" en="Web search by Tavily · filtered & ranked by Gemini" />
        </p>
      </div>

      <form className="ss-bar" onSubmit={submit}>
        <label className="ss-field ss-main">
          <Search size={20} />
          <input
            aria-label="What are you looking for?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="যেমন: গুলশানে সস্তা বিরিয়ানি · e.g. cheap biryani in Gulshan"
            maxLength={180}
          />
        </label>
        <label className="ss-field ss-loc">
          <MapPin size={18} />
          <input aria-label="Your location" value={location} onChange={(e) => onLocationChange(e.target.value)} placeholder="ঢাকা, বাংলাদেশ · Dhaka" />
        </label>
        <button className="ss-go" type="submit" disabled={!query.trim() || loading}>
          <Bi bn="খুঁজুন" en="Search" />
        </button>
      </form>

      <div className="popular-searches">
        <span><Bi bn="জনপ্রিয়" en="Popular" />:</span>
        {SUGGESTIONS.map((x) => (
          <button type="button" key={x.q} onClick={() => setQuery(x.q)}>
            <Bi bn={x.bn} en={x.en} sep=" / " />
          </button>
        ))}
      </div>

      <div ref={resultsRef} className="ss-results" style={{ scrollMarginTop: 16 }}>
        {asked && (
          <>
            <div className="page-heading ss-results-head">
              <div>
                <div className="section-kicker"><Bi bn="ফলাফল" en="RESULTS" /></div>
                <h3>
                  “{asked.q}”
                </h3>
                <p><Bi bn={`${asked.l}-এর জন্য বিশ্লেষণ করা হয়েছে`} en={`Analysed for ${asked.l}`} /></p>
              </div>
              {!loading && !error && (
                <span className="detail-muted"><Bi bn={`${results.length}টি ফলাফল`} en={`${results.length} listings`} /></span>
              )}
            </div>

            {!loading && !error && results.length > 1 && (
              <div className="sort-row" role="group" aria-label="Sort results">
                <span><SlidersHorizontal size={13} /> <Bi bn="সাজান" en="Sort" />:</span>
                {SORTS.map((x) => (
                  <button type="button" key={x.id} className={sort === x.id ? "active" : ""} aria-pressed={sort === x.id} onClick={() => setSort(x.id)}>
                    <Bi bn={x.bn} en={x.en} sep=" / " />
                  </button>
                ))}
              </div>
            )}

            {loading ? (
              <div role="status" aria-live="polite">
                <p className="loading-state">
                  <Bi bn="ওয়েব ঘেঁটে দেখা হচ্ছে… ৩০ সেকেন্ড পর্যন্ত লাগতে পারে।" en="Searching the web and ranking results… up to 30 seconds." />
                </p>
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
              <Bi
                bn="এআই-এর তুলনা পাবলিক সূত্রের ওপর ভিত্তি করা আন্দাজ, যাচাই করা রেটিং নয়। দাম ও স্টক বদলাতে পারে — যাওয়ার আগে বিক্রেতার সাথে নিশ্চিত হয়ে নিন।"
                en="AI comparisons are estimates from public sources, not verified ratings. Prices and stock change — confirm with the seller before you go."
                sep=" "
              />
            </p>
          </>
        )}
      </div>
    </section>
  );
}
