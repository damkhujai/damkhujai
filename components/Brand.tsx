"use client";

import Image from "next/image";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { useSite } from "@/lib/store";

/** Compact brand: small logo + name + tagline (the tagline is editable in the admin portal). */
export default function Brand() {
  const { settings } = useSite();
  return (
    <Link className="brand" href="/" aria-label={`${SITE_NAME} home`}>
      <span className="brand-mark">
        <Image src="/deshi-map-logo.png" alt="" width={46} height={46} unoptimized priority />
      </span>
      <span className="brand-word">
        DESHI<span> MAPS</span>
        <small className="bn" lang="bn">{settings.tagline}</small>
      </span>
    </Link>
  );
}
