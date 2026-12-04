import { PIN_PATH, subtypeById } from "@/lib/subtypes";

/** The coloured map pin with its white vendor icon (artwork from the vendor icon set). */
export default function SubIcon({ id, size = 24 }: { id: string; size?: number }) {
  const t = subtypeById(id);
  if (!t) return null;
  return (
    <svg width={size * 0.92} height={size} viewBox="0 0 48 52" aria-hidden="true">
      <path d={PIN_PATH} fill={t.color} stroke="#FFFFFF" strokeWidth={3.2} strokeLinejoin="round" />
      <g dangerouslySetInnerHTML={{ __html: t.icon }} />
    </svg>
  );
}

/** Same artwork as an SVG string, for Mapbox markers (static data only, never seller text). */
export function pinSvg(id: string): string {
  const t = subtypeById(id);
  if (!t) return "";
  return `<svg viewBox="0 0 48 52" xmlns="http://www.w3.org/2000/svg"><path d="${PIN_PATH}" fill="${t.color}" stroke="#FFFFFF" stroke-width="3.2" stroke-linejoin="round"/>${t.icon}</svg>`;
}
