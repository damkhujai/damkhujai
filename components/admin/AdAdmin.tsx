"use client";

import { useMemo, useState } from "react";
import { adWinner, taka, weekLabel } from "@/lib/bidding";
import { weekStart } from "@/lib/leaderboard";
import { updateSite, useSite } from "@/lib/store";
import type { Ad } from "@/lib/data";
import AdBanner from "@/components/AdBanner";
import { Check, Panel, type Say } from "@/components/admin/ui";

export default function AdAdmin({ say }: { say: Say }) {
  const data = useSite();
  const [now] = useState(() => Date.now());
  const winner = useMemo(() => adWinner(data, now), [data, now]);
  const { ad } = data;
  const patch = (p: Partial<Ad>) => { updateSite((d) => ({ ...d, ad: { ...d.ad, ...p } })); };
  const text = (k: keyof Ad) => (e: React.ChangeEvent<HTMLInputElement>) => patch({ [k]: e.target.value } as Partial<Ad>);

  return (
    <div className="ad-stack">
      <Panel title="Advertisement slot" hint="One banner under the map (and on the leaderboard). It always shows the shop with the highest bid of the current week. Bids are managed in the Bidding tab.">
        <p className="detail-muted" style={{ margin: "0 0 8px" }}>
          Week {weekLabel(weekStart(now))}: {winner ? <>highest bid is <b>{taka(winner.bid.amount)}</b> by <b>{winner.shop.name}</b>.</> : <b>nobody has bid yet, so no banner is shown.</b>}
        </p>
        <div className="ad-actions" style={{ marginBottom: 10 }}>
          <Check on={ad.enabled} onChange={(v) => { patch({ enabled: v }); say(v ? "Banner switched on." : "Banner switched off."); }}>Show the banner</Check>
        </div>
        <div className="ad-form">
          <label>Button text (empty = no button)<input value={ad.cta} maxLength={30} onChange={text("cta")} /></label>
          <label>Button link (empty = directions to the shop · https://… or /page)<input value={ad.link} maxLength={300} onChange={text("link")} /></label>
          <label>Emoji<input value={ad.emoji} maxLength={4} onChange={text("emoji")} /></label>
          <label>Accent colour<input type="color" value={/^#[0-9a-f]{6}$/i.test(ad.accent) ? ad.accent : "#ffba4b"} onChange={text("accent")} /></label>
        </div>
      </Panel>
      <Panel title="Preview" hint="This is exactly what visitors see.">
        <AdBanner />
        {!winner && <p className="detail-muted">Nothing to preview while no bid exists for this week.</p>}
      </Panel>
    </div>
  );
}
