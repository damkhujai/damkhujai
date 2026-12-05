"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { updateSite, useSite } from "@/lib/store";
import { addFakeReviews, personName, uid } from "@/lib/fake";
import { Amount, Panel, type Say } from "@/components/admin/ui";

export default function ReviewsAdmin({ say, shopId, setShopId }: { say: Say; shopId: string; setShopId: (id: string) => void }) {
  const data = useSite();
  const [author, setAuthor] = useState("");
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [avg, setAvg] = useState("");
  const shop = data.shops.find((s) => s.id === shopId);
  const reviews = data.reviews.filter((r) => !shopId || r.shopId === shopId).sort((a, b) => b.createdAt - a.createdAt);
  const nameOf = (id: string) => data.shops.find((s) => s.id === id)?.name ?? "(deleted shop)";

  function add() {
    if (!shopId) return say("Choose a shop first.");
    updateSite((d) => ({ ...d, reviews: [...d.reviews, { id: uid(Math.random, "r"), shopId, author: author.trim() || personName(Math.random), rating: Number(rating), comment: comment.trim() || undefined, createdAt: Date.now() }] }));
    setAuthor(""); setComment(""); say("Review added.");
  }

  return (
    <div className="ad-stack">
      <Panel title="Reviews & ratings" hint="Choose a shop, then write a review by hand or generate a batch. Each shop's star rating is the average of its reviews unless you typed a fixed rating on the Shops tab.">
        <div className="ad-form" style={{ marginBottom: 12 }}>
          <label className="wide">Shop
            <select value={shopId} onChange={(e) => setShopId(e.target.value)}>
              <option value="">All shops (viewing only)</option>
              {[...data.shops].sort((a, b) => a.name.localeCompare(b.name)).map((s) => <option key={s.id} value={s.id}>{s.name}{s.area ? ` · ${s.area}` : ""}</option>)}
            </select>
          </label>
        </div>

        {shopId && (
          <>
            <div className="ad-form">
              <label>Reviewer name<input value={author} placeholder="random if empty" onChange={(e) => setAuthor(e.target.value)} /></label>
              <label>Stars<select value={rating} onChange={(e) => setRating(e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} {n}</option>)}</select></label>
              <label className="wide">Comment (optional)<input value={comment} maxLength={500} onChange={(e) => setComment(e.target.value)} /></label>
              <div className="ad-actions wide"><button type="button" className="primary-cta" onClick={add}>Add review to “{shop?.name}”</button></div>
            </div>

            <h3 style={{ marginTop: 18 }}>Generate reviews for this shop</h3>
            <div className="ad-form" style={{ marginBottom: 10 }}>
              <label>Typical rating
                <select value={avg} onChange={(e) => setAvg(e.target.value)}>
                  <option value="">Realistic mix</option><option value="5">Around 5 ★</option><option value="4">Around 4 ★</option><option value="3">Around 3 ★</option><option value="2">Around 2 ★</option>
                </select>
              </label>
            </div>
            <Amount label="reviews" onAdd={(n) => { updateSite((d) => addFakeReviews(d, n, shopId, Math.random, avg ? Number(avg) : undefined)); say(`Added ${n} fake reviews.`); }} />
          </>
        )}
      </Panel>

      <Panel title={`${shopId ? "This shop's reviews" : "All reviews"} (${reviews.length})`}>
        {reviews.length === 0 && <p className="detail-muted">No reviews.</p>}
        {reviews.slice(0, 80).map((r) => (
          <div className="detail-row" key={r.id}>
            <div><strong>{nameOf(r.shopId)}</strong> · ★ {r.rating}<br /><span>{r.author}{r.comment ? ` — ${r.comment}` : ""}</span></div>
            <button type="button" className="icon-btn" aria-label="Delete review" onClick={() => updateSite((d) => ({ ...d, reviews: d.reviews.filter((x) => x.id !== r.id) }))}><Trash2 size={14} /></button>
          </div>
        ))}
        {reviews.length > 80 && <p className="detail-muted">Showing the newest 80. Pick a shop to see its own list.</p>}
      </Panel>
    </div>
  );
}

