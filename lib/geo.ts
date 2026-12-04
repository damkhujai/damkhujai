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
 * Current position with a fallback: first precise GPS (8 s), then a coarse fix from Wi-Fi / mobile network (15 s).
 * Laptops and some phones have no GPS fix indoors, so the second try is what usually makes it work.
 */
export async function getPosition(): Promise<GeoFix> {
  if (typeof navigator === "undefined" || !navigator.geolocation) throw new GeoError("unsupported");
  if (!window.isSecureContext) throw new GeoError("insecure");
  try {
    return await once({ enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 });
  } catch (e) {
    if ((e as GeolocationPositionError).code === 1) throw new GeoError("denied");
  }
  try {
    return await once({ enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 });
  } catch (e) {
    const code = (e as GeolocationPositionError).code;
    throw new GeoError(code === 1 ? "denied" : code === 3 ? "timeout" : "unavailable");
  }
}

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
