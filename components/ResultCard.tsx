"use client";
import { useState } from "react";
import { ArrowUpRight, CheckCircle2, ExternalLink, MapPin, ShieldCheck, ThumbsUp, ThumbsDown, ChevronDown, ChevronUp, Navigation } from "lucide-react";
import type { SearchResult } from "@/lib/api";

function score(value?: number) { return typeof value === "number" ? Math.round(value) : "—"; }
function priceLabel(price: SearchResult["price"], currency = "BDT") {
  if (price === null || price === undefined || price === "") return "Price not listed";
  if (typeof price === "number") return new Intl.NumberFormat("en-BD", { style: "currency", currency, maximumFractionDigits: 0 }).format(price);
  return String(price);
}
export default function ResultCard({ item, index }: { item: SearchResult; index: number }) {
  const [mapOpen,setMapOpen]=useState(false);
  const mapQuery=[item.seller,item.location,"Bangladesh"].filter(Boolean).join(" ");
  const mapUrl=`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
  const detailUrl=`/product?item=${encodeURIComponent(JSON.stringify(item))}`;
  return <article className={`result-card ${index===0?"best":""}`}>
    <div className="result-topline"><span className="rank">#{String(index+1).padStart(2,"0")}</span><span className="seller">{item.seller||item.location||"Public listing"}</span>{item.evidence_confidence!==undefined&&<span className="confidence"><ShieldCheck size={13}/>{score(item.evidence_confidence)}% evidence</span>}</div>
    <div className="result-main"><div><h3>{item.name}</h3>{item.description&&<p className="result-description">{item.description}</p>}</div><div className="price-block"><strong>{priceLabel(item.price,item.currency)}</strong><span>publicly listed price</span></div></div>
    {item.explanation&&<p className="explanation">{item.explanation}</p>}
    <div className="score-row"><div className="score-box"><span>AI value score</span><strong>{score(item.value_score)}<small>/100</small></strong></div><div className="score-box"><span>Evidence reliability</span><strong>{score(item.reliability_score)}<small>/100</small></strong></div></div>
    {(item.advantages?.length||item.disadvantages?.length)?<div className="pros-cons">{!!item.advantages?.length&&<div><h4><ThumbsUp size={13}/> What looks good</h4>{item.advantages.slice(0,3).map((v,i)=><p key={i}><CheckCircle2 size={13}/>{v}</p>)}</div>}{!!item.disadvantages?.length&&<div><h4><ThumbsDown size={13}/> Things to check</h4>{item.disadvantages.slice(0,3).map((v,i)=><p key={i}>{v}</p>)}</div>}</div>:null}
    {!!item.sources?.length&&<div className="sources"><span>Evidence</span>{item.sources.slice(0,3).map((s,i)=><a key={i} href={s.url||"#"} target="_blank" rel="noreferrer">{s.name||s.title||`Source ${i+1}`} <ExternalLink size={11}/></a>)}</div>}
    <div className="card-bottom"><span><MapPin size={13}/>{item.location||"Location not specified"}</span><span>AI-assisted comparison <ArrowUpRight size={13}/></span></div>
    <div className="card-actions"><a className="detail-link" href={detailUrl}>View product details <ArrowUpRight size={13}/></a><button className="map-toggle" onClick={()=>setMapOpen(v=>!v)}><MapPin size={14}/>{mapOpen?"Hide shop map":"Shop location map"}{mapOpen?<ChevronUp size={13}/>:<ChevronDown size={13}/>}</button></div>
    {mapOpen&&<div className="map-panel"><iframe title={`Map search for ${item.seller||item.name}`} loading="lazy" src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery||"Bangladesh")}&output=embed`}/><div className="map-meta"><span>{item.location||"Seller address not provided in source data"} · Exact distance unavailable until a verified address and your location are known.</span><a href={mapUrl} target="_blank" rel="noreferrer">Open directions <Navigation size={12}/></a></div></div>}
  </article>;
}