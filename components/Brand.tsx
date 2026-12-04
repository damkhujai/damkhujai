import Image from "next/image";
import Link from "next/link";

export const TAGLINE = "মামা, আর কম হবে না?";

/** Compact brand (page headers, footer). Use <Hero> on the landing page for the large version. */
export default function Brand({ large = false }: { large?: boolean }) {
  return (
    <Link className={`brand${large ? " brand-large" : ""}`} href="/" aria-label="DESHI MAP home">
      <span className="brand-mark">
        <Image src="/deshi-map-logo.svg" alt="" width={large ? 88 : 40} height={large ? 88 : 40} unoptimized priority />
      </span>
      <span className="brand-word">
        DESHI<span> MAP</span>
        <small className="bn" lang="bn">{TAGLINE}</small>
      </span>
    </Link>
  );
}
