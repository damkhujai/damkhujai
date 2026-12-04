import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { CategoryId } from "@/lib/sellers";

let client: SupabaseClient | null = null;

export const supabaseReady = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** Created lazily in the browser so a missing env var never breaks the build. */
export function sb(): SupabaseClient {
  if (!client) client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "");
  return client;
}

export type Shop = {
  id: string; owner_id: string; owner_email: string | null; name: string; category: CategoryId;
  lat: number; lng: number; area: string | null; address: string | null; description: string | null; hours: string | null;
  phone: string | null; tags: string[] | null; price_level: number | null; is_owner: boolean; status: "pending" | "approved" | "rejected"; admin_note: string | null; created_at: string;
};

export type Review = {
  id: string; shop_id: string; user_id: string; user_email: string | null;
  rating: number; quality: number | null; affordability: number | null; service: number | null; comment: string | null; created_at: string; updated_at: string;
};

export type Report = {
  id: string; shop_id: string; reporter_id: string; reporter_email: string | null;
  reason: "wrong-location" | "closed" | "wrong-info" | "spam" | "other"; details: string | null;
  status: "open" | "resolved"; created_at: string;
};
