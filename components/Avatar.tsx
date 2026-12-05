"use client";

import { FACE_COUNT, faceFromName, parseFace, type Gender } from "@/lib/profiles";

// Skin tones, hair colours and backgrounds. Every face is picked from these by its number, so the same member always looks the same.
const SKIN = ["#f1c9a5", "#e5b48a", "#d99f73", "#c68a5e", "#b57a4f", "#a56b43", "#8f5a36", "#e8bd96"];
const HAIR = ["#14110f", "#1f1815", "#2b1d14", "#3a2819", "#0d0d0d", "#4a3426"];
const BG = ["#1f3a2b", "#27402f", "#243a3d", "#2c3350", "#3b2f4a", "#44332a", "#2f3a22", "#3a3a2a"];
const SHIRT = ["#2e7d5b", "#3b6fa0", "#8a5a9a", "#b5533c", "#5a6b7a", "#c9a227", "#2b2f36", "#7a8f3b"];

const pickBy = <T,>(xs: T[], n: number, salt: number) => xs[(n * 7 + salt * 13 + (n >> 1) * salt) % xs.length];

function Face({ g, n }: { g: Gender; n: number }) {
  const skin = pickBy(SKIN, n, 3), hair = pickBy(HAIR, n, 5), bg = pickBy(BG, n, 2), shirt = pickBy(SHIRT, n, 7);
  const style = n % 4;                // hair / beard style
  const specs = g === "m" ? n % 5 === 2 : n % 6 === 4;
  const smile = n % 3;                // 0 grin, 1 soft smile, 2 small smile
  const browY = 41 + (n % 2);
  const dark = "#1a1412";
  return (
    <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true" focusable="false">
      <rect width="80" height="80" fill={bg} />
      {/* long hair sits behind the head */}
      {g === "f" && (style === 0 || style === 2) && <path d="M18 44c-2-22 9-30 22-30s24 8 22 30c-1 14 3 22 3 26H15c0-4 4-12 3-26z" fill={hair} />}
      {g === "f" && style === 1 && <path d="M20 40c0-18 8-26 20-26s20 8 20 26c0 12 4 18 4 22H16c0-4 4-10 4-22z" fill={hair} />}
      {/* shoulders */}
      <path d="M8 80c0-14 12-22 32-22s32 8 32 22z" fill={shirt} />
      <path d="M32 58h16l-3 9a5 5 0 0 1-10 0z" fill={skin} />
      {/* neck */}
      <rect x="33" y="50" width="14" height="12" rx="5" fill={skin} />
      {/* ears */}
      <ellipse cx="22" cy="42" rx="3" ry="4.5" fill={skin} />
      <ellipse cx="58" cy="42" rx="3" ry="4.5" fill={skin} />
      {/* head */}
      <ellipse cx="40" cy="40" rx="18" ry="21" fill={skin} />
      {/* hair on top */}
      {g === "m" && style === 0 && <path d="M21 36c-1-15 8-21 19-21s20 6 19 21c-3-7-9-11-19-11s-16 4-19 11z" fill={hair} />}
      {g === "m" && style === 1 && <path d="M21 34c0-16 9-22 19-22s19 6 19 22c-2-5-5-9-8-10-6 2-14 3-22 1-3 2-6 5-8 9z" fill={hair} />}
      {g === "m" && style === 2 && <path d="M22 33c1-14 9-20 18-20s17 5 18 20c-4-4-8-7-18-7s-14 3-18 7z" fill={hair} />}
      {g === "m" && style === 3 && <path d="M21 37c-2-17 8-24 19-24s21 7 19 24c-2-9-8-13-19-13s-17 4-19 13z" fill={hair} />}
      {g === "f" && style !== 3 && <path d="M21 40c-2-16 6-25 19-25s21 9 19 25c-3-9-9-14-19-14s-16 5-19 14z" fill={hair} />}
      {g === "f" && style === 3 && (
        <>
          <path d="M21 40c-2-17 6-26 19-26s21 9 19 26c-3-9-9-14-19-14s-16 5-19 14z" fill={hair} />
          <circle cx="40" cy="12" r="7" fill={hair} />
        </>
      )}
      {/* brows, eyes */}
      <path d={`M28 ${browY}q4-3 8 0M44 ${browY}q4-3 8 0`} stroke={hair} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <ellipse cx="32" cy="45" rx="2" ry="2.3" fill={dark} />
      <ellipse cx="48" cy="45" rx="2" ry="2.3" fill={dark} />
      {specs && <g fill="none" stroke="#222" strokeWidth="1.5"><circle cx="32" cy="45" r="5.2" /><circle cx="48" cy="45" r="5.2" /><path d="M37.2 45h5.6" /></g>}
      {/* nose */}
      <path d="M40 47v6q-2 1.5-4 0" stroke="rgba(0,0,0,.3)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      {/* beard / moustache for some men */}
      {g === "m" && (n % 3 === 0) && <path d="M24 46c0 12 7 18 16 18s16-6 16-18c-2 6-6 8-8 8H32c-2 0-6-2-8-8z" fill={hair} opacity=".9" />}
      {g === "m" && (n % 3 === 1) && <path d="M32 55c3-3 13-3 16 0-3-1-5 1-8 1s-5-2-8-1z" fill={hair} />}
      {/* mouth */}
      {smile === 0 && <path d="M34 57q6 6 12 0z" fill="#fff" stroke="#7a2e2e" strokeWidth="1.3" strokeLinejoin="round" />}
      {smile === 1 && <path d="M34 57q6 5 12 0" stroke="#7a2e2e" strokeWidth="1.8" fill="none" strokeLinecap="round" />}
      {smile === 2 && <path d="M36 57.5q4 3 8 0" stroke="#7a2e2e" strokeWidth="1.8" fill="none" strokeLinecap="round" />}
    </svg>
  );
}

/**
 * Round portrait for the leaderboard. `src` is a face token like "m:7" (see lib/profiles.ts), drawn locally, so it always shows.
 * An old photo link (those hosts stopped loading) is replaced by a face picked from the name. No `src` at all → the first letter of the name.
 */
export default function Avatar({ name, src, big = false }: { name: string; src?: string; big?: boolean }) {
  const own = parseFace(src);
  const face = own ?? (src ? faceFromName(name) : null);
  const letter = Array.from(name.trim())[0]?.toUpperCase() ?? "?";
  return (
    <span className={`lb-avatar${big ? " big" : ""}${face ? " photo" : ""}`}>
      {face ? <Face g={face.g} n={face.n % FACE_COUNT} /> : letter}
    </span>
  );
}
