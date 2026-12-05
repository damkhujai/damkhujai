"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Heart, LogIn, LogOut, ShieldCheck, Star, Store, Trophy, User as UserIcon } from "lucide-react";
import Bi from "@/components/Bi";
import { useIsAdmin, useUser } from "@/components/AuthBox";
import { sb } from "@/lib/supabase";

/** Top-right account control: Login when signed out; a menu with extra options once signed in. */
export default function AccountMenu() {
  const user = useUser();
  const isAdmin = useIsAdmin(user);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  if (user === undefined) return <div className="acct" aria-hidden="true" />;

  if (!user) {
    return (
      <div className="acct">
        <Link className="login-btn" href="/login"><LogIn size={15} /> <Bi bn="লগইন" en="Login" /></Link>
      </div>
    );
  }

  return (
    <div className="acct signed-in" ref={ref}>
      <Link className="lb-pill" href="/leaderboard" aria-label="লিডারবোর্ড"><Trophy size={15} /> <span className="bn" lang="bn">লিডারবোর্ড</span></Link>
      <button type="button" className="login-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <UserIcon size={15} /> <span className="acct-name">{user.email?.split("@")[0]}</span>
      </button>
      {open && (
        <div className="acct-menu" role="menu">
          <div className="acct-mail">{user.email}</div>
          <Link role="menuitem" href="/leaderboard" onClick={() => setOpen(false)}><Trophy size={15} /> <Bi bn="লিডারবোর্ড" en="Leaderboard" /></Link>
          <Link role="menuitem" href="/seller" onClick={() => setOpen(false)}><Store size={15} /> <Bi bn="দোকান যোগ করুন" en="List a store" /></Link>
          <Link role="menuitem" href="/map" onClick={() => setOpen(false)}><Star size={15} /> <Bi bn="রিভিউ ও রেটিং" en="Review & rate" /></Link>
          <Link role="menuitem" href="/profile" onClick={() => setOpen(false)}><Heart size={15} /> <Bi bn="আমার প্রোফাইল" en="My profile" /></Link>
          {isAdmin && <Link role="menuitem" href="/admin" onClick={() => setOpen(false)}><ShieldCheck size={15} /> <Bi bn="অ্যাডমিন প্যানেল" en="Admin panel" /></Link>}
          <button type="button" role="menuitem" onClick={() => { setOpen(false); sb().auth.signOut(); }}><LogOut size={15} /> <Bi bn="লগআউট" en="Log out" /></button>
        </div>
      )}
    </div>
  );
}
