"use client";

import { useMemo, useState } from "react";
import { adHolder } from "@/lib/ad";
import { updateSite, useSite } from "@/lib/store";
import type { Ad } from "@/lib/data";
import AdBanner from "@/components/AdBanner";
import { Check, Panel, type Say } from "@/components/admin/ui";

export default function AdAdmin({ say }: { say: Say }) {
  const data = useSite();
  const [now] = useState(() => Date.now());
  const holder = useMemo(() => adHolder(data, now), [data, now]);
  const { ad } = data;
  const owner = data.members.find((m) => m.id === ad.ownerId);
  const patch = (p: Partial<Ad>) => updateSite((d) => ({ ...d, ad: { ...d.ad, ...p } }));
  const text = (k: keyof Ad) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => patch({ [k]: e.target.value } as Partial<Ad>);
  const allowed = holder !== null && holder.userId === ad.ownerId;

  return (
    <div className="ad-stack">
      <Panel title="Advertisement slot" hint="One banner under the map (and on the leaderboard). Only the leaderboard's number 1, last week's winner, may use it for the week after.">
        <p className="detail-muted" style={{ margin: "0 0 8px" }}>
          Slot holder now: <b>{holder ? holder.name : "nobody yet"}</b>. Banner belongs to: <b>{owner ? owner.name : "nobody"}</b>.{" "}
          {allowed ? "The banner is allowed to show." : "The banner is hidden, because its owner is not the number 1."}
        </p>
        <div className="ad-actions" style={{ marginBottom: 10 }}>
          <Check on={ad.enabled} onChange={(v) => patch({ enabled: v })}>Show the banner</Check>
          <button type="button" className="detail-link" disabled={!holder || holder.userId === ad.ownerId} onClick={() => { if (holder) { patch({ ownerId: holder.userId }); say(`The banner now belongs to ${holder.name}.`); } }}>Give the slot to {holder ? holder.name : "number 1"}</button>
        </div>
        <div className="ad-form">
          <label className="wide">Headline<input value={ad.headline} maxLength={120} onChange={text("headline")} /></label>
          <label className="wide">Text<textarea rows={2} maxLength={240} value={ad.text} onChange={text("text")} /></label>
          <label>Button text (empty = no button)<input value={ad.cta} maxLength={30} onChange={text("cta")} /></label>
          <label>Button link (https://… or /page)<input value={ad.link} maxLength={300} onChange={text("link")} /></label>
          <label>Emoji<input value={ad.emoji} maxLength={4} onChange={text("emoji")} /></label>
          <label>Accent colour<input type="color" value={/^#[0-9a-f]{6}$/i.test(ad.accent) ? ad.accent : "#ffba4b"} onChange={text("accent")} /></label>
        </div>
      </Panel>
      <Panel title="Preview" hint="This is exactly what visitors see.">
        <AdBanner />
        {!allowed && <p className="detail-muted">Nothing to preview while the banner is hidden.</p>}
      </Panel>
    </div>
  );
}
