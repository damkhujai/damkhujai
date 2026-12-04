"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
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

export default function AuthBox({ allowSignup, title }: { allowSignup: boolean; title: string }) {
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
      <h2>{mode === "in" ? title : "Create seller account"}</h2>
      <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
      <label>Password<input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "in" ? "current-password" : "new-password"} /></label>
      {msg && <p className="auth-msg">{msg}</p>}
      <button className="primary-cta" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Log in" : "Sign up"}</button>
      {allowSignup && (
        <button type="button" className="auth-switch" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>
          {mode === "in" ? "New seller? Create an account" : "Already have an account? Log in"}
        </button>
      )}
    </form>
  );
}
