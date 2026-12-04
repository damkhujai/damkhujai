"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowLeft, Trash2 } from "lucide-react";
import Brand from "@/components/Brand";
import AccountMenu from "@/components/AccountMenu";
import { useUser } from "@/components/AuthBox";
import { CATEGORIES, PRICE_LEVELS } from "@/lib/sellers";
import { sb, supabaseReady, type Shop } from "@/lib/supabase";
import type { CategoryId, LatLng } from "@/lib/sellers";
import { subtypesOf } from "@/lib/subtypes";

const LocationPicker = dynamic(() => import("@/components/LocationPicker"), {
  ssr: false,
  loading: () => <div className="picker-map sm-map-loading">Loading map…</div>
});

const empty = { name: "", category: "food-court", sub: "", price: "", area: "", address: "", description: "", hours: "", phone: "", tags: "" };

export default function SellerPage() {
  const user = useUser();
  const [f, setF] = useState(empty);
  const [pos, setPos] = useState<LatLng | null>(null);
  const [pickerKey, setPickerKey] = useState(0);
  const [mine, setMine] = useState<Shop[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const load = useCallback(async () => {
    if (!user) return;
    const { data } = await sb().from("shops").select("*").eq("owner_id", user.id).order("created_at", { ascending: false });
    setMine((data as Shop[]) || []);
  }, [user]);
  useEffect(() => { if (user) load(); }, [user, load]);
  const [role, setRole] = useState<"owner" | "suggest">("owner");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!pos || !Number.isFinite(pos.lat) || !Number.isFinite(pos.lng)) return setMsg("Pick your shop location on the map first.");
    if (pos.lat < 20.5 || pos.lat > 26.8 || pos.lng < 88.0 || pos.lng > 92.8) return setMsg("That pin is outside Bangladesh. Move it onto your shop.");
    setBusy(true); setMsg("");
    const t = (v: string) => v.trim() || null;
    const { error } = await sb().from("shops").insert({
      owner_id: user.id, owner_email: user.email, is_owner: role === "owner", price_level: f.price ? Number(f.price) : null, name: f.name.trim(), category: f.category,
      lat: Math.round(pos.lat * 1e6) / 1e6, lng: Math.round(pos.lng * 1e6) / 1e6, area: t(f.area), address: t(f.address), description: t(f.description),
      hours: t(f.hours), phone: t(f.phone), tags: [...(f.sub ? [`sub:${f.sub}`] : []), ...f.tags.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 5)]
    });
    setBusy(false);
    if (error) return setMsg(error.message.includes("check constraint") ? "Check the name, and make sure the pin is inside Bangladesh." : error.message);
    setF(empty); setRole("owner"); setPos(null); setPickerKey((k) => k + 1); setMsg("Submitted. Your shop will appear on the map after the admin approves it.");
    load();
  }

  async function remove(id: string) {
    await sb().from("shops").delete().eq("id", id);
    load();
  }

  return (
    <main className="site-shell">
      <header className="site-nav wrap">
        <Brand />
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}><Link className="nav-cta" href="/map">Maps <ArrowLeft size={14} /></Link><AccountMenu /></div>
      </header>
      <section className="page-main wrap">
        <div className="page-heading"><div>
          <div className="section-kicker">LIST A STORE · OWNER DASHBOARD</div>
          <h1>Add your store to the map</h1>
          <p>Owners and shop-suggesters: submit a store here. It goes live once the admin approves it, and visitors can then rate and review it.</p>
        </div></div>

        {!supabaseReady() && <div className="inline-error">Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.</div>}
        {user === undefined && <div className="loading-state">Loading…</div>}
        {user === null && (
          <div className="detail-panel" style={{ maxWidth: 440 }}>
            <h2>Log in to add a store</h2>
            <p className="detail-muted">Sellers need to log in before adding a store to our map. Everyone uses the same login.</p>
            <Link className="primary-cta" href="/login?next=/seller">Log in / Sign up</Link>
          </div>
        )}

        {user && (
          <div className="detail-layout">
            <form className="detail-panel seller-form" onSubmit={submit}>
              <h2>New store</h2>
              <fieldset className="role-pick">
                <legend>I am… · আমি…</legend>
                <label className={role === "owner" ? "on" : ""}><input type="radio" name="role" checked={role === "owner"} onChange={() => setRole("owner")} /> <span><strong>I am the owner of this shop</strong><br />আমি এই দোকানের মালিক</span></label>
                <label className={role === "suggest" ? "on" : ""}><input type="radio" name="role" checked={role === "suggest"} onChange={() => setRole("suggest")} /> <span><strong>I want to suggest a shop</strong><br />আমি একটি দোকানের নাম প্রস্তাব করছি</span></label>
              </fieldset>
              <label>Store name *<input required minLength={2} maxLength={100} value={f.name} onChange={set("name")} /></label>
              <label>Category *<select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value, sub: "" })}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
              {subtypesOf(f.category as CategoryId).length > 0 && (
                <label>Type · ধরন<select value={f.sub} onChange={set("sub")}><option value="">Other / not listed</option>{subtypesOf(f.category as CategoryId).map((s) => <option key={s.id} value={s.id}>{s.bn} · {s.en}</option>)}</select></label>
              )}
              <div className="seller-field"><span className="detail-muted">Store location * (tap the map to place the pin)</span><LocationPicker key={pickerKey} value={pos} onChange={setPos} /></div>
              <label>Price range · দামের ধরন<select value={f.price} onChange={set("price")}><option value="">Not sure</option>{PRICE_LEVELS.map((p) => <option key={p.n} value={p.n}>{p.sign} {p.label} · {p.bn}</option>)}</select></label>
              <label>Area<input value={f.area} onChange={set("area")} placeholder="Banani" /></label>
              <label>Address<input value={f.address} onChange={set("address")} /></label>
              <label>Opening hours<input value={f.hours} onChange={set("hours")} placeholder="10am – 10pm" /></label>
              <label>Phone<input value={f.phone} onChange={set("phone")} /></label>
              <label>Tags (comma separated)<input value={f.tags} onChange={set("tags")} placeholder="biryani, halal" /></label>
              <label>Description<textarea rows={3} maxLength={400} value={f.description} onChange={set("description")} /></label>
              {msg && <p className="auth-msg">{msg}</p>}
              <button className="primary-cta" type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit for approval"}</button>
            </form>

            <div className="detail-panel">
              <h2>My stores & applications</h2>
              {mine.length === 0 && <p className="detail-muted">Nothing submitted yet.</p>}
              {mine.map((s) => (
                <div className="detail-row" key={s.id}>
                  <div><strong>{s.name}</strong><br /><span>{CATEGORIES.find((c) => c.id === s.category)?.short}</span>
                    {s.status === "rejected" && s.admin_note && <><br /><span>Admin: {s.admin_note}</span></>}</div>
                  <div><b className={`pill ${s.status}`}>{s.status}</b> <button className="icon-btn" aria-label="Delete" onClick={() => remove(s.id)}><Trash2 size={14} /></button></div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
