import { ArrowUpRight, CheckCircle2, ExternalLink, MapPin, ShieldCheck, ThumbsDown, ThumbsUp } from "lucide-react";
import type { SearchResult } from "@/lib/api";

function score(value?: number) {
  if (typeof value !== "number") return "—";
  return `${Math.round(value)}`;
}

function priceLabel(price: SearchResult["price"], currency = "BDT") {
  if (price === null || price === undefined || price === "") return "Price not listed";
  if (typeof price === "number") return new Intl.NumberFormat("en-BD", { style: "currency", currency, maximumFractionDigits: 0 }).format(price);
  return String(price);
}

export default function ResultCard({ item, index }: { item: SearchResult; index: number }) {
  return (
    <article className="result-card">
      <div className="result-topline">
        <span className="rank">0{index + 1}</span>
        <span className="seller">{item.seller || item.location || "Public listing"}</span>
        {item.evidence_confidence !== undefined && <span className="confidence"><ShieldCheck size={13} /> {score(item.evidence_confidence)}% evidence</span>}
      </div>
      <div className="result-main">
        <div>
          <h3>{item.name}</h3>
          {item.description && <p className="result-description">{item.description}</p>}
        </div>
        <div className="price-block">
          <strong>{priceLabel(item.price, item.currency)}</strong>
          <span>listed price</span>
        </div>
      </div>
      {item.explanation && <p className="explanation">{item.explanation}</p>}
      <div className="score-row">
        <div className="score-box"><span>Value score</span><strong>{score(item.value_score)}<small>/100</small></strong></div>
        <div className="score-box"><span>Reliability</span><strong>{score(item.reliability_score)}<small>/100</small></strong></div>
      </div>
      {(item.advantages?.length || item.disadvantages?.length) ? (
        <div className="pros-cons">
          {item.advantages && item.advantages.length > 0 && <div><h4><ThumbsUp size={14} /> What looks good</h4>{item.advantages.slice(0, 3).map((v, i) => <p key={i}><CheckCircle2 size={13} />{v}</p>)}</div>}
          {item.disadvantages && item.disadvantages.length > 0 && <div><h4><ThumbsDown size={14} /> Things to check</h4>{item.disadvantages.slice(0, 3).map((v, i) => <p key={i}>{v}</p>)}</div>}
        </div>
      ) : null}
      {item.sources && item.sources.length > 0 && <div className="sources"><span>Evidence</span>{item.sources.slice(0, 4).map((source, i) => <a key={i} href={source.url || "#"} target="_blank" rel="noreferrer">{source.name || source.title || `Source ${i + 1}`} <ExternalLink size={11} /></a>)}</div>}
      <div className="card-bottom"><span><MapPin size={13} /> {item.location || "Bangladesh"}</span><span>AI-assisted comparison <ArrowUpRight size={13} /></span></div>
    </article>
  );
}
