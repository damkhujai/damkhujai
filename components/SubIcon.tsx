import { SUBTYPES } from "@/lib/subtypes";

/** Line icon for a sub-type (see lib/subtypes.ts). */
export default function SubIcon({ id, size = 20 }: { id: string; size?: number }) {
  const t = SUBTYPES.find((s) => s.id === id);
  if (!t) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: t.icon }} />
  );
}
