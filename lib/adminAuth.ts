"use client";

import { useSyncExternalStore } from "react";

/**
 * Admin sign-in for the contest build. There is no server and no database, so this is a simple password gate that
 * keeps the admin portal tidy; it is not real security. Set NEXT_PUBLIC_ADMIN_PASSWORD in Vercel to change it.
 */
const KEY = "deshimaps:admin";
export const ADMIN_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "deshimaps";

const listeners = new Set<() => void>();
const read = () => { try { return window.sessionStorage.getItem(KEY) === "1"; } catch { return false; } };

export function adminLogin(password: string): boolean {
  if (password !== ADMIN_PASSWORD) return false;
  try { window.sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
  listeners.forEach((l) => l());
  return true;
}
export function adminLogout() {
  try { window.sessionStorage.removeItem(KEY); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

export function useIsAdmin(): boolean {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, read, () => false);
}
