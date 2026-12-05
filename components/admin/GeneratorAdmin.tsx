"use client";

import { useState } from "react";
import { CATEGORIES, type CategoryId } from "@/lib/sellers";
import { updateSite, useSite } from "@/lib/store";
import { addFakeContributions, addFakeContributors, addFakeReviews, addFakeShops } from "@/lib/fake";
import { Amount, Panel, type Say } from "@/components/admin/ui";

export default function GeneratorAdmin({ say }: { say: Say }) {
  const data = useSite();
  const [cat, setCat] = useState<CategoryId | "">("");
  const [withRev, setWithRev] = useState(true);
  const [avg, setAvg] = useState("");
  const [days, setDays] = useState("12");

  const fakeCount = data.shops.filter((s) => s.fake).length + data.reviews.filter((r) => r.fake).length + data.members.filter((m) => m.fake).length + data.contributions.filter((c) => c.fake).length + data.bids.filter((b) => b.fake).length;

  function clearFake() {
    if (!confirm("Remove every fake shop, review, member, contribution and bid? Things you typed in yourself stay.")) return;
    updateSite((d) => {
      const shops = d.shops.filter((s) => !s.fake);
      const ids = new Set(shops.map((s) => s.id));
      const members = d.members.filter((m) => !m.fake);
      const mids = new Set(members.map((m) => m.id));
      return {
        ...d, shops, members,
        reviews: d.reviews.filter((r) => !r.fake && ids.has(r.shopId)),
        contributions: d.contributions.filter((c) => !c.fake && mids.has(c.memberId)),
        bids: d.bids.filter((b) => !b.fake && ids.has(b.shopId))
      };
    });
    say("Removed all fake data.");
  }

  return (
    <>
      <div className="ad-gen">
        <Panel title="Fake shops" hint="Adds ready-made street shops (Bangla names, real Dhaka areas) to the map.">
          <div className="ad-form" style={{ marginBottom: 10 }}>
            <label>Category
              <select value={cat} onChange={(e) => setCat(e.target.value as CategoryId | "")}>
                <option value="">Mixed</option>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </label>
            <label className="check"><input type="checkbox" checked={withRev} onChange={(e) => setWithRev(e.target.checked)} /> Give each new shop 2–5 reviews</label>
          </div>
          <Amount label="shops" onAdd={(n) => { updateSite((d) => addFakeShops(d, n, Math.random, { category: cat || undefined, withReviews: withRev })); say(`Added ${n} fake shops.`); }} />
        </Panel>

        <Panel title="Fake member contributions" hint="Members add shops, write reviews and give ratings. Every contribution creates the real shop/review too and moves the leaderboard.">
          <div className="ad-form" style={{ marginBottom: 10 }}>
            <label>Spread over the last (days)
              <input type="number" min={1} max={60} value={days} onChange={(e) => setDays(e.target.value)} />
            </label>
          </div>
          <Amount label="contributions" onAdd={(n) => { updateSite((d) => addFakeContributions(d, n, Math.random, Math.max(1, Number(days) || 12))); say(`Added ${n} fake member contributions.`); }} />
        </Panel>

        <Panel title="Fake contributors" hint="Adds brand-new people to the leaderboard with their own points (below the number 1). Try +50.">
          <Amount label="contributors" onAdd={(n) => { updateSite((d) => addFakeContributors(d, n, Math.random)); say(`Added ${n} fake contributors.`); }} />
        </Panel>

        <Panel title="Fake reviews & ratings" hint="Spread over random shops. To fill one particular shop, use the Reviews tab.">
          <div className="ad-form" style={{ marginBottom: 10 }}>
            <label>Typical rating
              <select value={avg} onChange={(e) => setAvg(e.target.value)}>
                <option value="">Realistic mix</option>
                <option value="5">Around 5 ★</option>
                <option value="4">Around 4 ★</option>
                <option value="3">Around 3 ★</option>
                <option value="2">Around 2 ★</option>
              </select>
            </label>
          </div>
          <Amount label="reviews" onAdd={(n) => { updateSite((d) => addFakeReviews(d, n, null, Math.random, avg ? Number(avg) : undefined)); say(`Added ${n} fake reviews.`); }} />
        </Panel>
      </div>

      <Panel title="Right now" hint={`${data.shops.length} shops · ${data.reviews.length} reviews · ${data.members.length} members · ${data.contributions.length} contributions · ${data.bids.length} bids · ${data.pages.length} pages`}>
        <div className="ad-actions">
          <button type="button" className="detail-link" disabled={fakeCount === 0} onClick={clearFake}>Remove all fake data ({fakeCount})</button>
        </div>
      </Panel>
    </>
  );
}
