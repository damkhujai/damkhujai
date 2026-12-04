"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, LocateFixed, MapPin } from "lucide-react";

type Coords = { lat: number; lng: number };
type Status = "idle" | "locating" | "found" | "denied" | "unsupported";

// Default view: central Dhaka, used until (or unless) the visitor allows location access.
const DHAKA: Coords = { lat: 23.8103, lng: 90.4125 };

const FILTERS: { label: string; query: string }[] = [
  { label: "My location", query: "" },
  { label: "Restaurants", query: "restaurants" },
  { label: "Cafes", query: "cafes" },
  { label: "Grocery", query: "grocery stores" },
  { label: "Electronics", query: "electronics shops" },
  { label: "Mobile shops", query: "mobile phone shops" },
  { label: "Pharmacy", query: "pharmacy" },
  { label: "Hospitals", query: "hospitals" },
  { label: "ATMs & banks", query: "atm bank" }
];

export default function LocationMap({ onLocationFound }: { onLocationFound?: (text: string) => void }) {
  const [coords, setCoords] = useState<Coords>(DHAKA);
  const [status, setStatus] = useState<Status>("idle");
  const [filter, setFilter] = useState(0);

  const locate = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("unsupported");
      return;
    }
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        setCoords({ lat: c.latitude, lng: c.longitude });
        setStatus("found");
        onLocationFound?.(`${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}`);
      },
      () => setStatus("denied"),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  }, [onLocationFound]);

  // Ask for the location as soon as the landing page opens; the browser shows its own permission prompt.
  useEffect(() => {
    locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const here = `${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
  const term = FILTERS[filter].query;
  const q = term ? `${term} near ${here}` : here;
  const zoom = term ? 14 : 15;
  const embedSrc = `https://www.google.com/maps?q=${encodeURIComponent(q)}&z=${zoom}&output=embed`;
  const openSrc = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

  const note =
    status === "locating"
      ? "Finding your location… please allow access in the browser prompt."
      : status === "found"
        ? "Showing your current location."
        : status === "denied"
          ? "Location access is blocked, so the map is centred on Dhaka. Allow location for this site in your browser settings, then press “Use my location”."
          : status === "unsupported"
            ? "Your browser does not support location access. Showing Dhaka."
            : "Showing Dhaka until you share your location.";

  return (
    <section className="location-map" aria-label="Map of places near you">
      <div className="location-map-head">
        <div>
          <span className="location-map-title">
            <MapPin size={15} /> Explore near you
          </span>
          <p className={status === "denied" ? "location-map-note warn" : "location-map-note"}>{note}</p>
        </div>
        <button type="button" className="location-map-locate" onClick={locate} disabled={status === "locating"}>
          <LocateFixed size={15} /> {status === "locating" ? "Locating…" : "Use my location"}
        </button>
      </div>

      <div className="location-map-filters" role="group" aria-label="Map filter">
        {FILTERS.map((f, i) => (
          <button
            key={f.label}
            type="button"
            className={i === filter ? "active" : ""}
            aria-pressed={i === filter}
            onClick={() => setFilter(i)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="location-map-frame">
        <iframe
          key={embedSrc}
          title="Google Map"
          src={embedSrc}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>

      <a className="location-map-open" href={openSrc} target="_blank" rel="noreferrer">
        Open in Google Maps <ExternalLink size={13} />
      </a>
    </section>
  );
}
