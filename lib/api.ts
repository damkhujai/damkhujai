export type SearchSource = {
  name?: string;
  url?: string;
  title?: string;
  snippet?: string;
};

export type SearchResult = {
  id?: string;
  name: string;
  description?: string;
  price?: number | string | null;
  currency?: string;
  seller?: string;
  location?: string;
  value_score?: number;
  reliability_score?: number;
  evidence_confidence?: number;
  advantages?: string[];
  disadvantages?: string[];
  explanation?: string;
  sources?: SearchSource[];
};

export type SearchResponse = {
  search_id?: string;
  status?: string;
  results?: SearchResult[];
  message?: string;
};

// By default, use the Next.js API route in this same Vercel project.
// Set NEXT_PUBLIC_API_BASE_URL only if you later move the backend elsewhere.
const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");

export async function searchProducts(query: string, location: string): Promise<SearchResponse> {
  const response = await fetch(`${API_BASE}/api/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, location: location || null, currency: "BDT" })
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.message || `Search failed (${response.status})`);
  }

  return response.json();
}
