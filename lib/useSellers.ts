"use client";

import { useCallback, useEffect, useState } from "react";
import { ALL_SELLERS, type Seller } from "@/lib/sellers";
import { SUB_IDS } from "@/lib/subtypes";
import { sb, supabaseReady, type Shop } from "@/lib/supabase";

/** Hand-picked sellers from data/sellers.json plus approved seller shops (with their ratings) from Supabase. */
export function useSellers(): { sellers: Seller[]; reload: () => void } {
  const [approved, setApproved] = useState<Seller[]>([]);

  const reload = useCallback(async () => {
    if (!supabaseReady()) return;
    const [shops, ratings] = await Promise.all([
      sb().from("shops").select("*").eq("status", "approved"),
      sb().from("shop_ratings").select("shop_id, avg_rating, review_count")
    ]);
    // If the reviews SQL has not been run yet, the ratings query fails; shops still show without ratings.
    const rate = new Map<string, { avg: number; n: number }>();
    for (const r of (ratings.data as { shop_id: string; avg_rating: number; review_count: number }[]) || []) {
      rate.set(r.shop_id, { avg: r.avg_rating, n: r.review_count });
    }
    setApproved(
      ((shops.data as Shop[]) || []).map((s) => ({
        id: `u-${s.id}`, name: s.name, category: s.category, lat: s.lat, lng: s.lng,
        area: s.area ?? undefined, address: s.address ?? undefined, description: s.description ?? undefined,
        hours: s.hours ?? undefined, phone: s.phone ?? undefined,
        sub: s.tags?.find((t) => t.startsWith("sub:") && SUB_IDS.has(t.slice(4)))?.slice(4),
        tags: s.tags?.filter((t) => !t.startsWith("sub:")).length ? s.tags?.filter((t) => !t.startsWith("sub:")) : undefined,
        priceLevel: s.price_level ?? undefined, rating: rate.get(s.id)?.avg, reviewCount: rate.get(s.id)?.n ?? 0
      }))
    );
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return { sellers: [...ALL_SELLERS, ...approved], reload };
}

/** Only shops added by sellers (ids start with "u-") can be reviewed. */
export const isReviewable = (s: Pick<Seller, "id">) => s.id.startsWith("u-");
