import type { LatLng } from "@/lib/sellers";

export type GeoFail = "denied" | "unavailable" | "timeout" | "insecure" | "unsupported";
export type GeoFix = { pos: LatLng; accuracy: number };

export class GeoError extends Error {
  kind: GeoFail;
  constructor(kind: GeoFail) { super(kind); this.kind = kind; }
}

const once = (opts: PositionOptions) =>
  new Promise<GeoFix>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ pos: { lat: coords.latitude, lng: coords.longitude }, accuracy: coords.accuracy }),
      reject,
      opts
    )
  );

/**
 * Best-available position. Never reuses a cached fix (maximumAge 0) and keeps listening for up to ~12 s so the
 * GPS can settle: resolves as soon as accuracy is <= 50 m, otherwise with the most accurate fix seen.
 * Only if high-accuracy gives nothing at all do we fall back to a coarse Wi-Fi / network fix.
 */
export async function getPosition(): Promise<GeoFix> {
  return getRawPosition();
}

async function getRawPosition(): Promise<GeoFix> {
  if (typeof navigator === "undefined" || !navigator.geolocation) throw new GeoError("unsupported");
  if (!window.isSecureContext) throw new GeoError("insecure");
  try {
    return await precise(12000, 50);
  } catch (e) {
    if (e instanceof GeoError && e.kind === "denied") throw e;
  }
  try {
    return await once({ enableHighAccuracy: false, timeout: 15000, maximumAge: 0 });
  } catch (e) {
    const code = (e as GeolocationPositionError).code;
    throw new GeoError(code === 1 ? "denied" : code === 3 ? "timeout" : "unavailable");
  }
}

const precise = (windowMs: number, goodEnoughM: number) =>
  new Promise<GeoFix>((resolve, reject) => {
    let best: GeoFix | null = null;
    let done = false;
    const finish = (fn: () => void) => { if (done) return; done = true; clearTimeout(timer); navigator.geolocation.clearWatch(id); fn(); };
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const fix = { pos: { lat: coords.latitude, lng: coords.longitude }, accuracy: coords.accuracy };
        if (!best || fix.accuracy < best.accuracy) best = fix;
        if (fix.accuracy <= goodEnoughM) finish(() => resolve(fix));
      },
      (err) => { if (err.code === 1) finish(() => reject(new GeoError("denied"))); else if (!best) finish(() => reject(new GeoError("unavailable"))); },
      { enableHighAccuracy: true, maximumAge: 0, timeout: windowMs }
    );
    const timer = setTimeout(() => finish(() => (best ? resolve(best) : reject(new GeoError("timeout")))), windowMs);
  });

/** Facebook / Messenger / Instagram in-app browsers usually block location. */
export const inAppBrowser = () => typeof navigator !== "undefined" && /FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\//i.test(navigator.userAgent);

/** A plain-language reason and what to do, in Bangla + English. */
export function geoMessage(kind: GeoFail): { bn: string; en: string } {
  const m: Record<GeoFail, { bn: string; en: string }> = {
    denied: {
      bn: "লোকেশনের অনুমতি বন্ধ আছে। ঠিকানা-বারের তালা (🔒) চেপে Location → Allow করুন, তারপর আবার চেষ্টা করুন।",
      en: "Location is blocked. Tap the lock icon next to the address bar, set Location to Allow, then try again."
    },
    unavailable: {
      bn: "আপনার অবস্থান পাওয়া যাচ্ছে না। ফোনের GPS / Location চালু করুন (কম্পিউটারে Wi-Fi চালু রাখুন) এবং আবার চেষ্টা করুন।",
      en: "Couldn't find your position. Turn on GPS / Location services (on a computer, keep Wi-Fi on) and try again."
    },
    timeout: {
      bn: "লোকেশন পেতে বেশি সময় লাগছে। খোলা জায়গায় গিয়ে আবার চেষ্টা করুন।",
      en: "Getting your location took too long. Try again, ideally outdoors."
    },
    insecure: {
      bn: "লোকেশন শুধু নিরাপদ (https) পেজে কাজ করে।",
      en: "Location only works on a secure (https) page."
    },
    unsupported: {
      bn: "এই ব্রাউজারে লোকেশন সাপোর্ট নেই।",
      en: "This browser doesn't support location."
    }
  };
  const base = m[kind];
  return inAppBrowser()
    ? { bn: `${base.bn} ফেসবুক/মেসেঞ্জারের ভেতরের ব্রাউজারে লোকেশন চলে না — Chrome বা Safari-তে খুলুন।`, en: `${base.en} You seem to be in an in-app browser (Facebook/Messenger): open this page in Chrome or Safari.` }
    : base;
}

/** Calls `cb` when the visitor changes the site's location permission (e.g. from Block to Allow). Returns cleanup. */
export function onPermissionChange(cb: () => void): () => void {
  let status: PermissionStatus | null = null;
  let cancelled = false;
  const handler = () => { if (status?.state === "granted") cb(); };
  navigator.permissions?.query({ name: "geolocation" }).then((p) => {
    if (cancelled) return;
    status = p; p.addEventListener("change", handler);
  }).catch(() => {});
  return () => { cancelled = true; status?.removeEventListener("change", handler); };
}
