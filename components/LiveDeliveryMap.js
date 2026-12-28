"use client";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

const CITY_COORDS = {
  Dundalk: [54.0038, -6.4018],
  Dublin: [53.3498, -6.2603],
  Belfast: [54.5973, -5.9301],
  Galway: [53.2707, -9.0568],
  Cork: [51.8985, -8.4756],
  Limerick: [52.6638, -8.6267],
};

export default function LiveDeliveryMap({ driverLat, driverLng, pickupCity, dropoffCity, status }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const carMarkerRef = useRef(null);

  const fallbackCoords = CITY_COORDS[pickupCity] || [54.0038, -6.4018];
  const lat = driverLat || fallbackCoords[0];
  const lng = driverLng || fallbackCoords[1];

  useEffect(() => {
    let isMounted = true;

    async function setupMap() {
      const L = (await import("leaflet")).default;
      if (!isMounted || !mapContainerRef.current) return;

      const yellowRedCarIcon = L.divIcon({
        className: "custom-car-marker",
        html: `
          <div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.8));">
            <svg width="40" height="40" viewBox="0 0 64 64" fill="none" xmlns="http://w3.org">
              <rect x="6" y="26" width="52" height="19" rx="6" fill="#dc2626" stroke="#facc15" stroke-width="3.5"/>
              <path d="M17 26L23 13H41L47 26H17Z" fill="#facc15" stroke="#dc2626" stroke-width="2.5"/>
              <path d="M24 16H40L44 25H20L24 16Z" fill="#171717"/>
              <circle cx="11" cy="35" r="3" fill="#fef08a"/>
              <circle cx="53" cy="35" r="3" fill="#fef08a"/>
              <circle cx="18" cy="46" r="6.5" fill="#0a0a0a" stroke="#facc15" stroke-width="3"/>
              <circle cx="46" cy="46" r="6.5" fill="#0a0a0a" stroke="#facc15" stroke-width="3"/>
            </svg>
          </div>
        `,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      });

      if (!mapInstanceRef.current) {
        const map = L.map(mapContainerRef.current).setView([lat, lng], 14);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 19,
        }).addTo(map);

        const pCoord = CITY_COORDS[pickupCity];
        const dCoord = CITY_COORDS[dropoffCity];
        if (pCoord) L.circleMarker(pCoord, { radius: 7, color: "#f97316", fillOpacity: 1 }).addTo(map).bindPopup(`Pickup: ${pickupCity}`);
        if (dCoord) L.circleMarker(dCoord, { radius: 7, color: "#16a34a", fillOpacity: 1 }).addTo(map).bindPopup(`Dropoff: ${dropoffCity}`);

        const marker = L.marker([lat, lng], { icon: yellowRedCarIcon }).addTo(map);
        marker.bindPopup(`<b>Courier Vehicle</b><br/>Status: ${status.toUpperCase()}`);

        mapInstanceRef.current = map;
        carMarkerRef.current = marker;

        setTimeout(() => {
          map.invalidateSize();
        }, 300);
      } else {
        carMarkerRef.current.setLatLng([lat, lng]);
        mapInstanceRef.current.panTo([lat, lng]);
      }
    }

    setupMap();
    return () => {
      isMounted = false;
    };
  }, [lat, lng, pickupCity, dropoffCity, status]);

  return (
    <div style={{ marginTop: "12px", marginBottom: "12px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          backgroundColor: "#0a0a0a",
          padding: "8px 12px",
          borderRadius: "8px 8px 0 0",
          border: "1px solid #262626",
          borderBottom: "none",
          fontSize: "12px",
        }}
      >
        <span style={{ color: "#facc15", fontWeight: "700" }}>🚗 Live GPS Tracking</span>
        <span style={{ color: driverLat ? "#22c55e" : "#a3a3a3", fontWeight: "600" }}>
          {driverLat ? "● Live Signal Active" : "Waiting for driver GPS..."}
        </span>
      </div>
      <div
        ref={mapContainerRef}
        style={{
          width: "100%",
          height: "240px",
          borderRadius: "0 0 8px 8px",
          border: "1px solid #262626",
          backgroundColor: "#e5e7eb",
          zIndex: 1,
        }}
      />
    </div>
  );
}
