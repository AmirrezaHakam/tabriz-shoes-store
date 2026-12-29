"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { storeConfig } from "@/lib/store-config";

const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const MARKER_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46">
  <path d="M18 1C9.7 1 3 7.7 3 16c0 11 15 28 15 28s15-17 15-28C33 7.7 26.3 1 18 1z" fill="#5E6E46" stroke="#FAFBF8" stroke-width="2"/>
  <circle cx="18" cy="16" r="6" fill="#FAFBF8"/>
</svg>`;

/**
 * Leaflet is mounted imperatively so no React-19 peer dependency is required.
 * The map instance is always destroyed on cleanup, which is safe under React
 * Strict Mode's double effect invocation.
 */
export default function StoreMap() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [storeConfig.coordinates.lat, storeConfig.coordinates.lng],
      zoom: 16,
      scrollWheelZoom: false,
      attributionControl: true,
    });
    mapRef.current = map;

    L.tileLayer(TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    const icon = L.divIcon({
      className: "store-map-marker",
      html: MARKER_SVG,
      iconSize: [36, 46],
      iconAnchor: [18, 46],
      popupAnchor: [0, -42],
    });

    L.marker([storeConfig.coordinates.lat, storeConfig.coordinates.lng], {
      icon,
      title: `موقعیت ${storeConfig.name} در ${storeConfig.city}`,
      alt: `موقعیت ${storeConfig.name} در ${storeConfig.city}`,
    })
      .addTo(map)
      .bindPopup(
        `<div dir="rtl" lang="fa" style="font-family:inherit;min-width:180px;text-align:start;line-height:1.7">` +
          `<strong style="display:block;margin-bottom:4px;color:#1F2617">${storeConfig.name} — ${storeConfig.city}</strong>` +
          `<span style="color:#525C46;font-size:12px">${storeConfig.address.line}</span>` +
          `</div>`,
      );

    const invalidate = () => map.invalidateSize();
    window.addEventListener("resize", invalidate);
    const timer = window.setTimeout(invalidate, 0);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", invalidate);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="store-map-canvas relative z-0 h-72 w-full overflow-hidden rounded-[10px] border border-sage-100 bg-sage-50 sm:h-96"
      role="img"
      aria-label={`نقشه فروشگاه ${storeConfig.name} در ${storeConfig.city}، ${storeConfig.address.line}`}
    />
  );
}
