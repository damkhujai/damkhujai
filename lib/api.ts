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

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");

export async function searchProducts(query: string, location: string): Promise<SearchResponse> {
  if (!API_BASE) {
    throw new Error("The search service is not connected yet. The frontend is live, but the backend API still needs to be deployed and configured.");
  }

  const response = await fetch(`${API_BASE}/api/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, location: location || null, currency: "BDT" })
  });

  if (!response.ok) {
    const message = await response.text().catch(() => "");
    throw new Error(message || `Search failed (${response.status})`);
  }

  return response.json();
}
