import { redirect } from "next/navigation";

// Search now lives on the home page. Keep old /search?q=... links working.
export default async function SearchRedirect({ searchParams }: { searchParams: Promise<{ q?: string; location?: string }> }) {
  const { q, location } = await searchParams;
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (location) params.set("location", location);
  const qs = params.toString();
  redirect(qs ? `/?${qs}#search` : "/#search");
}
