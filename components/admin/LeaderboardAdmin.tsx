"use client";

import { useMemo, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { updateSite, useSite } from "@/lib/store";
import { addFakeContributions, uid } from "@/lib/fake";
import { AREAS, POINTS, bn, computeBoard } from "@/lib/leaderboard";
import { FEMALE_FACES, MALE_FACES } from "@/lib/profiles";
import type { Contribution, Member } from "@/lib/data";
import { Amount, Panel, type Say } from "@/components/admin/ui";

const DAY = 86400_000;
const WHEN = [
  { id: "now", label: "Today (counts this week, month and all time)", ago: 0 },
  { id: "month", label: "Earlier this month", ago: 8 * DAY },
  { id: "old", label: "Older (all time only)", ago: 45 * DAY }
] as const;

export default function LeaderboardAdmin({ say }: { say: Say }) {
  const data = useSite();
  const [name, setName] = useState("");
  const [points, setPoints] = useState("100");
  const [shops, setShops] = useState("");
  const [reviews, setReviews] = useState("");
  const [ratings, setRatings] = useState("");
  const [area, setArea] = useState("");
  const [title, setTitle] = useState("");
  const [face, setFace] = useState("");
  const [when, setWhen] = useState<(typeof WHEN)[number]["id"]>("now");
  const [editing, setEditing] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const rowOf = useMemo(() => new Map(computeBoard(data, {}).map((r) => [r.userId, r])), [data]);
  const recent = useMemo(() => [...data.contributions].sort((a, b) => b.ts - a.ts).slice(0, 40), [data.contributions]);
  const mName = (id: string) => data.members.find((m) => m.id === id)?.name ?? "(deleted)";

  function insert() {
    const nm = name.trim();
    if (nm.length < 2) return say("Enter the member's name.");
    const pts = Math.max(0, Math.round(Number(points) || 0));
    const nShops = Math.max(0, Math.round(Number(shops) || 0)), nRev = Math.max(0, Math.round(Number(reviews) || 0)), nRat = Math.max(0, Math.round(Number(ratings) || 0));
    const computed = nShops * POINTS.shop + nRev * POINTS.review + nRat * POINTS.rating;
    const ts = Date.now() - (WHEN.find((w) => w.id === when)?.ago ?? 0);
    updateSite((d) => {
      let m = d.members.find((x) => x.name.toLowerCase() === nm.toLowerCase());
      const members = [...d.members];
      if (!m) { m = { id: uid(Math.random, "m"), name: nm, area: area || undefined, title: title.trim() || undefined, avatar: face || undefined }; members.push(m); }
      else {
        const patched = { ...m, area: area || m.area, title: title.trim() || m.title, avatar: face || m.avatar };
        members.splice(members.indexOf(m), 1, patched); m = patched;
      }
      const add: Contribution[] = [];
      const mk = (kind: Contribution["kind"], count: number, p: number) => count > 0 || p > 0 ? add.push({ id: uid(Math.random, "c"), memberId: m!.id, kind, count, pts: p, ts, note: "Added by admin" }) : 0;
      mk("shop", nShops, nShops * POINTS.shop);
      mk("review", nRev, nRev * POINTS.review);
      mk("rating", nRat, nRat * POINTS.rating);
      mk("bonus", 0, Math.max(0, pts - computed));
      return { ...d, members, contributions: [...d.contributions, ...add] };
    });
    say(`Added ${Math.max(pts, computed)} points for ${nm}.`);
    setName(""); setShops(""); setReviews(""); setRatings(""); setTitle(""); setFace("");
  }

  function removeMember(m: Member) {
    if (!confirm(`Remove ${m.name} and all their points?`)) return;
    updateSite((d) => ({ ...d, members: d.members.filter((x) => x.id !== m.id), contributions: d.contributions.filter((c) => c.memberId !== m.id) }));
    say("Member removed.");
  }

  return (
    <div className="ad-stack">
      <Panel title="Insert into the leaderboard" hint="Add a person with any number of points. Shops / reviews / ratings are the counts shown next to them; any points beyond those are added as a bonus.">
        <div className="ad-form">
          <label>Name *<input value={name} onChange={(e) => setName(e.target.value)} list="member-names" /></label>
          <datalist id="member-names">{data.members.map((m) => <option key={m.id} value={m.name} />)}</datalist>
          <label>Total points<input type="number" min={0} value={points} onChange={(e) => setPoints(e.target.value)} /></label>
          <label>Shops added<input type="number" min={0} value={shops} onChange={(e) => setShops(e.target.value)} /></label>
          <label>Written reviews<input type="number" min={0} value={reviews} onChange={(e) => setReviews(e.target.value)} /></label>
          <label>Ratings only<input type="number" min={0} value={ratings} onChange={(e) => setRatings(e.target.value)} /></label>
          <label>Area<select value={area} onChange={(e) => setArea(e.target.value)}><option value="">Any</option>{AREAS.map((a) => <option key={a.label} value={a.label}>{a.label}</option>)}</select></label>
          <label>When<select value={when} onChange={(e) => setWhen(e.target.value as typeof when)}>{WHEN.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}</select></label>
          <label>Face<select value={face} onChange={(e) => setFace(e.target.value)}><option value="">Letter only</option>{MALE_FACES.map((f, i) => <option key={f} value={f}>Male face {i + 1}</option>)}{FEMALE_FACES.map((f, i) => <option key={f} value={f}>Female face {i + 1}</option>)}</select></label>
          <label>Custom title (optional)<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. এলাকার বড় ভাই" /></label>
          <div className="ad-actions wide"><button type="button" className="primary-cta" onClick={insert}>Insert</button></div>
        </div>
      </Panel>

      <Panel title="Fake member contributions" hint="Members appear, add shops and write reviews. Points are worked out automatically.">
        <Amount label="contributions" onAdd={(n) => { updateSite((d) => addFakeContributions(d, n)); say(`Added ${n} fake member contributions.`); }} />
      </Panel>

      <Panel title={`Members (${data.members.length})`} hint="All-time points. Click the pencil to give someone a custom title.">
        {data.members.length === 0 && <p className="detail-muted">No members yet.</p>}
        {[...data.members].sort((x, y) => (rowOf.get(y.id)?.points ?? 0) - (rowOf.get(x.id)?.points ?? 0)).map((m, i) => {
          const r = rowOf.get(m.id);
          return (
            <div className="detail-row" key={m.id}>
              <div>
                <strong>#{i + 1} {m.name}</strong> · {r?.points ?? 0} pts {m.fake && <b className="pill">fake</b>}<br />
                {editing === m.id ? (
                  <span className="ad-inline">
                    <input style={{ width: 200 }} value={editTitle} placeholder="custom title (empty = automatic)" onChange={(e) => setEditTitle(e.target.value)} />
                    <button type="button" className="detail-link" onClick={() => { updateSite((d) => ({ ...d, members: d.members.map((x) => (x.id === m.id ? { ...x, title: editTitle.trim() || undefined } : x)) })); setEditing(null); say("Title saved."); }}>Save</button>
                  </span>
                ) : r ? <span className="bn" lang="bn">{r.universal}{r.foods.length ? ` · ${r.foods.join(", ")}` : ""} · {bn(r.shops)} shops · {bn(r.reviews)} reviews · {bn(r.ratings)} ratings</span> : <span>No points yet</span>}
              </div>
              <div className="ad-actions">
                <button type="button" className="icon-btn" aria-label="Edit title" onClick={() => { setEditing(m.id); setEditTitle(m.title ?? ""); }}><Pencil size={14} /></button>
                <button type="button" className="icon-btn" aria-label="Remove member" onClick={() => removeMember(m)}><Trash2 size={14} /></button>
              </div>
            </div>
          );
        })}
      </Panel>

      <Panel title="Latest contributions" hint="Delete one to take its points away.">
        {recent.length === 0 && <p className="detail-muted">Nothing yet.</p>}
        {recent.map((c) => (
          <div className="detail-row" key={c.id}>
            <div><strong>{mName(c.memberId)}</strong> · {c.kind}{c.count > 1 ? ` ×${c.count}` : ""} · +{c.pts}<br /><span>{new Date(c.ts).toLocaleString()}{c.note ? ` · ${c.note}` : ""}</span></div>
            <button type="button" className="icon-btn" aria-label="Delete contribution" onClick={() => updateSite((d) => ({ ...d, contributions: d.contributions.filter((x) => x.id !== c.id) }))}><Trash2 size={14} /></button>
          </div>
        ))}
      </Panel>
    </div>
  );
}
