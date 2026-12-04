import { NextResponse } from "next/server";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

/** Turn a thrown setup error into a friendly message for the UI. */
export function setupError(err: unknown) {
  const m = err instanceof Error ? err.message : "";
  if (m === "REDIS_NOT_CONFIGURED") return json({ message: "The database is not set up yet. Add the Upstash Redis environment variables in Vercel." }, 503);
  if (m === "SESSION_NOT_CONFIGURED") return json({ message: "Login is not configured yet. Add SESSION_SECRET (16+ characters) in Vercel." }, 503);
  console.error("API error:", err);
  return json({ message: "Something went wrong. Please try again." }, 500);
}
