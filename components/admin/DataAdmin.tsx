"use client";

import { useState } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import { exportSite, parseSite, replaceSite, resetSite } from "@/lib/store";
import { Panel, type Say } from "@/components/admin/ui";

export default function DataAdmin({ say }: { say: Say }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  function download() {
    const blob = new Blob([exportSite()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "site.json";
    a.click();
    URL.revokeObjectURL(a.href);
    say("Downloaded site.json.");
  }

  function importText(t: string) {
    try { replaceSite(parseSite(t)); setError(""); setText(""); say("Imported. The site now uses this data in this browser."); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not read that data."); }
  }

  return (
    <div className="ad-stack">
      <Panel title="Publish your changes to everyone" hint="Your edits are stored in this browser only (no database). To show them to every visitor, export them and commit the file to the project.">
        <ol className="page-ul" style={{ marginLeft: 18 }}>
          <li>Press <b>Download site.json</b>.</li>
          <li>Replace <code>data/site.json</code> in the project with that file and commit it.</li>
          <li>Vercel redeploys, and every visitor sees the new data.</li>
        </ol>
        <div className="ad-actions"><button type="button" className="primary-cta" onClick={download}><Download size={14} /> Download site.json</button></div>
      </Panel>

      <Panel title="Import data" hint="Load a site.json you exported earlier (this replaces what this browser currently has).">
        {error && <div className="inline-error" role="alert">{error}</div>}
        <div className="ad-actions" style={{ marginBottom: 10 }}>
          <label className="detail-link" style={{ cursor: "pointer" }}>
            <Upload size={14} /> Choose a file…
            <input type="file" accept="application/json,.json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) importText(await f.text()); e.target.value = ""; }} />
          </label>
        </div>
        <textarea className="ad-pre" placeholder="…or paste the JSON here" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="ad-actions" style={{ marginTop: 8 }}><button type="button" className="detail-link" disabled={!text.trim()} onClick={() => importText(text)}>Import pasted JSON</button></div>
      </Panel>

      <Panel title="Start over" hint="Discards every edit made in this browser and goes back to the published data (or the starter data).">
        <div className="ad-actions"><button type="button" className="detail-link" onClick={() => { if (confirm("Throw away all edits made in this browser?")) { resetSite(); say("Back to the published data."); } }}><RotateCcw size={14} /> Reset this browser</button></div>
      </Panel>
    </div>
  );
}
