import Image from "next/image";
import Link from "next/link";

export const TAGLINE = "ভাই, আশেপাশে কোথাও আছে নাকি?";

/** Compact brand: small logo + name + tagline. Used in every page header. */
export default function Brand() {
  return (
    <Link className="brand" href="/" aria-label="DESHI MAP home">
      <span className="brand-mark">
        <Image src="/deshi-map-logo.png" alt="" width={46} height={46} unoptimized priority />
      </span>
      <span className="brand-word">
        DESHI<span> MAP</span>
        <small className="bn" lang="bn">{TAGLINE}</small>
      </span>
    </Link>
  );
}
