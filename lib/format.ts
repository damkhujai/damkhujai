import type { SearchResult } from "./api";

export function score(value?: number) {
  return typeof value === "number" ? Math.round(value) : "—";
}

export function priceLabel(price: SearchResult["price"], currency = "BDT") {
  if (price === null || price === undefined || price === "") return "দাম দেওয়া নেই · Price not listed";
  if (typeof price === "number") {
    try {
      return new Intl.NumberFormat("en-BD", { style: "currency", currency, maximumFractionDigits: 0 }).format(price);
    } catch {
      return `${currency} ${price}`;
    }
  }
  return String(price);
}

export function mapQueryFor(item: SearchResult) {
  return [item.seller, item.location, "Bangladesh"].filter(Boolean).join(" ");
}

export function mapEmbedUrl(query: string) {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query || "Bangladesh")}&output=embed`;
}

export function mapOpenUrl(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || "Bangladesh")}`;
}

/** Only allow http(s) links coming from search data. */
export function safeUrl(url?: string) {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}
