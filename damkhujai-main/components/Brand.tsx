import Image from "next/image";
import Link from "next/link";

export default function Brand() {
  return (
    <Link className="brand" href="/" aria-label="DAMKHUJ AI home">
      <span className="brand-mark">
        <Image src="/damkhuj-ai-logo.svg" alt="" width={40} height={40} unoptimized priority />
      </span>
      <span className="brand-word">
        DAMKHUJ<span> AI</span>
        <small>Bhai, Last koto rakhben?</small>
      </span>
    </Link>
  );
}
