"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { updateSite, useSite } from "@/lib/store";
import { uid } from "@/lib/fake";
import { allWeeks, bidsOf, makeFakeBids, split, taka, weekLabel } from "@/lib/bidding";
import { weekStart } from "@/lib/leaderboard";
import { Panel, type Say } from "@/components/admin/ui";

const WEEK = 7 * 86400000;

export default function BiddingAdmin({ say }: { say: Say }) {
  const data = useSite();
  const weeks = useMemo(() => allWeeks(data), [data]);
  const [now] = useState(() => Date.now());
  const [pick, setPick] = useState<number | null>(null);
  const ws = pick !== null && weeks.includes(pick) ? pick : weeks.includes(weekStart(now)) ? weekStart(now) : weeks[0];
  const [count, setCount] = useState("10");
  const [topAmt, setTopAmt] = useState("2000");
  const [replace, setReplace] = useState(true);
  const [q, setQ] = useState("");
  const [shopId, setShopId] = useState("");
  const [amount, setAmount] = useState("");
  const [headline, setHeadline] = useState("");
  const rows = useMemo(() => (ws === undefined ? [] : bidsOf(data, ws)), [data, ws]);
  const matches = useMemo(() => (q.trim().length < 2 ? [] : data.shops.filter((s) => s.name.includes(q.trim())).slice(0, 30)), [data.shops, q]);

  function addWindow() {
    const next = weeks.length ? weeks[weeks.length - 1] + WEEK : weekStart(now);
    updateSite((d) => ({ ...d, bidWeeks: [...d.bidWeeks, next] }));
    setPick(next);
    say(`Added the bidding window ${weekLabel(next)}.`);
  }

  function addFake() {
    const n = Math.max(1, Math.min(60, Math.round(Number(count) || 0)));
    const top = Math.max(100, Math.round(Number(topAmt) || 0));
    if (ws === undefined) return;
    updateSite((d) => {
      const kept = replace ? d.bids.filter((b) => !(b.fake && b.weekStart === ws)) : d.bids;
      const taken = new Set(kept.filter((b) => b.weekStart === ws).map((b) => b.shopId));
      return { ...d, bids: [...kept, ...makeFakeBids(d.shops, ws, n, top, Math.random, taken)] };
    });
    say(`Added ${n} fake bids (top ${taka(top)}) to ${weekLabel(ws)}.`);
  }

  function addByHand() {
    const a = Math.round(Number(amount));
    if (ws === undefined || !shopId || !(a > 0)) { say("Pick a shop and type an amount in taka."); return; }
    updateSite((d) => ({ ...d, bids: [...d.bids.filter((b) => !(b.weekStart === ws && b.shopId === shopId)), { id: uid(Math.random, "b"), weekStart: ws, shopId, amount: a, headline: headline.trim() || undefined }] }));
    setAmount(""); setHeadline("");
    say(`Bid of ${taka(a)} saved.`);
  }

  const remove = (id: string) => updateSite((d) => ({ ...d, bids: d.bids.filter((b) => b.id !== id) }));

  return (
    <>
      <Panel title="Bidding windows" hint="Shop owners bid in taka for the banner of one week (Saturday to Friday). The highest bid of the current week gets the banner. 75% of that bid is profit, 25% pays the top 3 contributors of the week in vouchers for free products from that shop.">
        <div className="sm-tabs">
          {weeks.map((w) => <button key={w} type="button" role="tab" aria-selected={w === ws} className={w === ws ? "active" : ""} onClick={() => setPick(w)}>{weekLabel(w)} <small>{data.bids.filter((b) => b.weekStart === w).length} bids</small></button>)}
          <button type="button" className="detail-link" onClick={addWindow}><Plus size={14} /> Add next window</button>
        </div>
      </Panel>

      {ws !== undefined && (
        <div className="ad-gen">
          <Panel title="Fake bids" hint={`For ${weekLabel(ws)}. The highest fake bid is exactly the top amount, the others are lower.`}>
            <div className="ad-form" style={{ marginBottom: 10 }}>
              <label>How many bids<input type="number" min={1} max={60} value={count} onChange={(e) => setCount(e.target.value)} /></label>
              <label>Top amount (৳)<input type="number" min={100} step={50} value={topAmt} onChange={(e) => setTopAmt(e.target.value)} /></label>
              <label className="check"><input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} /> Replace the fake bids already in this window</label>
            </div>
            <div className="ad-actions">
              <button type="button" className="primary-cta" onClick={addFake}>Add fake bids</button>
              <button type="button" className="detail-link" onClick={() => { setCount("10"); setTopAmt("2000"); }}>10 · ৳2,000</button>
              <button type="button" className="detail-link" onClick={() => { setCount("5"); setTopAmt("1500"); }}>5 · ৳1,500</button>
            </div>
          </Panel>

          <Panel title="Add a bid by hand" hint="Search a shop by name, then type its bid in taka. A shop has one bid per window (a new one replaces the old).">
            <div className="ad-form">
              <label>Search shop<input value={q} onChange={(e) => { setQ(e.target.value); setShopId(""); }} placeholder="at least 2 letters" /></label>
              <label>Shop<select value={shopId} onChange={(e) => setShopId(e.target.value)}><option value="">{matches.length ? "Choose a shop…" : "Search first"}</option>{matches.map((s) => <option key={s.id} value={s.id}>{s.name}{s.area ? ` · ${s.area}` : ""}</option>)}</select></label>
              <label>Bid (৳)<input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
              <label className="wide">Banner headline (optional)<input value={headline} maxLength={120} onChange={(e) => setHeadline(e.target.value)} /></label>
              <div className="ad-actions wide"><button type="button" className="primary-cta" onClick={addByHand}>Save bid</button></div>
            </div>
          </Panel>
        </div>
      )}

      <Panel title={ws === undefined ? "Bids" : `Bids · ${weekLabel(ws)}`} hint={rows.length ? `Highest bid ${taka(rows[0].bid.amount)}: profit ${taka(split(rows[0].bid.amount).profit)}, prizes ${taka(split(rows[0].bid.amount).prize)}.` : "No bids in this window yet."}>
        {rows.map(({ bid, shop }, i) => (
          <div key={bid.id} className="result-card" style={{ marginBottom: 8, display: "flex", alignItems: "center", gap: 10 }}>
            <b>{i + 1}</b>
            <span style={{ flex: 1 }}>{shop.name}{shop.area ? ` · ${shop.area}` : ""}{bid.fake ? " · fake" : ""}</span>
            <b>{taka(bid.amount)}</b>
            <button type="button" className="detail-link" aria-label="Delete bid" onClick={() => remove(bid.id)}><Trash2 size={14} /></button>
          </div>
        ))}
      </Panel>
    </>
  );
}
