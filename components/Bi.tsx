import type { ElementType } from "react";

/**
 * Hybrid label: Bangla + English side by side (or stacked).
 *   <Bi bn="খুঁজুন" en="Search" />            -> খুঁজুন · Search
 *   <Bi bn="খুঁজুন" en="Search" stack />       -> খুঁজুন (big) / Search (small)
 */
export default function Bi({
  bn,
  en,
  stack = false,
  sep = " · ",
  as: Tag = "span",
  className = ""
}: {
  bn: string;
  en: string;
  stack?: boolean;
  sep?: string;
  as?: ElementType;
  className?: string;
}) {
  return (
    <Tag className={`bi${stack ? " bi-stack" : ""} ${className}`.trim()}>
      <span className="bn" lang="bn">{bn}</span>
      {!stack && <span className="bi-sep" aria-hidden="true">{sep}</span>}
      <span className="en" lang="en">{en}</span>
    </Tag>
  );
}
