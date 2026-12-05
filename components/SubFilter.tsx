"use client";

import { useState, type CSSProperties } from "react";
import SubIcon from "@/components/SubIcon";
import { SUBTYPES } from "@/lib/subtypes";

/**
 * Vendor-type chips. `visible` is the list the admin chose to show; the rest sit behind "See more"
 * (or are hidden completely when `allowMore` is false). Tap a chip again to clear it.
 */
export default function SubFilter({ visible, allowMore = true, value, onChange, className = "" }: { visible: string[]; allowMore?: boolean; value: string | null; onChange: (id: string | null) => void; className?: string }) {
  const [more, setMore] = useState(false);
  const shown = SUBTYPES.filter((s) => visible.includes(s.id));
  const hidden = allowMore ? SUBTYPES.filter((s) => !visible.includes(s.id)) : [];
  if (shown.length === 0 && hidden.length === 0) return null;
  // If the chosen one is hidden, keep the row open so it stays visible.
  const open = more || (value !== null && hidden.some((s) => s.id === value));
  const list = open ? [...shown, ...hidden] : shown;
  return (
    <div className={`sub-row${open ? " open" : ""} ${className}`} role="group" aria-label="Type">
      {list.map((s) => (
        <button key={s.id} type="button" style={{ "--c": s.color } as CSSProperties}
          className={`sub-chip${value === s.id ? " active" : ""}`} aria-pressed={value === s.id} onClick={() => onChange(value === s.id ? null : s.id)}>
          <SubIcon id={s.id} size={22} /><span className="bn" lang="bn">{s.bn}</span>
        </button>
      ))}
      {hidden.length > 0 && (
        <button type="button" className="sub-chip sub-more" onClick={() => setMore(!open)}>
          <span className="bn" lang="bn">{open ? "কম দেখুন ▴" : `আরও দেখুন (${hidden.length}) ▾`}</span>
        </button>
      )}
    </div>
  );
}
