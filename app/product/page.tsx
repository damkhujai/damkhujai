"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, MapPin, ShieldCheck } from "lucide-react";
import type { SearchResult } from "@/lib/api";

function safeUrl(url?: string) {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

function Header() {
  return (
    <header className="site-nav wrap">
      <Link className="brand" href="/">
        <span className="brand-mark">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/damkhuj-ai-logo.svg" alt="" />
        </span>
        <span className="brand-word">
          DAMKHUJ<span> AI</span>
          <small>Bhai, Last koto rakhben?</small>
        </span>
      </Link>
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
        <section className="page-main wrap">
          <div className="loading-state">Loading product details…</div>
        </section>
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

  const q = [item.seller, item.location, "Bangladesh"].filter(Boolean).join(" ");
  const hasProsCons = Boolean(item.advantages?.length || item.disadvantages?.length);
  const price =
    typeof item.price === "number"
      ? new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(item.price)
      : item.price || "Price not listed";

  return (
    <main className="site-shell">
      <Header />
      <section className="page-main wrap">
        <Link className="back-link" href="/search">← Back to search</Link>
        <div className="section-kicker">PRODUCT DISCOVERY · BANGLADESH</div>

        <div className="detail-layout" style={{ marginTop: 18 }}>
          <div className="detail-panel">
            <div className="result-topline">
              <span className="confidence"><ShieldCheck size={14} /> AI-ANALYZED LISTING</span>
              <span className="seller">{item.seller || "Public listing"}</span>
            </div>

            <h1 style={{ font: "800 30px Manrope, sans-serif", margin: "18px 0 8px" }}>{item.name}</h1>
            {item.description && <p className="detail-muted">{item.description}</p>}

            <div className="detail-price" style={{ marginTop: 20 }}>{price}</div>
            <p className="detail-muted">Publicly listed price · Verify with seller before purchase</p>

            <div className="detail-row"><span>Seller</span><strong>{item.seller || "Not identified"}</strong></div>
            <div className="detail-row"><span>Location</span><strong>{item.location || "Not provided"}</strong></div>
            <div className="detail-row"><span>AI value score</span><strong>{item.value_score ?? "—"}/100</strong></div>
            <div className="detail-row"><span>Evidence reliability</span><strong>{item.reliability_score ?? "—"}/100</strong></div>
            <div className="detail-row"><span>Evidence confidence</span><strong>{item.evidence_confidence ?? "—"}%</strong></div>

            {item.explanation && (
              <>
                <h2 style={{ marginTop: 22 }}>AI price fairness context</h2>
                <p className="detail-muted">{item.explanation}</p>
              </>
            )}

            {hasProsCons && (
              <>
                <h2 style={{ marginTop: 24 }}>Pros &amp; cons breakdown</h2>
                {item.advantages?.map((x, i) => (
                  <p className="detail-muted" key={`a${i}`}>✓ {x}</p>
                ))}
                {item.disadvantages?.map((x, i) => (
                  <p className="detail-muted" key={`d${i}`}>! {x}</p>
                ))}
              </>
            )}
          </div>

          <aside className="detail-panel">
            <h2><MapPin size={17} /> Seller location map</h2>
            <p className="detail-muted">
              {item.location || "A precise shop address was not present in the available source data."}
            </p>
            <div className="detail-map">
              <iframe
                title="Seller map"
                loading="lazy"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(q || "Bangladesh")}&output=embed`}
              />
            </div>
            <p className="detail-muted">
              This map searches for the seller and location text. It does not confirm the exact shop pin or calculate travel distance. Those require a verified address or coordinates.
            </p>
            <a
              className="detail-link"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q || "Bangladesh")}`}
              target="_blank"
              rel="noreferrer"
            >
              Open in Google Maps <ExternalLink size={13} />
            </a>

            <h2 style={{ marginTop: 28 }}>Evidence &amp; public sources</h2>
            {item.sources?.length ? (
              item.sources.map((s, i) => {
                const href = safeUrl(s.url);
                const label = s.name || s.title || "Source";
                return (
                  <p className="detail-muted" key={i}>
                    {href ? (
                      <a href={href} target="_blank" rel="noreferrer">{label} ↗</a>
                    ) : (
                      label
                    )}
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
