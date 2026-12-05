"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { Gavel } from "lucide-react";
import Bi from "@/components/Bi";
import { safeHref } from "@/lib/ad";
import { adWinner, taka, weekLabel } from "@/lib/bidding";
import { weekStart } from "@/lib/leaderboard";
import { directionsUrl } from "@/lib/sellers";
import { useSite } from "@/lib/store";
import { useMounted } from "@/lib/useMounted";

/**
 * The sponsored banner. It belongs to the shop with the highest bid of the current week (see lib/bidding.ts).
 * If nobody has bid this week, or the banner is switched off, nothing is drawn.
 *
 * variant "full"  : the normal card (under the map on the home page, and on the leaderboard).
 * variant "float" : a slim strip for phones that sits on top of the map so it is seen without scrolling (hidden on wider screens by CSS).
 */
export default function AdBanner({ variant = "full", below = false }: { variant?: "full" | "float"; below?: boolean }) {
  const data = useSite();
  const mounted = useMounted();
  const [now] = useState(() => Date.now());
  const [closed, setClosed] = useState(false);
  const winner = useMemo(() => adWinner(data, now), [data, now]);
  const ad = data.ad;
  if (!mounted || !ad.enabled || !winner) return null;
  const { bid, shop } = winner;
  const headline = bid.headline || `${shop.name} — এই সপ্তাহের বিজ্ঞাপন`;
  const href = safeHref(ad.link) ?? directionsUrl(shop);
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
          <strong className="ad-head bn" lang="bn">{headline}</strong>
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
        <strong className="ad-head bn" lang="bn">{headline}</strong>
        {shop.description && <p className="ad-text bn" lang="bn">{shop.description}</p>}
        <span className="ad-by bn" lang="bn"><Gavel size={13} /> এই সপ্তাহের সর্বোচ্চ বিড · {taka(bid.amount)} · {weekLabel(weekStart(now))}</span>
      </div>
      {href && ad.cta && (
        <a className="ad-cta bn" lang="bn" href={href} {...linkProps}>{ad.cta}</a>
      )}
    </aside>
  );
}
