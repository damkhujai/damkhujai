"use client";

import { CATEGORIES } from "@/lib/sellers";
import { SUBTYPES, subtypesOf } from "@/lib/subtypes";
import { DEFAULT_VISIBLE_GOOGLE, GOOGLE_FILTERS } from "@/lib/filters";
import { updateSite, useSite } from "@/lib/store";
import { DEFAULT_TAGLINE } from "@/lib/site";
import SubIcon from "@/components/SubIcon";
import { Check, Panel, type Say } from "@/components/admin/ui";

const toggle = (list: string[], id: string, on: boolean) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id));

export default function SettingsAdmin({ say }: { say: Say }) {
  const { settings } = useSite();
  const patch = (p: Partial<typeof settings>) => updateSite((d) => ({ ...d, settings: { ...d.settings, ...p } }));

  return (
    <div className="ad-stack">
      <Panel title="Map filters" hint="Every filter lives behind the Filter button on the map. Choose which vendor types are listed there straight away.">
        <div className="ad-actions">
          <button type="button" className="detail-link" onClick={() => { patch({ visibleSubtypes: SUBTYPES.map((s) => s.id) }); say("All vendor types are shown."); }}>Show all</button>
          <button type="button" className="detail-link" onClick={() => { patch({ visibleSubtypes: [] }); say("No vendor types shown."); }}>Show none</button>
          <button type="button" className="detail-link" onClick={() => { patch({ visibleSubtypes: SUBTYPES.filter((s) => s.featured).map((s) => s.id) }); say("Back to the default selection."); }}>Reset to default</button>
          <span className="ad-count">{settings.visibleSubtypes.length} of {SUBTYPES.length} shown</span>
        </div>
        {CATEGORIES.filter((c) => subtypesOf(c.id).length > 0).map((c) => (
          <div className="ad-group" key={c.id}>
            <h3>{c.label} · {c.bn}</h3>
            <div className="ad-checks">
              {subtypesOf(c.id).map((s) => (
                <Check key={s.id} on={settings.visibleSubtypes.includes(s.id)} onChange={(v) => patch({ visibleSubtypes: toggle(settings.visibleSubtypes, s.id, v) })}>
                  <SubIcon id={s.id} size={18} /><span className="bn" lang="bn">{s.bn}</span>
                </Check>
              ))}
            </div>
          </div>
        ))}
        <div className="ad-group">
          <div className="ad-checks">
            <Check on={settings.showSeeMore} onChange={(v) => patch({ showSeeMore: v })}>Add a “See more” button for the types that are not selected</Check>
          </div>
        </div>
      </Panel>

      <Panel title="Google place filters" hint="The general-places chips (restaurants, hospitals…) inside the Filter drawer.">
        <div className="ad-actions">
          <button type="button" className="detail-link" onClick={() => patch({ visibleGoogle: GOOGLE_FILTERS.map((f) => f.id) })}>Show all</button>
          <button type="button" className="detail-link" onClick={() => patch({ visibleGoogle: [] })}>Show none</button>
          <button type="button" className="detail-link" onClick={() => patch({ visibleGoogle: DEFAULT_VISIBLE_GOOGLE })}>Reset to default</button>
        </div>
        <div className="ad-checks">
          {GOOGLE_FILTERS.map((f) => (
            <Check key={f.id} on={settings.visibleGoogle.includes(f.id)} onChange={(v) => patch({ visibleGoogle: toggle(settings.visibleGoogle, f.id, v) })}>
              <span className="bn" lang="bn">{f.bn}</span>
            </Check>
          ))}
        </div>
      </Panel>

      <Panel title="Site text">
        <div className="ad-form">
          <label className="wide">Tagline under the name<input value={settings.tagline} onChange={(e) => patch({ tagline: e.target.value })} /></label>
          <label className="wide">Leaderboard note (empty = default)<input value={settings.leaderboardNote} onChange={(e) => patch({ leaderboardNote: e.target.value })} /></label>
          <div className="ad-actions wide"><button type="button" className="detail-link" onClick={() => { patch({ tagline: DEFAULT_TAGLINE, leaderboardNote: "" }); say("Text reset."); }}>Reset text</button></div>
        </div>
      </Panel>
    </div>
  );
}
