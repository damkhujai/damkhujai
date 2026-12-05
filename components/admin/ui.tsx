"use client";

import { useState, type ReactNode } from "react";

export type Say = (message: string) => void;

export const num = (v: string): number | null => (v.trim() === "" || !Number.isFinite(Number(v)) ? null : Number(v));
export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/** A pill-shaped checkbox. */
export function Check({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className={`ad-check${on ? " on" : ""}`}>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  );
}

export function Panel({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="detail-panel">
      <h2>{title}</h2>
      {hint && <p className="detail-muted">{hint}</p>}
      {children}
    </div>
  );
}

/** "+5", "+10" quick buttons plus a custom amount. */
export function Amount({ label, onAdd }: { label: string; onAdd: (n: number) => void }) {
  const [n, setN] = useState("20");
  return (
    <div className="ad-actions">
      <button type="button" className="primary-cta" onClick={() => onAdd(5)}>+5 {label}</button>
      <button type="button" className="primary-cta" onClick={() => onAdd(10)}>+10 {label}</button>
      <span className="ad-inline">
        <input type="number" min={1} max={500} value={n} aria-label={`Custom number of ${label}`} onChange={(e) => setN(e.target.value)} />
        <button type="button" className="detail-link" onClick={() => onAdd(clamp(Math.round(Number(n) || 0), 1, 500))}>Add custom</button>
      </span>
    </div>
  );
}
