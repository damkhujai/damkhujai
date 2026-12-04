"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Star, Trash2, X } from "lucide-react";
import Bi from "@/components/Bi";
import { useUser } from "@/components/AuthBox";
import { sb, type Review } from "@/lib/supabase";
import type { Seller } from "@/lib/sellers";

function Stars({ value, onPick, size = 18 }: { value: number; onPick?: (n: number) => void; size?: number }) {
  return (
    <span className="stars" role={onPick ? "radiogroup" : "img"} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = <Star size={size} className={n <= Math.round(value) ? "on" : ""} fill={n <= Math.round(value) ? "currentColor" : "none"} />;
        return onPick
          ? <button type="button" key={n} role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onPick(n)}>{icon}</button>
          : <span key={n}>{icon}</span>;
      })}
    </span>
  );
}

/** Rate & review a seller-added shop. Needs a login; owners cannot review their own shop (the database enforces this too). */
export default function ReviewModal({ seller, onClose, onChanged }: { seller: Seller | null; onClose: () => void; onChanged?: () => void }) {
  const user = useUser();
  const shopId = seller?.id.replace(/^u-/, "") ?? "";
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [isOwner, setIsOwner] = useState(false);

  const load = useCallback(async () => {
    if (!shopId) return;
    const { data } = await sb().from("reviews").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }).limit(50);
    setReviews((data as Review[]) || []);
  }, [shopId]);

  useEffect(() => { setMsg(""); setRating(0); setComment(""); if (shopId) load(); }, [shopId, load]);

  // Pre-fill the form with the person's existing review, and detect the shop's owner.
  const mine = user ? reviews.find((r) => r.user_id === user.id) : undefined;
  useEffect(() => { if (mine) { setRating(mine.rating); setComment(mine.comment ?? ""); } }, [mine?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!user || !shopId) return setIsOwner(false);
    sb().from("shops").select("owner_id").eq("id", shopId).maybeSingle().then(({ data }) => setIsOwner(data?.owner_id === user.id));
  }, [user, shopId]);

  useEffect(() => {
    if (!seller) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [seller, onClose]);

  if (!seller) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (rating < 1) return setMsg("Tap the stars to choose a rating.");
    setBusy(true); setMsg("");
    const { error } = await sb().from("reviews").upsert(
      { shop_id: shopId, user_id: user.id, user_email: user.email, rating, comment: comment.trim() || null, updated_at: new Date().toISOString() },
      { onConflict: "shop_id,user_id" }
    );
    setBusy(false);
    if (error) return setMsg(error.message.includes("row-level security") ? "You can't review this shop." : error.message);
    setMsg("Thanks! Your review is saved.");
    await load(); onChanged?.();
  }

  async function remove() {
    if (!mine) return;
    await sb().from("reviews").delete().eq("id", mine.id);
    setRating(0); setComment(""); setMsg("");
    await load(); onChanged?.();
  }

  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;

  return (
    <div className="modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={`Reviews for ${seller.name}`}>
        <button type="button" className="modal-x icon-btn" aria-label="Close" onClick={onClose}><X size={16} /></button>
        <h2>{seller.name}</h2>
        <div className="modal-avg">
          {reviews.length ? <><Stars value={avg} /> <b>{avg.toFixed(1)}</b> <span>({reviews.length} <Bi bn="রিভিউ" en={reviews.length === 1 ? "review" : "reviews"} />)</span></> : <span><Bi bn="এখনো কোনো রেটিং নেই" en="No ratings yet" /></span>}
        </div>

        {user === null && (
          <p className="detail-muted"><Link className="source-link" href="/login"><Bi bn="লগইন করুন" en="Log in" /></Link> <Bi bn="রিভিউ দিতে" en="to rate and review this store." /></p>
        )}
        {user && isOwner && <p className="detail-muted"><Bi bn="নিজের দোকানে রিভিউ দেওয়া যায় না" en="You can't review your own store." /></p>}
        {user && !isOwner && (
          <form className="review-form" onSubmit={submit}>
            <Stars value={rating} onPick={setRating} size={28} />
            <textarea rows={3} maxLength={500} placeholder="Write a short review (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
            {msg && <p className="auth-msg">{msg}</p>}
            <div className="card-actions">
              <button className="primary-cta" type="submit" disabled={busy}>{busy ? "Saving…" : mine ? "Update review" : "Submit review"}</button>
              {mine && <button type="button" className="icon-btn" aria-label="Delete my review" onClick={remove}><Trash2 size={14} /></button>}
            </div>
          </form>
        )}

        <div className="review-list">
          {reviews.map((r) => (
            <div className="review" key={r.id}>
              <div><Stars value={r.rating} size={14} /> <span className="detail-muted">{(r.user_email || "user").split("@")[0]} · {new Date(r.created_at).toLocaleDateString()}</span></div>
              {r.comment && <p>{r.comment}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
