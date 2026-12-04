"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, MapPin, ShieldCheck } from "lucide-react";
import Brand from "@/components/Brand";
import type { SearchResult } from "@/lib/api";
import { mapEmbedUrl, mapOpenUrl, mapQueryFor, priceLabel, safeUrl } from "@/lib/format";

function Header() {
  return (
    <header className="site-nav wrap">
      <Brand />
      <Link className="nav-cta" href="/">
        Home <ArrowLeft size={14} />
      </Link>
    </header>
  );
}

export default function ProductPage() {
  const [item, setItem] = useState<SearchResult | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = new URLSearchParams(window.location.search).get("item");
      const parsed = raw ? (JSON.parse(raw) as SearchResult | null) : null;
      setItem(parsed && typeof parsed === "object" && typeof parsed.name === "string" ? parsed : null);
    } catch {
      setItem(null);
    }
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <main className="site-shell">
        <Header />
        <section className="page-main wrap"><div className="loading-state">Loading product details…</div></section>
      </main>
    );
  }

  if (!item) {
    return (
      <main className="site-shell">
        <Header />
        <section className="page-main wrap">
          <Link className="back-link" href="/">← Back home</Link>
          <h1>Product details unavailable</h1>
          <p className="detail-muted">Open a product from a fresh search result to view its details.</p>
        </section>
      </main>
    );
  }

  const q = mapQueryFor(item);
  const hasProsCons = Boolean(item.advantages?.length || item.disadvantages?.length);

  return (
    <main className="site-shell">
      <Header />
      <section className="page-main wrap">
        <Link className="back-link" href="/search" onClick={(e) => { if (window.history.length > 1) { e.preventDefault(); window.history.back(); } }}>
          ← Back to search
        </Link>
        <div className="section-kicker">PRODUCT DISCOVERY · BANGLADESH</div>

        <div className="detail-layout" style={{ marginTop: 18 }}>
          <div className="detail-panel">
            <div className="result-topline">
              <span className="confidence"><ShieldCheck size={14} /> AI-ANALYZED LISTING</span>
              <span className="seller">{item.seller || "Public listing"}</span>
            </div>
            <h1 className="detail-title">{item.name}</h1>
            {item.description && <p className="detail-muted">{item.description}</p>}
            <div className="detail-price">{priceLabel(item.price, item.currency)}</div>
            <p className="detail-muted">Publicly listed price · Verify with seller before purchase</p>

            <div className="detail-row"><span>Seller</span><strong>{item.seller || "Not identified"}</strong></div>
            <div className="detail-row"><span>Location</span><strong>{item.location || "Not provided"}</strong></div>
            <div className="detail-row"><span>AI value score</span><strong>{item.value_score ?? "—"}/100</strong></div>
            <div className="detail-row"><span>Evidence reliability</span><strong>{item.reliability_score ?? "—"}/100</strong></div>
            <div className="detail-row"><span>Evidence confidence</span><strong>{item.evidence_confidence ?? "—"}%</strong></div>

            {item.explanation && (
              <>
                <h2 className="detail-h2">AI price fairness context</h2>
                <p className="detail-muted">{item.explanation}</p>
              </>
            )}

            {hasProsCons && (
              <>
                <h2 className="detail-h2">Pros &amp; cons breakdown</h2>
                {item.advantages?.map((x, i) => <p className="detail-muted" key={`a${i}`}>✓ {x}</p>)}
                {item.disadvantages?.map((x, i) => <p className="detail-muted" key={`d${i}`}>! {x}</p>)}
              </>
            )}
          </div>

          <aside className="detail-panel">
            <h2><MapPin size={17} /> Seller location map</h2>
            <p className="detail-muted">{item.location || "A precise shop address was not present in the available source data."}</p>
            <div className="detail-map">
              <iframe title="Seller map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={mapEmbedUrl(q)} />
            </div>
            <p className="detail-muted">
              This map searches for the seller and location text. It does not confirm the exact shop pin or calculate travel distance. Those require a verified address or coordinates.
            </p>
            <a className="detail-link" href={mapOpenUrl(q)} target="_blank" rel="noreferrer">
              Open in Google Maps <ExternalLink size={13} />
            </a>

            <h2 className="detail-h2">Evidence &amp; public sources</h2>
            {item.sources?.length ? (
              item.sources.map((s, i) => {
                const href = safeUrl(s.url);
                const label = s.name || s.title || "Source";
                return (
                  <p className="detail-muted" key={i}>
                    {href ? <a className="source-link" href={href} target="_blank" rel="noreferrer">{label} ↗</a> : label}
                    <br />
                    {s.snippet}
                  </p>
                );
              })
            ) : (
              <p className="detail-muted">No source links were attached to this listing.</p>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}
