"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import Bi from "@/components/Bi";

/**
 * A visitor log-in form that deliberately does not work: this contest build has no accounts and no database,
 * so every attempt ends with the same notice. Nothing typed here is stored or sent anywhere.
 */
export function LoginForm() {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [shown, setShown] = useState(false);
  return (
    <form className="auth-box" onSubmit={(e) => { e.preventDefault(); setShown(true); setPw(""); }}>
      <h2><Bi bn="লগইন" en="Log in" /></h2>
      <label>Email<input type="email" required value={email} onChange={(e) => { setEmail(e.target.value); setShown(false); }} autoComplete="email" /></label>
      <label>Password<input type="password" required value={pw} onChange={(e) => { setPw(e.target.value); setShown(false); }} autoComplete="current-password" /></label>
      {shown && <p className="auth-msg" role="alert"><Bi bn="লগইন এখন চালু নেই।" en="Log in is not available right now." sep=" · " /></p>}
      <button className="primary-cta" type="submit"><Bi bn="লগইন" en="Log in" /></button>
    </form>
  );
}

export function LoginModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Log in">
        <button type="button" className="modal-x icon-btn" aria-label="Close" onClick={onClose}><X size={16} /></button>
        <LoginForm />
      </div>
    </div>
  );
}
