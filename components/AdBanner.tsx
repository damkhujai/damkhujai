"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { Award } from "lucide-react";
import Bi from "@/components/Bi";
import { adHolder, safeHref } from "@/lib/ad";
import { useSite } from "@/lib/store";
import { useMounted } from "@/lib/useMounted";

/**
 * The sponsored banner. Only the leaderboard's winner of last week (the "hero") may advertise, for the week after.
 * If the banner's owner is no longer that person, or the banner is off, nothing is drawn.
 *
 * variant "full"  : the normal card (under the map on the home page, and on the leaderboard).
 * variant "float" : a slim strip for phones that sits on top of the map so it is seen without scrolling (hidden on wider screens by CSS).
 */
export default function AdBanner({ variant = "full", below = false }: { variant?: "full" | "float"; below?: boolean }) {
  const data = useSite();
  const mounted = useMounted();
  const [now] = useState(() => Date.now());
  const [closed, setClosed] = useState(false);
  const holder = useMemo(() => adHolder(data, now), [data, now]);
  const ad = data.ad;
  if (!mounted || !ad.enabled || !holder || holder.userId !== ad.ownerId) return null;
  const href = safeHref(ad.link);
  const external = href !== null && /^https?:/i.test(href);
  const style = { "--ad": ad.accent || "#ffba4b" } as CSSProperties;
  const linkProps = external ? { target: "_blank", rel: "noopener noreferrer sponsored" } : {};

  if (variant === "float") {
    if (closed) return null;
    return (
      <aside className="ad-banner ad-float" style={style} aria-label="Sponsored">
        <span className="ad-emoji" aria-hidden="true">{ad.emoji || "📣"}</span>
        <div className="ad-main">
          <span className="ad-tag"><Bi bn="বিজ্ঞাপন" en="Sponsored" /></span>
          <strong className="ad-head bn" lang="bn">{ad.headline}</strong>
        </div>
        {href && ad.cta && <a className="ad-cta bn" lang="bn" href={href} {...linkProps}>{ad.cta}</a>}
        <button type="button" className="ad-x" aria-label="বিজ্ঞাপন বন্ধ করুন" onClick={() => setClosed(true)}>✕</button>
      </aside>
    );
  }

  return (
    <aside className={`ad-banner${below ? " ad-below" : ""}`} style={style} aria-label="Sponsored">
      <span className="ad-emoji" aria-hidden="true">{ad.emoji || "📣"}</span>
      <div className="ad-main">
        <span className="ad-tag"><Bi bn="বিজ্ঞাপন" en="Sponsored" /></span>
        <strong className="ad-head bn" lang="bn">{ad.headline}</strong>
        {ad.text && <p className="ad-text bn" lang="bn">{ad.text}</p>}
        <span className="ad-by bn" lang="bn"><Award size={13} /> লিডারবোর্ডের এক নম্বর · {holder.name} · এই সপ্তাহের বিজ্ঞাপন</span>
      </div>
      {href && ad.cta && (
        <a className="ad-cta bn" lang="bn" href={href} {...linkProps}>{ad.cta}</a>
      )}
    </aside>
  );
}
