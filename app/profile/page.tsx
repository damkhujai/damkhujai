"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Heart, Trash2 } from "lucide-react";
import Brand from "@/components/Brand";
import Bi from "@/components/Bi";
import AccountMenu from "@/components/AccountMenu";
import { Stars } from "@/components/ReviewModal";
import { useUser } from "@/components/AuthBox";
import { CATEGORIES } from "@/lib/sellers";
import { sb, type Review, type Shop } from "@/lib/supabase";

type MyReview = Review & { shops: Pick<Shop, "name" | "category"> | null };
type Saved = { shop_id: string; shops: Pick<Shop, "name" | "category" | "area"> | null };

export default function ProfilePage() {
  const user = useUser();
  const [reviews, setReviews] = useState<MyReview[]>([]);
  const [saved, setSaved] = useState<Saved[]>([]);

  const load = useCallback(async () => {
    if (!user) return;
    const [r, f] = await Promise.all([
      sb().from("reviews").select("*, shops(name, category)").eq("user_id", user.id).order("created_at", { ascending: false }),
      sb().from("favorites").select("shop_id, shops(name, category, area)").eq("user_id", user.id).order("created_at", { ascending: false })
    ]);
    setReviews((r.data as unknown as MyReview[]) || []);
    setSaved((f.data as unknown as Saved[]) || []);
  }, [user]);
  useEffect(() => { load(); }, [load]);

  const catLabel = (id?: string) => CATEGORIES.find((c) => c.id === id)?.label ?? "";

  return (
    <main className="site-shell">
      <header className="site-nav wrap">
        <Brand />
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}><Link className="nav-cta" href="/map">Maps <ArrowLeft size={14} /></Link><AccountMenu /></div>
      </header>
      <section className="page-main wrap">
        <div className="page-heading"><div>
          <div className="section-kicker"><Bi bn="আমার প্রোফাইল" en="MY PROFILE" /></div>
          <h1>{user?.email ?? "Profile"}</h1>
        </div></div>

        {user === undefined && <div className="loading-state">Loading…</div>}
        {user === null && <div className="detail-panel" style={{ maxWidth: 440 }}><h2>Log in to see your profile</h2><Link className="primary-cta" href="/login?next=/profile">Log in / Sign up</Link></div>}

        {user && (
          <div className="detail-layout">
            <div className="detail-panel">
              <h2><Heart size={16} /> <Bi bn="সেভ করা জায়গা" en="Saved places" /></h2>
              {saved.length === 0 && <p className="detail-muted">Nothing saved yet. Open a store on the map and tap Save.</p>}
              {saved.map((x) => (
                <div className="detail-row" key={x.shop_id}>
                  <div><strong>{x.shops?.name ?? "Store"}</strong><br /><span>{catLabel(x.shops?.category)}{x.shops?.area ? ` · ${x.shops.area}` : ""}</span></div>
                  <div>
                    <Link className="detail-link" href={`/map?c=${x.shops?.category ?? "food-court"}`}>Map</Link>{" "}
                    <button className="icon-btn" aria-label="Remove" onClick={async () => { await sb().from("favorites").delete().eq("shop_id", x.shop_id).eq("user_id", user.id); load(); }}><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
            <div className="detail-panel">
              <h2><Bi bn="আমার রিভিউ" en="My reviews" /></h2>
              {reviews.length === 0 && <p className="detail-muted">No reviews yet.</p>}
              {reviews.map((r) => (
                <div className="detail-row" key={r.id}>
                  <div><strong>{r.shops?.name ?? "Store"}</strong><br /><Stars value={r.rating} size={13} />{r.comment && <><br /><span>{r.comment}</span></>}</div>
                  <button className="icon-btn" aria-label="Delete review" onClick={async () => { await sb().from("reviews").delete().eq("id", r.id); load(); }}><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
