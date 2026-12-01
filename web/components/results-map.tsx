"use client";
// Map of results using OpenStreetMap. Pins show a maker's AREA (approximate point),
// never an exact address. Loaded only in the browser to keep pages light.
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

export interface MapPin {
  id: string;
  lat: number;
  lng: number;
  label: string; // short text on the pin, e.g. "KES 550"
  title: string; // shown when tapped
  href: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function ResultsMap({ center, pins, height = 340 }: { center: { lat: number; lng: number }; pins: MapPin[]; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !ref.current) return;
      map = L.map(ref.current, { zoomControl: true, attributionControl: true }).setView([center.lat, center.lng], 13);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      // The buyer's chosen area
      L.circleMarker([center.lat, center.lng], { radius: 8, color: "#fff", weight: 3, fillColor: "#2563EB", fillOpacity: 1 })
        .addTo(map)
        .bindTooltip("You", { permanent: false });

      const points: [number, number][] = [[center.lat, center.lng]];
      for (const p of pins) {
        const icon = L.divIcon({ className: "map-pin", html: `<span>${esc(p.label)}</span>`, iconSize: undefined, iconAnchor: [30, 14] });
        L.marker([p.lat, p.lng], { icon, title: p.title, keyboard: true })
          .addTo(map)
          .bindPopup(`<strong>${esc(p.title)}</strong><br/><a href="${esc(p.href)}">Open</a>`);
        points.push([p.lat, p.lng]);
      }
      if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 14 });
    })();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [center.lat, center.lng, pins]);

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Map of results. Pins show each maker's area, not their address."
      style={{ height, width: "100%", borderRadius: 16, overflow: "hidden", background: "#E8ECE3" }}
    />
  );
}
