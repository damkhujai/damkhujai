"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import Bi from "@/components/Bi";
import { Star } from "lucide-react";
import { ratingOf, useSite } from "@/lib/store";
import { priceSign, type Seller } from "@/lib/sellers";

export function Stars({ value, size = 18 }: { value: number; size?: number }) {
  return (
    <span className="stars" role="img" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n}><Star size={size} className={n <= Math.round(value) ? "on" : ""} fill={n <= Math.round(value) ? "currentColor" : "none"} /></span>
      ))}
    </span>
  );
}

/** A shop's ratings and reviews. Read-only: every review is created in the admin portal. */
export default function ReviewModal({ seller, onClose }: { seller: Seller | null; onClose: () => void }) {
  const data = useSite();

  useEffect(() => {
    if (!seller) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [seller, onClose]);

  if (!seller) return null;
  const shop = data.shops.find((s) => s.id === seller.id);
  const reviews = data.reviews.filter((r) => r.shopId === seller.id).sort((a, b) => b.createdAt - a.createdAt).slice(0, 50);
  const { avg, n } = shop ? ratingOf(shop, data.reviews) : { avg: 0, n: 0 };

  return (
    <div className="modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={`Reviews for ${seller.name}`}>
        <button type="button" className="modal-x icon-btn" aria-label="Close" onClick={onClose}><X size={16} /></button>
        <h2>{seller.name}</h2>
        <p className="detail-muted" style={{ margin: 0 }}>{[seller.area, priceSign(seller.priceLevel), seller.hours].filter(Boolean).join(" · ")}</p>
        <div className="modal-avg">
          {n > 0 && avg > 0
            ? <><Stars value={avg} /> <b>{avg.toFixed(1)}</b> <span>({n} <Bi bn="রিভিউ" en={n === 1 ? "review" : "reviews"} />)</span></>
            : <span><Bi bn="এখনো কোনো রেটিং নেই" en="No ratings yet" /></span>}
        </div>
        <div className="review-list">
          {reviews.length === 0 && <p className="detail-muted"><Bi bn="এখনো কোনো রিভিউ নেই" en="No reviews yet" /></p>}
          {reviews.map((r) => (
            <div className="review" key={r.id}>
              <div><Stars value={r.rating} size={14} /> <span className="detail-muted">{r.author} · {new Date(r.createdAt).toLocaleDateString()}</span></div>
              {r.comment && <p>{r.comment}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
