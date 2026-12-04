"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Bi from "@/components/Bi";
import { sb, supabaseReady } from "@/lib/supabase";

/** undefined = still loading, null = signed out */
export function useUser(): User | null | undefined {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    if (!supabaseReady()) return setUser(null);
    sb().auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = sb().auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
}

/** true / false once known, null while loading or signed out. Admins are the emails in the `admins` table. */
export function useIsAdmin(user: User | null | undefined): boolean | null {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    if (!user) { setIsAdmin(null); return; }
    let live = true;
    sb().from("admins").select("email").then(({ data }) => { if (live) setIsAdmin(Boolean(data && data.length)); });
    return () => { live = false; };
  }, [user]);
  return isAdmin;
}

/** The one login / sign-up form for everybody: visitors, sellers and admins. */
export default function AuthBox() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const { error, data } = mode === "in"
      ? await sb().auth.signInWithPassword({ email: email.trim(), password })
      : await sb().auth.signUp({ email: email.trim(), password });
    setBusy(false);
    if (error) setMsg(error.message);
    else if (mode === "up" && !data.session) setMsg("Account created. Check your email and click the confirmation link, then log in.");
  }

  return (
    <form className="auth-box" onSubmit={submit}>
      <h2>{mode === "in" ? <Bi bn="লগইন" en="Log in" /> : <Bi bn="অ্যাকাউন্ট খুলুন" en="Create account" />}</h2>
      <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
      <label>Password<input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "in" ? "current-password" : "new-password"} /></label>
      {msg && <p className="auth-msg">{msg}</p>}
      <button className="primary-cta" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Log in" : "Sign up"}</button>
      <button type="button" className="auth-switch" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>
        {mode === "in" ? "New here? Create an account" : "Already have an account? Log in"}
      </button>
    </form>
  );
}
