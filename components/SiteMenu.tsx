"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Gavel, LogIn, LogOut, Menu, ShieldCheck, Trophy } from "lucide-react";
import { LoginModal } from "@/components/FakeLogin";
import Bi from "@/components/Bi";
import { adminLogout, useIsAdmin } from "@/lib/adminAuth";
import { useSite } from "@/lib/store";

/** Top-right control: the leaderboard shortcut plus a menu with the pages the admin added. */
export default function SiteMenu() {
  const { pages } = useSite();
  const isAdmin = useIsAdmin();
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const nav = pages.filter((p) => p.published && p.showInNav);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <>
    <div className="acct signed-in" ref={ref}>
      <Link className="lb-pill" href="/leaderboard" aria-label="লিডারবোর্ড"><Trophy size={15} /> <span className="bn" lang="bn">লিডারবোর্ড</span></Link>
      <button type="button" className="login-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Menu size={15} /> <span className="acct-name"><Bi bn="মেনু" en="Menu" /></span>
      </button>
      {open && (
        <div className="acct-menu" role="menu">
          <button type="button" role="menuitem" onClick={() => { setOpen(false); setLoginOpen(true); }}><LogIn size={15} /> <Bi bn="লগইন" en="Log in" /></button>
          <Link role="menuitem" href="/" onClick={() => setOpen(false)}><Bi bn="ম্যাপ" en="Map" /></Link>
          <Link role="menuitem" href="/leaderboard" onClick={() => setOpen(false)}><Trophy size={15} /> <Bi bn="লিডারবোর্ড" en="Leaderboard" /></Link>
          <Link role="menuitem" href="/bidding" onClick={() => setOpen(false)}><Gavel size={15} /> <Bi bn="বিজ্ঞাপন বিড" en="Ad bidding" /></Link>
          {nav.map((p) => <Link key={p.id} role="menuitem" href={`/p/${p.slug}`} onClick={() => setOpen(false)}>{p.title}</Link>)}
          <Link role="menuitem" href="/admin" onClick={() => setOpen(false)}><ShieldCheck size={15} /> <Bi bn="অ্যাডমিন" en="Admin" /></Link>
          {isAdmin && <button type="button" role="menuitem" onClick={() => { setOpen(false); adminLogout(); }}><LogOut size={15} /> <Bi bn="অ্যাডমিন লগআউট" en="Admin log out" /></button>}
        </div>
      )}
    </div>
    <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </>
  );
}
