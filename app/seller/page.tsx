"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LocateFixed, Trash2 } from "lucide-react";
import Brand from "@/components/Brand";
import AuthBox, { useUser } from "@/components/AuthBox";
import { CATEGORIES } from "@/lib/sellers";
import { sb, supabaseReady, type Shop } from "@/lib/supabase";

const empty = { name: "", category: "food-court", lat: "", lng: "", area: "", address: "", description: "", hours: "", phone: "", tags: "" };

export default function SellerPage() {
  const user = useUser();
  const [f, setF] = useState(empty);
  const [mine, setMine] = useState<Shop[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const [isAdmin, setIsAdmin] = useState(false);
  const load = useCallback(async () => {
    if (!user) return;
    const { data } = await sb().from("shops").select("*").eq("owner_id", user.id).order("created_at", { ascending: false });
    setMine((data as Shop[]) || []);
  }, [user]);
  useEffect(() => {
    if (!user) return setIsAdmin(false);
    load();
    sb().from("admins").select("email").then(({ data }) => setIsAdmin(Boolean(data && data.length)));
  }, [user, load]);

  function here() {
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => setF((p) => ({ ...p, lat: coords.latitude.toFixed(6), lng: coords.longitude.toFixed(6) })),
      () => setMsg("Couldn't get your location. Enter the coordinates manually."),
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true); setMsg("");
    const t = (v: string) => v.trim() || null;
    const { error } = await sb().from("shops").insert({
      owner_id: user.id, owner_email: user.email, name: f.name.trim(), category: f.category,
      lat: Number(f.lat), lng: Number(f.lng), area: t(f.area), address: t(f.address), description: t(f.description),
      hours: t(f.hours), phone: t(f.phone), tags: f.tags.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 6)
    });
    setBusy(false);
    if (error) return setMsg(error.message.includes("check constraint") ? "Check the name, and make sure the pin is inside Bangladesh." : error.message);
    setF(empty); setMsg("Submitted. Your shop will appear on the map after the admin approves it.");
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
        <Link className="nav-cta" href="/map">Maps <ArrowLeft size={14} /></Link>
      </header>
      <section className="page-main wrap">
        <div className="page-heading"><div>
          <div className="section-kicker">SELLER PORTAL</div>
          <h1>Add your shop to the map</h1>
          <p>Log in, submit your shop, and it goes live once the admin approves it.</p>
        </div>{isAdmin && <Link className="nav-cta" href="/admin">Open admin panel</Link>}{user && <button className="auth-switch" onClick={() => sb().auth.signOut()}>Log out ({user.email})</button>}</div>

        {!supabaseReady() && <div className="inline-error">Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.</div>}
        {user === undefined && <div className="loading-state">Loading…</div>}
        {user === null && <AuthBox allowSignup title="Seller log in" />}

        {user && (
          <div className="detail-layout">
            <form className="detail-panel seller-form" onSubmit={submit}>
              <h2>New shop</h2>
              <label>Shop name *<input required minLength={2} maxLength={100} value={f.name} onChange={set("name")} /></label>
              <label>Category *<select value={f.category} onChange={set("category")}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
              <div className="row2">
                <label>Latitude *<input required inputMode="decimal" value={f.lat} onChange={set("lat")} placeholder="23.7808" /></label>
                <label>Longitude *<input required inputMode="decimal" value={f.lng} onChange={set("lng")} placeholder="90.4167" /></label>
              </div>
              <button type="button" className="sm-locate" onClick={here}><LocateFixed size={14} /> Use my current location</button>
              <p className="detail-muted">Tip: in Google Maps, right-click your shop and click the coordinates to copy them.</p>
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
              <h2>My applications</h2>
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
