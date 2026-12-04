"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Flag, Heart, Star, Trash2, X } from "lucide-react";
import Bi from "@/components/Bi";
import { useUser } from "@/components/AuthBox";
import { sb, type Report, type Review } from "@/lib/supabase";
import { priceSign, type Seller } from "@/lib/sellers";

export function Stars({ value, onPick, size = 18 }: { value: number; onPick?: (n: number) => void; size?: number }) {
  return (
    <span className="stars" role={onPick ? "radiogroup" : "img"} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = <Star size={size} className={n <= Math.round(value) ? "on" : ""} fill={n <= Math.round(value) ? "currentColor" : "none"} />;
        return onPick
          ? <button type="button" key={n} role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onPick(n === value ? 0 : n)}>{icon}</button>
          : <span key={n}>{icon}</span>;
      })}
    </span>
  );
}

const ASPECTS = [
  { key: "quality", bn: "পণ্যের মান", en: "Product quality" },
  { key: "affordability", bn: "দাম", en: "Affordability" },
  { key: "service", bn: "সেবা", en: "Customer service" }
] as const;
type AspectKey = (typeof ASPECTS)[number]["key"];

const REASONS: { id: Report["reason"]; label: string }[] = [
  { id: "wrong-location", label: "Wrong location · ভুল লোকেশন" },
  { id: "closed", label: "Closed / not there · বন্ধ" },
  { id: "wrong-info", label: "Wrong info (price, hours…) · ভুল তথ্য" },
  { id: "spam", label: "Spam or fake · স্প্যাম" },
  { id: "other", label: "Other · অন্যান্য" }
];

/** Shop card for seller-listed shops: ratings and reviews (overall + 3 aspects), save, report. */
export default function ReviewModal({ seller, onClose, onChanged }: { seller: Seller | null; onClose: () => void; onChanged?: () => void }) {
  const user = useUser();
  const shopId = seller?.id.replace(/^u-/, "") ?? "";
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(0);
  const [aspects, setAspects] = useState<Record<AspectKey, number>>({ quality: 0, affordability: 0, service: 0 });
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState<Report["reason"]>("wrong-info");
  const [details, setDetails] = useState("");
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    if (!shopId) return;
    const { data } = await sb().from("reviews").select("*").eq("shop_id", shopId).order("created_at", { ascending: false }).limit(50);
    setReviews((data as Review[]) || []);
  }, [shopId]);

  useEffect(() => {
    setMsg(""); setNote(""); setReporting(false); setRating(0); setComment(""); setAspects({ quality: 0, affordability: 0, service: 0 });
    if (shopId) load();
  }, [shopId, load]);

  const mine = user ? reviews.find((r) => r.user_id === user.id) : undefined;
  useEffect(() => {
    if (!mine) return;
    setRating(mine.rating); setComment(mine.comment ?? "");
    setAspects({ quality: mine.quality ?? 0, affordability: mine.affordability ?? 0, service: mine.service ?? 0 });
  }, [mine?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Is this person the owner? Have they saved this shop?
  useEffect(() => {
    if (!user || !shopId) { setIsOwner(false); setSaved(false); return; }
    sb().from("shops").select("owner_id,is_owner").eq("id", shopId).maybeSingle().then(({ data }) => setIsOwner(Boolean(data?.is_owner && data.owner_id === user.id)));
    sb().from("favorites").select("shop_id").eq("shop_id", shopId).eq("user_id", user.id).maybeSingle().then(({ data }) => setSaved(Boolean(data)));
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
    if (rating < 1) return setMsg("Tap the stars to choose an overall rating.");
    setBusy(true); setMsg("");
    const n = (v: number) => (v > 0 ? v : null);
    const { error } = await sb().from("reviews").upsert(
      { shop_id: shopId, user_id: user.id, user_email: user.email, rating, quality: n(aspects.quality), affordability: n(aspects.affordability), service: n(aspects.service), comment: comment.trim() || null, updated_at: new Date().toISOString() },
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
    setRating(0); setComment(""); setAspects({ quality: 0, affordability: 0, service: 0 }); setMsg("");
    await load(); onChanged?.();
  }

  async function toggleSave() {
    if (!user) return;
    if (saved) await sb().from("favorites").delete().eq("shop_id", shopId).eq("user_id", user.id);
    else await sb().from("favorites").insert({ shop_id: shopId, user_id: user.id });
    setSaved(!saved);
  }

  async function sendReport(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const { error } = await sb().from("reports").insert({ shop_id: shopId, reporter_id: user.id, reporter_email: user.email, reason, details: details.trim() || null });
    if (error) return setNote(error.message);
    setReporting(false); setDetails(""); setNote("Thanks, the admin will look at your report.");
  }

  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  const aspectAvg = (k: AspectKey) => {
    const v = reviews.map((r) => r[k]).filter((x): x is number => typeof x === "number");
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
  };

  return (
    <div className="modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={`Reviews for ${seller.name}`}>
        <button type="button" className="modal-x icon-btn" aria-label="Close" onClick={onClose}><X size={16} /></button>
        <h2>{seller.name}</h2>
        <p className="detail-muted" style={{ margin: 0 }}>
          {[seller.area, priceSign(seller.priceLevel), seller.hours].filter(Boolean).join(" · ")}
        </p>
        <div className="modal-avg">
          {reviews.length ? <><Stars value={avg} /> <b>{avg.toFixed(1)}</b> <span>({reviews.length} <Bi bn="রিভিউ" en={reviews.length === 1 ? "review" : "reviews"} />)</span></> : <span><Bi bn="এখনো কোনো রেটিং নেই" en="No ratings yet" /></span>}
        </div>
        {reviews.length > 0 && (
          <div className="aspect-avg">
            {ASPECTS.map((a) => aspectAvg(a.key) > 0 && <span key={a.key}><Bi bn={a.bn} en={a.en} sep=" " /> <b>{aspectAvg(a.key).toFixed(1)}</b></span>)}
          </div>
        )}

        {user && (
          <div className="modal-tools">
            <button type="button" className={`chip-btn${saved ? " on" : ""}`} onClick={toggleSave}><Heart size={14} fill={saved ? "currentColor" : "none"} /> {saved ? <Bi bn="সেভ করা" en="Saved" /> : <Bi bn="সেভ করুন" en="Save" />}</button>
            <button type="button" className="chip-btn" onClick={() => setReporting(!reporting)}><Flag size={14} /> <Bi bn="ভুল তথ্য জানান" en="Report" /></button>
          </div>
        )}
        {note && <p className="auth-msg">{note}</p>}
        {reporting && (
          <form className="review-form" onSubmit={sendReport}>
            <select className="note-input" style={{ marginTop: 0 }} value={reason} onChange={(e) => setReason(e.target.value as Report["reason"])}>
              {REASONS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
            <textarea rows={2} maxLength={500} placeholder="Details (optional)" value={details} onChange={(e) => setDetails(e.target.value)} />
            <button className="primary-cta" type="submit">Send report</button>
          </form>
        )}

        {user === null && (
          <p className="detail-muted"><Link className="source-link" href="/login"><Bi bn="লগইন করুন" en="Log in" /></Link> <Bi bn="রিভিউ দিতে, সেভ করতে" en="to rate, review and save this store." /></p>
        )}
        {user && isOwner && <p className="detail-muted"><Bi bn="নিজের দোকানে রিভিউ দেওয়া যায় না" en="You can't review your own store." /></p>}
        {user && !isOwner && (
          <form className="review-form" onSubmit={submit}>
            <div className="aspect-row"><span><Bi bn="সামগ্রিক" en="Overall" /> *</span><Stars value={rating} onPick={setRating} size={26} /></div>
            {ASPECTS.map((a) => (
              <div className="aspect-row" key={a.key}><span><Bi bn={a.bn} en={a.en} sep=" · " /></span><Stars value={aspects[a.key]} onPick={(v) => setAspects({ ...aspects, [a.key]: v })} size={20} /></div>
            ))}
            <textarea rows={3} maxLength={500} placeholder="Write a short review (optional) · রিভিউ লিখুন" value={comment} onChange={(e) => setComment(e.target.value)} />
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
