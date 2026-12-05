"use client";

import { useState } from "react";

/** Round portrait for the leaderboard. Falls back to the first letter of the name if there is no photo or it fails to load. */
export default function Avatar({ name, src, big = false }: { name: string; src?: string; big?: boolean }) {
  const [failed, setFailed] = useState(false);
  const letter = Array.from(name.trim())[0]?.toUpperCase() ?? "?";
  return (
    <span className={`lb-avatar${big ? " big" : ""}${src && !failed ? " photo" : ""}`}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      ) : letter}
    </span>
  );
}
