// Loads the official Google Maps JavaScript API once, in the browser only.
// Needs NEXT_PUBLIC_GOOGLE_MAPS_API_KEY (see README). Without it the app falls back gracefully.
export const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";
// "DEMO_MAP_ID" works for the standard Google look. Create your own Map ID in Google Cloud for custom styling.
export const GOOGLE_MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || "DEMO_MAP_ID";

export const googleMapsEnabled = () => Boolean(GOOGLE_KEY);

const CALLBACK = "__damkhujaiGoogleMapsReady";
let loading: Promise<void> | null = null;

export function loadGoogleMaps(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Google Maps can only load in the browser."));
  if (!GOOGLE_KEY) return Promise.reject(new Error("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not set."));
  const g = (window as unknown as { google?: { maps?: { importLibrary?: unknown } } }).google;
  if (g?.maps?.importLibrary) return Promise.resolve();
  if (loading) return loading;

  loading = new Promise<void>((resolve, reject) => {
    const w = window as unknown as Record<string, unknown>;
    const fail = (msg: string) => {
      loading = null;
      reject(new Error(msg));
    };
    w[CALLBACK] = () => resolve();
    // Google calls this when the key is invalid, billing is off, or the domain is not allowed.
    w.gm_authFailure = () =>
      fail("Google Maps rejected the API key. Check the key, billing and allowed website addresses in Google Cloud.");

    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_KEY)}&v=weekly&loading=async&callback=${CALLBACK}`;
    s.async = true;
    s.onerror = () => fail("Could not load Google Maps. Check your connection.");
    document.head.appendChild(s);
  });
  return loading;
}
