"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, ChevronDown, ChevronUp, ExternalLink, MapPin, Navigation, ShieldCheck, ThumbsDown, ThumbsUp } from "lucide-react";
import Bi from "@/components/Bi";
import type { SearchResult } from "@/lib/api";
import { mapEmbedUrl, mapOpenUrl, mapQueryFor, priceLabel, safeUrl, score } from "@/lib/format";

export default function ResultCard({ item, index }: { item: SearchResult; index: number }) {
  const [mapOpen, setMapOpen] = useState(false);
  const mapQuery = mapQueryFor(item);
  const detailUrl = `/product?item=${encodeURIComponent(JSON.stringify(item))}`;
  const sources = (item.sources ?? []).map((s) => ({ ...s, href: safeUrl(s.url) })).filter((s) => s.href);

  return (
    <article className={`result-card ${index === 0 ? "best" : ""}`}>
      <div className="result-topline">
        <span className="rank">#{String(index + 1).padStart(2, "0")}</span>
        <span className="ai-badge"><Bi bn="এআই-খোঁজা · যাচাই হয়নি" en="AI-found · unverified" sep=" · " /></span>
        <span className="seller">{item.seller || item.location || "পাবলিক লিস্টিং · Public listing"}</span>
        {item.evidence_confidence !== undefined && (
          <span className="confidence"><ShieldCheck size={13} />{score(item.evidence_confidence)}% <Bi bn="প্রমাণ" en="evidence" sep=" " /></span>
        )}
      </div>

      <div className="result-main">
        <div>
          <h3>{item.name}</h3>
          {item.description && <p className="result-description">{item.description}</p>}
        </div>
        <div className="price-block">
          <strong>{priceLabel(item.price, item.currency)}</strong>
          <span><Bi bn="প্রকাশ্য দাম" en="publicly listed price" sep=" · " /></span>
        </div>
      </div>

      {item.explanation && <p className="explanation">{item.explanation}</p>}

      <div className="score-row">
        <div className="score-box"><span><Bi bn="ভ্যালু স্কোর" en="AI value score" sep=" · " /></span><strong>{score(item.value_score)}<small>/100</small></strong></div>
        <div className="score-box"><span><Bi bn="তথ্যের নির্ভরযোগ্যতা" en="Evidence reliability" sep=" · " /></span><strong>{score(item.reliability_score)}<small>/100</small></strong></div>
      </div>

      {(item.advantages?.length || item.disadvantages?.length) ? (
        <div className="pros-cons">
          {!!item.advantages?.length && (
            <div>
              <h4><ThumbsUp size={13} /> <Bi bn="ভালো দিক" en="What looks good" /></h4>
              {item.advantages.slice(0, 3).map((v, i) => <p key={i}><CheckCircle2 size={13} />{v}</p>)}
            </div>
          )}
          {!!item.disadvantages?.length && (
            <div>
              <h4><ThumbsDown size={13} /> <Bi bn="যা দেখে নিন" en="Things to check" /></h4>
              {item.disadvantages.slice(0, 3).map((v, i) => <p key={i}>{v}</p>)}
            </div>
          )}
        </div>
      ) : null}

      {sources.length > 0 && (
        <div className="sources">
          <span><Bi bn="সূত্র" en="Evidence" sep=" · " /></span>
          {sources.slice(0, 3).map((s, i) => (
            <a key={i} href={s.href} target="_blank" rel="noreferrer">
              {s.name || s.title || `Source ${i + 1}`} <ExternalLink size={11} />
            </a>
          ))}
        </div>
      )}

      <div className="card-bottom">
        <span><MapPin size={13} />{item.location || "ঠিকানা নেই · Location not specified"}</span>
        <span><Bi bn="এআই-সহায়তায় তুলনা" en="AI-assisted" sep=" · " /> <ArrowUpRight size={13} /></span>
      </div>

      <div className="card-actions">
        <Link className="detail-link" href={detailUrl}><Bi bn="বিস্তারিত দেখুন" en="Details" /> <ArrowUpRight size={13} /></Link>
        <button type="button" className="map-toggle" aria-expanded={mapOpen} onClick={() => setMapOpen((v) => !v)}>
          <MapPin size={14} />
          {mapOpen ? <Bi bn="ম্যাপ লুকান" en="Hide map" /> : <Bi bn="দোকানের ম্যাপ" en="Shop map" />}
          {mapOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      </div>

      {mapOpen && (
        <div className="map-panel">
          <iframe title={`Map search for ${item.seller || item.name}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={mapEmbedUrl(mapQuery)} />
          <div className="map-meta">
            <span>{item.location || "ঠিকানা দেওয়া নেই · Seller address not in source data"} · সঠিক দূরত্ব বলা যাচ্ছে না · Exact distance unavailable.</span>
            <a href={mapOpenUrl(mapQuery)} target="_blank" rel="noreferrer"><Bi bn="দিকনির্দেশ" en="Directions" /> <Navigation size={12} /></a>
          </div>
        </div>
      )}
    </article>
  );
}
