"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { updateSite, useSite } from "@/lib/store";
import { uid } from "@/lib/fake";
import type { Page } from "@/lib/data";
import { Panel, type Say } from "@/components/admin/ui";

const RESERVED = new Set(["admin", "leaderboard", "login", "map", "api", "p", "_next"]);
const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
const blank = (): Page => ({ id: "", slug: "", title: "", body: "", showInNav: true, published: true, updatedAt: 0 });

export default function PagesAdmin({ say }: { say: Say }) {
  const { pages } = useSite();
  const [draft, setDraft] = useState<Page | null>(null);
  const [error, setError] = useState("");

  function save() {
    if (!draft) return;
    const title = draft.title.trim();
    if (!title) return setError("Give the page a title.");
    const slug = slugify(draft.slug || title) || `page-${pages.length + 1}`;
    if (RESERVED.has(slug)) return setError(`“${slug}” is reserved. Choose another address.`);
    if (pages.some((p) => p.slug === slug && p.id !== draft.id)) return setError(`A page at /p/${slug} already exists.`);
    const page: Page = { ...draft, title, slug, id: draft.id || uid(Math.random, "p"), updatedAt: Date.now() };
    updateSite((d) => ({ ...d, pages: draft.id ? d.pages.map((p) => (p.id === draft.id ? page : p)) : [...d.pages, page] }));
    setDraft(null); setError(""); say(`Saved page “${title}”.`);
  }

  return (
    <Panel title={`Pages (${pages.length})`} hint="Extra pages for the site (About, Rules, Contact…). They open at /p/your-address and can appear in the top menu.">
      <div className="ad-actions" style={{ marginBottom: 12 }}>
        <button type="button" className="primary-cta" onClick={() => { setDraft(blank()); setError(""); }}><Plus size={14} /> New page</button>
      </div>

      {draft && (
        <div className="result-card" style={{ marginBottom: 14 }}>
          {error && <div className="inline-error" role="alert">{error}</div>}
          <div className="ad-form">
            <label className="wide">Title<input value={draft.title} maxLength={80} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
            <label>Address (letters, numbers, dashes)<input value={draft.slug} placeholder={slugify(draft.title) || "auto"} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} /></label>
            <label className="check"><input type="checkbox" checked={draft.showInNav} onChange={(e) => setDraft({ ...draft, showInNav: e.target.checked })} /> Show in the menu</label>
            <label className="check"><input type="checkbox" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} /> Published</label>
            <label className="wide">Content — “# Heading”, “- bullet”, blank line = new paragraph
              <textarea rows={10} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
            </label>
            <div className="ad-actions wide">
              <button type="button" className="primary-cta" onClick={save}>Save page</button>
              <button type="button" className="detail-link" onClick={() => { setDraft(null); setError(""); }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {pages.length === 0 && <p className="detail-muted">No pages yet.</p>}
      {pages.map((p) => (
        <div className="detail-row" key={p.id}>
          <div>
            <strong>{p.title}</strong> {!p.published && <b className="pill pending">draft</b>} {p.showInNav && <b className="pill approved">in menu</b>}<br />
            <span><Link className="source-link" href={`/p/${p.slug}`} target="_blank">/p/{p.slug}</Link></span>
          </div>
          <div className="ad-actions">
            <button type="button" className="icon-btn" aria-label="Edit page" onClick={() => { setDraft({ ...p }); setError(""); }}><Pencil size={14} /></button>
            <button type="button" className="icon-btn" aria-label="Delete page" onClick={() => { if (confirm(`Delete “${p.title}”?`)) { updateSite((d) => ({ ...d, pages: d.pages.filter((x) => x.id !== p.id) })); say("Page deleted."); } }}><Trash2 size={14} /></button>
          </div>
        </div>
      ))}
    </Panel>
  );
}
