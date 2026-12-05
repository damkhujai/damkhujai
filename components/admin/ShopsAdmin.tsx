"use client";

import { useMemo, useState } from "react";
import { Check as CheckIcon, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { CATEGORIES, PRICE_LEVELS, type CategoryId } from "@/lib/sellers";
import { subtypesOf } from "@/lib/subtypes";
import { uid } from "@/lib/fake";
import { PLACES } from "@/lib/places";
import { ratingOf, updateSite, useSite } from "@/lib/store";
import type { Shop } from "@/lib/data";
import { num, Panel, type Say } from "@/components/admin/ui";

type Draft = { name: string; category: CategoryId; sub: string; price: string; area: string; address: string; description: string; hours: string; phone: string; tags: string; lat: string; lng: string; rating: string; count: string; hidden: boolean; listedBy: "seller" | "public" };

const blank = (): Draft => ({ name: "", category: "food-court", sub: subtypesOf("food-court")[0]?.id ?? "", price: "", area: "ধানমন্ডি", address: "", description: "", hours: "", phone: "", tags: "", lat: "23.7461", lng: "90.3742", rating: "", count: "", hidden: false, listedBy: "seller" });
const toDraft = (s: Shop): Draft => ({
  name: s.name, category: s.category, sub: s.sub ?? "", price: s.priceLevel ? String(s.priceLevel) : "", area: s.area ?? "", address: s.address ?? "", description: s.description ?? "",
  hours: s.hours ?? "", phone: s.phone ?? "", tags: (s.tags ?? []).join(", "), lat: String(s.lat), lng: String(s.lng),
  rating: typeof s.ratingOverride === "number" ? String(s.ratingOverride) : "", count: typeof s.countOverride === "number" ? String(s.countOverride) : "", hidden: Boolean(s.hidden), listedBy: s.listedBy ?? "seller"
});

function build(d: Draft, base?: Shop): Shop | string {
  const lat = Number(d.lat), lng = Number(d.lng);
  if (d.name.trim().length < 2) return "Enter the shop name (at least 2 characters).";
  if (!d.sub) return "Pick a type. Every shop needs one, because the type gives it its map icon.";
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 20.5 || lat > 26.8 || lng < 88.0 || lng > 92.8) return "Latitude / longitude must be a spot inside Bangladesh.";
  const rating = num(d.rating), count = num(d.count);
  if (rating !== null && (rating < 0 || rating > 5)) return "Rating must be between 0 and 5 (or empty).";
  if (count !== null && count < 0) return "Review count can't be negative.";
  const t = (v: string) => v.trim() || undefined;
  return {
    ...(base ?? { id: uid(Math.random, "s"), createdAt: Date.now() }),
    name: d.name.trim(), category: d.category, sub: d.sub, priceLevel: d.price ? Number(d.price) : undefined,
    area: t(d.area), address: t(d.address), description: t(d.description), hours: t(d.hours), phone: t(d.phone),
    tags: d.tags.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 6), lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6,
    ratingOverride: rating, countOverride: count === null ? null : Math.round(count), hidden: d.hidden, listedBy: d.listedBy
  };
}

function ShopForm({ draft, setDraft, onSave, onCancel, saveLabel }: { draft: Draft; setDraft: (d: Draft) => void; onSave: () => void; onCancel?: () => void; saveLabel: string }) {
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setDraft({ ...draft, [k]: e.target.value });
  const subs = subtypesOf(draft.category);
  function fromArea(i: string) {
    const a = PLACES[Number(i)];
    if (!a) return;
    const j = () => (Math.random() - 0.5) * 0.012;
    setDraft({ ...draft, area: a.bn, address: draft.address || `${a.bn}, ${a.cityBn}`, lat: (a.lat + j()).toFixed(6), lng: (a.lng + j()).toFixed(6) });
  }
  return (
    <div className="ad-form">
      <label className="wide">Name *<input value={draft.name} maxLength={100} onChange={set("name")} /></label>
      <label>Category<select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as CategoryId, sub: subtypesOf(e.target.value as CategoryId)[0]?.id ?? "" })}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
      {subs.length > 0 && <label>Type * (gives the map icon)<select value={draft.sub} onChange={set("sub")}><option value="">Choose a type…</option>{subs.map((x) => <option key={x.id} value={x.id}>{x.bn} · {x.en}</option>)}</select></label>}
      <label>Listed by<select value={draft.listedBy} onChange={(e) => setDraft({ ...draft, listedBy: e.target.value as "seller" | "public" })}><option value="seller">Seller (the shop owner)</option><option value="public">General person</option></select></label>
      <label>Price<select value={draft.price} onChange={set("price")}><option value="">Not set</option>{PRICE_LEVELS.map((p) => <option key={p.n} value={p.n}>{p.sign} {p.label}</option>)}</select></label>
      <label>Fill location from area<select value="" onChange={(e) => fromArea(e.target.value)}><option value="">Pick a place in Bangladesh…</option>{PLACES.map((a, i) => <option key={`${a.city}-${a.en}`} value={i}>{a.cityBn} · {a.bn} · {a.en}</option>)}</select></label>
      <label>Latitude<input inputMode="decimal" value={draft.lat} onChange={set("lat")} /></label>
      <label>Longitude<input inputMode="decimal" value={draft.lng} onChange={set("lng")} /></label>
      <label>Area<input value={draft.area} onChange={set("area")} /></label>
      <label>Address<input value={draft.address} onChange={set("address")} /></label>
      <label>Hours<input value={draft.hours} onChange={set("hours")} /></label>
      <label>Phone<input value={draft.phone} onChange={set("phone")} /></label>
      <label>Tags (comma separated)<input value={draft.tags} onChange={set("tags")} /></label>
      <label className="wide">Description<textarea rows={2} maxLength={400} value={draft.description} onChange={set("description")} /></label>
      <label>Rating shown (0–5, empty = average of reviews)<input inputMode="decimal" value={draft.rating} onChange={set("rating")} placeholder="auto" /></label>
      <label>Review count shown (empty = number of reviews)<input inputMode="numeric" value={draft.count} onChange={set("count")} placeholder="auto" /></label>
      <label className="check"><input type="checkbox" checked={draft.hidden} onChange={(e) => setDraft({ ...draft, hidden: e.target.checked })} /> Hide this shop from the map</label>
      <div className="ad-actions wide">
        <button type="button" className="primary-cta" onClick={onSave}><CheckIcon size={14} /> {saveLabel}</button>
        {onCancel && <button type="button" className="detail-link" onClick={onCancel}><X size={14} /> Cancel</button>}
      </div>
    </div>
  );
}

export default function ShopsAdmin({ say, goReviews }: { say: Say; goReviews: (shopId: string) => void }) {
  const data = useSite();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CategoryId | "">("");
  const [limit, setLimit] = useState(20);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Draft>(blank());
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return [...data.shops].sort((a, b) => b.createdAt - a.createdAt).filter((s) => (!cat || s.category === cat) && (!t || `${s.name} ${s.area ?? ""}`.toLowerCase().includes(t)));
  }, [data.shops, q, cat]);

  function create() {
    const r = build(draft);
    if (typeof r === "string") return setError(r);
    updateSite((d) => ({ ...d, shops: [r, ...d.shops] }));
    setError(""); setAdding(false); setDraft(blank()); say(`Added “${r.name}”.`);
  }
  function save(s: Shop) {
    const r = build(draft, s);
    if (typeof r === "string") return setError(r);
    updateSite((d) => ({ ...d, shops: d.shops.map((x) => (x.id === s.id ? r : x)) }));
    setError(""); setEditing(null); say(`Saved “${r.name}”.`);
  }
  function remove(s: Shop) {
    if (!confirm(`Delete “${s.name}” and its reviews?`)) return;
    updateSite((d) => ({ ...d, shops: d.shops.filter((x) => x.id !== s.id), reviews: d.reviews.filter((r) => r.shopId !== s.id) }));
    say("Shop deleted.");
  }

  return (
    <Panel title={`Shops (${data.shops.length})`} hint="Everything on the map. Hidden shops stay in the admin list but disappear from the map.">
      <div className="ad-actions" style={{ marginBottom: 12 }}>
        <button type="button" className="primary-cta" onClick={() => { setAdding(!adding); setEditing(null); setError(""); setDraft(blank()); }}><Plus size={14} /> {adding ? "Close" : "Add a shop"}</button>
        <input className="ad-search" placeholder="Search by name or area…" value={q} onChange={(e) => { setQ(e.target.value); setLimit(20); }} />
        <select className="ad-search" style={{ maxWidth: 190 }} value={cat} onChange={(e) => { setCat(e.target.value as CategoryId | ""); setLimit(20); }}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {adding && <div className="result-card" style={{ marginBottom: 14 }}><ShopForm draft={draft} setDraft={setDraft} onSave={create} onCancel={() => setAdding(false)} saveLabel="Add shop" /></div>}

      <div className="ad-stack">
        {list.slice(0, limit).map((s) => {
          const { avg, n } = ratingOf(s, data.reviews);
          return (
            <div className="result-card" key={s.id}>
              {editing === s.id ? (
                <ShopForm draft={draft} setDraft={setDraft} onSave={() => save(s)} onCancel={() => { setEditing(null); setError(""); }} saveLabel="Save" />
              ) : (
                <div className="detail-row" style={{ border: 0, padding: 0 }}>
                  <div>
                    <strong>{s.name}</strong> {s.hidden && <b className="pill rejected">hidden</b>} {s.fake && <b className="pill">fake</b>}<br />
                    <span>{CATEGORIES.find((c) => c.id === s.category)?.label}{s.area ? ` · ${s.area}` : ""} · ★ {avg > 0 ? avg.toFixed(1) : "–"} ({n})</span>
                  </div>
                  <div className="ad-actions">
                    <button type="button" className="icon-btn" title="Reviews" aria-label="Reviews" onClick={() => goReviews(s.id)}><Star size={14} /></button>
                    <button type="button" className="icon-btn" title="Edit" aria-label="Edit" onClick={() => { setEditing(s.id); setAdding(false); setDraft(toDraft(s)); setError(""); }}><Pencil size={14} /></button>
                    <button type="button" className="icon-btn" title="Delete" aria-label="Delete" onClick={() => remove(s)}><Trash2 size={14} /></button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {list.length === 0 && <p className="detail-muted">No shops match.</p>}
      {list.length > limit && <div className="ad-actions" style={{ marginTop: 12 }}><button type="button" className="detail-link" onClick={() => setLimit(limit + 30)}>Show more ({list.length - limit} left)</button></div>}
    </Panel>
  );
}

