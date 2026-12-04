import { randomBytes } from "node:crypto";
import { redis } from "@/lib/redis";
import { CATEGORIES, type CategoryId, type Seller } from "@/lib/sellers";

export type SellerInput = Omit<Seller, "id">;
export type Status = "pending" | "approved" | "rejected";

export type Submission = {
  id: string;
  ownerEmail: string;
  ownerName: string;
  status: Status;
  adminNote?: string;
  createdAt: number;
  updatedAt: number;
  data: SellerInput;
};

// This is a Bangladesh site, so reject pins that are clearly elsewhere.
const BOUNDS = { latMin: 20.5, latMax: 26.8, lngMin: 88.0, lngMax: 92.8 };

function str(v: unknown, max: number): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.replace(/\s+/g, " ").trim().slice(0, max);
  return t || undefined;
}

export function parseInput(body: unknown): { ok: true; data: SellerInput } | { ok: false; error: string } {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const name = str(b.name, 100);
  if (!name || name.length < 2) return { ok: false, error: "Enter the place name (at least 2 characters)." };
  const category = CATEGORIES.find((c) => c.id === b.category)?.id as CategoryId | undefined;
  if (!category) return { ok: false, error: "Choose a category." };
  const lat = Number(b.lat);
  const lng = Number(b.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { ok: false, error: "Pick the location on the map." };
  if (lat < BOUNDS.latMin || lat > BOUNDS.latMax || lng < BOUNDS.lngMin || lng > BOUNDS.lngMax) {
    return { ok: false, error: "That location is outside Bangladesh. Move the pin." };
  }
  const tags = Array.isArray(b.tags)
    ? b.tags.map((t) => str(t, 24)).filter((t): t is string => Boolean(t)).slice(0, 6)
    : [];
  return {
    ok: true,
    data: {
      name,
      category,
      lat: Math.round(lat * 1e6) / 1e6,
      lng: Math.round(lng * 1e6) / 1e6,
      area: str(b.area, 80),
      address: str(b.address, 200),
      description: str(b.description, 400),
      hours: str(b.hours, 80),
      phone: str(b.phone, 30),
      tags: tags.length ? tags : undefined
    }
  };
}

const key = (id: string) => `sub:${id}`;
const parse = (raw: string | null): Submission | null => {
  if (!raw) return null;
  try { return JSON.parse(raw) as Submission; } catch { return null; }
};

async function loadMany(ids: string[]): Promise<Submission[]> {
  if (!ids.length) return [];
  const raws = await redis<(string | null)[]>("MGET", ...ids.map(key));
  return raws.map(parse).filter((s): s is Submission => s !== null).sort((a, b) => b.createdAt - a.createdAt);
}

export async function getSubmission(id: string): Promise<Submission | null> {
  return parse(await redis<string | null>("GET", key(id)));
}

export async function listAll(): Promise<Submission[]> {
  return loadMany(await redis<string[]>("SMEMBERS", "subs"));
}

export async function listByOwner(email: string): Promise<Submission[]> {
  return loadMany(await redis<string[]>("SMEMBERS", `subs:owner:${email}`));
}

export async function countByOwner(email: string): Promise<number> {
  return redis<number>("SCARD", `subs:owner:${email}`);
}

export async function listApproved(): Promise<Seller[]> {
  const subs = await loadMany(await redis<string[]>("SMEMBERS", "subs:approved"));
  return subs.filter((s) => s.status === "approved").map((s) => ({ id: `u-${s.id}`, ...s.data }));
}

export async function createSubmission(owner: { email: string; name: string }, data: SellerInput, status: Status): Promise<Submission> {
  const now = Date.now();
  const sub: Submission = { id: randomBytes(8).toString("hex"), ownerEmail: owner.email, ownerName: owner.name, status, createdAt: now, updatedAt: now, data };
  await redis("SET", key(sub.id), JSON.stringify(sub));
  await redis("SADD", "subs", sub.id);
  await redis("SADD", `subs:owner:${owner.email}`, sub.id);
  if (status === "approved") await redis("SADD", "subs:approved", sub.id);
  return sub;
}

export async function setStatus(id: string, status: Status, adminNote?: string): Promise<Submission | null> {
  const sub = await getSubmission(id);
  if (!sub) return null;
  sub.status = status;
  sub.adminNote = adminNote?.slice(0, 300) || undefined;
  sub.updatedAt = Date.now();
  await redis("SET", key(id), JSON.stringify(sub));
  if (status === "approved") await redis("SADD", "subs:approved", id);
  else await redis("SREM", "subs:approved", id);
  return sub;
}

export async function removeSubmission(sub: Submission) {
  await redis("DEL", key(sub.id));
  await redis("SREM", "subs", sub.id);
  await redis("SREM", `subs:owner:${sub.ownerEmail}`, sub.id);
  await redis("SREM", "subs:approved", sub.id);
}
