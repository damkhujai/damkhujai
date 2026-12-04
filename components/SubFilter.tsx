"use client";

import { useState, type CSSProperties } from "react";
import Bi from "@/components/Bi";
import SubIcon from "@/components/SubIcon";
import { SUBTYPES, subtypesOf } from "@/lib/subtypes";
import type { CategoryId } from "@/lib/sellers";

/** Second filter row: featured sub-types, the rest behind "See more". Tap a chip again to clear it. */
export default function SubFilter({ category, value, onChange, className = "" }: { category?: CategoryId | null; value: string | null; onChange: (id: string | null) => void; className?: string }) {
  const [more, setMore] = useState(false);
  const all = category ? subtypesOf(category) : SUBTYPES;
  if (all.length === 0) return null;
  const hidden = all.filter((s) => !s.featured);
  // If the chosen one is hidden, keep the row open so it stays visible.
  const open = more || (value !== null && hidden.some((s) => s.id === value));
  const list = open ? all : all.filter((s) => s.featured);
  return (
    <div className={`sub-row ${className}`} role="group" aria-label="Type">
      {list.map((s) => (
        <button key={s.id} type="button" style={{ "--c": s.color } as CSSProperties}
          className={`sub-chip${value === s.id ? " active" : ""}`} aria-pressed={value === s.id} onClick={() => onChange(value === s.id ? null : s.id)}>
          <SubIcon id={s.id} size={26} /> <Bi bn={s.bn} en={s.en} sep=" · " />
        </button>
      ))}
      {hidden.length > 0 && (
        <button type="button" className="sub-chip sub-more" onClick={() => setMore(!open)}>
          {open ? <Bi bn="কম দেখুন" en="See less" sep=" · " /> : <Bi bn={`আরও দেখুন (${hidden.length})`} en="See more" sep=" · " />}
        </button>
      )}
    </div>
  );
}
