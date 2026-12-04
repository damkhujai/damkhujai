"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Trash2, X } from "lucide-react";
import Brand from "@/components/Brand";
import AccountMenu from "@/components/AccountMenu";
import { useUser } from "@/components/AuthBox";
import { CATEGORIES } from "@/lib/sellers";
import { sb, supabaseReady, type Report, type Review, type Shop } from "@/lib/supabase";

export default function AdminPage() {
  const user = useUser();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [tab, setTab] = useState<Shop["status"]>("pending");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [section, setSection] = useState<"shops" | "reviews" | "reports">("shops");
  const [reviews, setReviews] = useState<(Review & { shops: { name: string } | null })[]>([]);
  const [reports, setReports] = useState<(Report & { shops: { name: string } | null })[]>([]);

  const load = useCallback(async () => {
    const { data, error } = await sb().from("shops").select("*").order("created_at", { ascending: false });
    if (error) setError(`Couldn't load shops: ${error.message}`);
    setShops((data as Shop[]) || []);
    const [rv, rp] = await Promise.all([
      sb().from("reviews").select("*, shops(name)").order("created_at", { ascending: false }).limit(100),
      sb().from("reports").select("*, shops(name)").order("created_at", { ascending: false }).limit(100)
    ]);
    setReviews((rv.data as unknown as typeof reviews) || []);
    setReports((rp.data as unknown as typeof reports) || []);
  }, []);

  useEffect(() => {
    if (!user) return setIsAdmin(null);
    sb().from("admins").select("email").then(({ data, error }) => {
      if (error) setError(`Admin check failed: ${error.message}. Run supabase/fix-admin-approval.sql in the Supabase SQL Editor.`);
      const ok = Boolean(data && data.length);
      setIsAdmin(ok);
      if (ok) load();
    });
  }, [user, load]);

  async function decide(id: string, status: Shop["status"]) {
    setError(""); setBusyId(id);
    const note = notes[id]?.trim() || null;
    // 1) Normal update. `.select()` tells us whether a row was really changed (RLS blocks silently otherwise).
    const first = await sb().from("shops").update({ status, admin_note: note }).eq("id", id).select("id");
    let failure = first.error?.message || (first.data && first.data.length === 0 ? "The database refused the change (no row updated)." : "");
    // 2) Fallback: the admin-only database function from supabase/fix-admin-approval.sql.
    if (failure) {
      const rpc = await sb().rpc("admin_set_shop_status", { p_id: id, p_status: status, p_note: note });
      if (!rpc.error) failure = "";
      else failure = `${failure} (${rpc.error.message}). Run supabase/fix-admin-approval.sql in the Supabase SQL Editor, then try again.`;
    }
    setBusyId(null);
    if (failure) setError(`Could not ${status === "approved" ? "approve" : status === "rejected" ? "reject" : "update"} this shop: ${failure}`);
    await load();
  }
  async function remove(id: string) {
    if (!confirm("Delete this shop permanently?")) return;
    const { error } = await sb().from("shops").delete().eq("id", id);
    if (error) setError(`Could not delete: ${error.message}`);
    load();
  }

  async function removeReview(id: string) {
    if (!confirm("Delete this review?")) return;
    const { error } = await sb().from("reviews").delete().eq("id", id);
    if (error) setError(`Could not delete: ${error.message}`);
    load();
  }
  async function setReport(id: string, status: Report["status"]) {
    const { error } = await sb().from("reports").update({ status }).eq("id", id);
    if (error) setError(`Could not update: ${error.message}`);
    load();
  }

  const list = shops.filter((s) => s.status === tab);
  const count = (st: Shop["status"]) => shops.filter((s) => s.status === st).length;

  return (
    <main className="site-shell">
      <header className="site-nav wrap">
        <Brand />
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}><Link className="nav-cta" href="/map">Maps <ArrowLeft size={14} /></Link><AccountMenu /></div>
      </header>
      <section className="page-main wrap">
        <div className="page-heading"><div>
          <div className="section-kicker">ADMIN</div>
          <h1>Shop applications</h1>
        </div></div>

        {!supabaseReady() && <div className="inline-error">Supabase is not configured yet.</div>}
        {user === undefined && <div className="loading-state">Loading…</div>}
        {user === null && (
          <div className="detail-panel" style={{ maxWidth: 440 }}>
            <h2>Admin log in</h2>
            <p className="detail-muted">Admins use the same login as everyone else.</p>
            <Link className="primary-cta" href="/login?next=/admin">Log in</Link>
          </div>
        )}
        {user && isAdmin === false && <div className="inline-error">This account is not an admin.</div>}
        {error && <div className="inline-error" role="alert">{error}</div>}

        {user && isAdmin && (
          <>
            <div className="sm-tabs">
              {([["shops", `Shops (${count("pending")} pending)`], ["reviews", `Reviews (${reviews.length})`], ["reports", `Reports (${reports.filter((r) => r.status === "open").length} open)`]] as const).map(([k, label]) => (
                <button key={k} className={section === k ? "active" : ""} style={{ "--c": "var(--green)" } as React.CSSProperties} onClick={() => setSection(k)}>{label}</button>
              ))}
            </div>

            {section === "reviews" && (
              <div className="detail-panel">
                {reviews.length === 0 && <p className="detail-muted">No reviews yet.</p>}
                {reviews.map((r) => (
                  <div className="detail-row" key={r.id}>
                    <div><strong>{r.shops?.name ?? "Store"}</strong> · ★ {r.rating}<br /><span>{r.user_email}{r.comment ? ` — ${r.comment}` : ""}</span></div>
                    <button className="icon-btn" aria-label="Delete review" onClick={() => removeReview(r.id)}><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            )}

            {section === "reports" && (
              <div className="detail-panel">
                {reports.length === 0 && <p className="detail-muted">No reports.</p>}
                {reports.map((r) => (
                  <div className="detail-row" key={r.id}>
                    <div><strong>{r.shops?.name ?? "Store"}</strong> · {r.reason}<br /><span>{r.reporter_email}{r.details ? ` — ${r.details}` : ""}</span></div>
                    <div><b className={`pill ${r.status === "open" ? "pending" : "approved"}`}>{r.status}</b>{" "}
                      <button className="detail-link" onClick={() => setReport(r.id, r.status === "open" ? "resolved" : "open")}>{r.status === "open" ? "Resolve" : "Reopen"}</button></div>
                  </div>
                ))}
              </div>
            )}

            {section === "shops" && (<>
            <div className="sort-row">
              {(["pending", "approved", "rejected"] as const).map((st) => (
                <button key={st} className={tab === st ? "active" : ""} onClick={() => setTab(st)}>{st} ({count(st)})</button>
              ))}
            </div>
            {list.length === 0 && <p className="detail-muted">No {tab} shops.</p>}
            <div className="results-grid">
              {list.map((s) => (
                <div className="result-card" key={s.id}>
                  <h3>{s.name}</h3>
                  <p className="result-description">{CATEGORIES.find((c) => c.id === s.category)?.label} · {[s.area, s.address].filter(Boolean).join(", ")}</p>
                  {s.description && <p className="explanation">{s.description}</p>}
                  <p className="detail-muted">
                    {s.hours && <>🕒 {s.hours} · </>}{s.phone && <>📞 {s.phone} · </>}{s.is_owner ? "Owner" : "Suggested by"}: {s.owner_email}<br />
                    <a className="source-link" href={`https://www.google.com/maps?q=${s.lat},${s.lng}`} target="_blank" rel="noreferrer">View pin ({s.lat}, {s.lng})</a>
                  </p>
                  <input className="note-input" placeholder="Note to seller (optional)" value={notes[s.id] ?? s.admin_note ?? ""} onChange={(e) => setNotes({ ...notes, [s.id]: e.target.value })} />
                  <div className="card-actions">
                    {s.status !== "approved" && <button className="primary-cta" disabled={busyId === s.id} onClick={() => decide(s.id, "approved")}><Check size={14} /> {busyId === s.id ? "Saving…" : "Approve"}</button>}
                    {s.status !== "rejected" && <button className="detail-link" disabled={busyId === s.id} onClick={() => decide(s.id, "rejected")}><X size={14} /> Reject</button>}
                    <button className="icon-btn" aria-label="Delete" onClick={() => remove(s.id)}><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
            </>)}
          </>
        )}
      </section>
    </main>
  );
}
