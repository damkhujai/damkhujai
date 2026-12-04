"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Brand from "@/components/Brand";
import Bi from "@/components/Bi";
import AuthBox, { useUser } from "@/components/AuthBox";
import { supabaseReady } from "@/lib/supabase";

export default function LoginPage() {
  const user = useUser();
  const router = useRouter();

  // After logging in, go back to where the visitor came from (only same-site paths are allowed).
  useEffect(() => {
    if (!user) return;
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
  }, [user, router]);

  return (
    <main className="site-shell">
      <header className="site-nav wrap"><Brand /></header>
      <section className="page-main wrap">
        <div className="page-heading"><div>
          <div className="section-kicker"><Bi bn="লগইন" en="LOGIN" /></div>
          <h1><Bi bn="স্বাগতম" en="Welcome" /></h1>
          <p>One login for everyone. After logging in you can list a store and rate places.</p>
        </div></div>
        {!supabaseReady() && <div className="inline-error">Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.</div>}
        {user === undefined && <div className="loading-state">Loading…</div>}
        {user === null && <AuthBox />}
      </section>
    </main>
  );
}
