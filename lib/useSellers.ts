"use client";

import { useEffect, useState } from "react";
import { ALL_SELLERS, type Seller } from "@/lib/sellers";
import { sb, supabaseReady, type Shop } from "@/lib/supabase";

/** Hand-picked sellers from data/sellers.json plus shops the admin approved in Supabase. */
export function useSellers(): Seller[] {
  const [approved, setApproved] = useState<Seller[]>([]);

  useEffect(() => {
    if (!supabaseReady()) return;
    sb()
      .from("shops")
      .select("*")
      .eq("status", "approved")
      .then(({ data }) => {
        setApproved(
          ((data as Shop[]) || []).map((s) => ({
            id: `u-${s.id}`, name: s.name, category: s.category, lat: s.lat, lng: s.lng,
            area: s.area ?? undefined, address: s.address ?? undefined, description: s.description ?? undefined,
            hours: s.hours ?? undefined, phone: s.phone ?? undefined, tags: s.tags?.length ? s.tags : undefined
          }))
        );
      });
  }, []);

  return [...ALL_SELLERS, ...approved];
}
