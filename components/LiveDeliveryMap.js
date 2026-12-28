"use client";
import { useEffect, useRef } from "react";

// City fallback coordinates across Ireland before driver GPS pings arrive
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

  const fallbackCoords = CITY_COORDS[pickupCity] || [53.8, -6.5];
  const lat = driverLat || fallbackCoords[0];
  const lng = driverLng || fallbackCoords[1];

  useEffect(() => {
    // Load Leaflet CSS & JS dynamically so no extra npm build setup is needed
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com";
      document.head.appendChild(link);
    }

    const initMap = () => {
      const L = window.L;
      if (!L || !mapContainerRef.current) return;

      // Custom Yellow & Red SVG Car Icon
      const yellowRedCarIcon = L.divIcon({
        className: "custom-car-marker",
        html: `
          <div style="width:38px;height:38px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 2px 5px rgba(0,0,0,0.8));">
            <svg width="34" height="34" viewBox="0 0 64 64" fill="none" xmlns="http://w3.org">
              <!-- Red Car Body -->
              <rect x="8" y="26" width="48" height="18" rx="6" fill="#dc2626" stroke="#facc15" stroke-width="3"/>
              <!-- Yellow Cabin Roof -->
              <path d="M18 26L24 14H40L46 26H18Z" fill="#facc15" stroke="#dc2626" stroke-width="2.5"/>
              <!-- Dark Windows -->
              <path d="M25 17H39L43 25H21L25 17Z" fill="#171717"/>
              <!-- Headlights -->
              <circle cx="12" cy="34" r="2.5" fill="#fef08a"/>
              <circle cx="52" cy="34" r="2.5" fill="#fef08a"/>
              <!-- Wheels -->
              <circle cx="19" cy="45" r="6" fill="#0a0a0a" stroke="#facc15" stroke-width="2.5"/>
              <circle cx="45" cy="45" r="6" fill="#0a0a0a" stroke="#facc15" stroke-width="2.5"/>
            </svg>
          </div>
        `,
        iconSize: [38, 38],
        iconAnchor: [19, 19],
      });

      if (!mapInstanceRef.current) {
        const map = L.map(mapContainerRef.current).setView([lat, lng], 12);

        // Sleek dark map tiles matching Black & Orange UI
        L.tileLayer("https://{s}about:sanitized{z}/{x}/{y}{r}.png", {
          attribution: "&copy; OpenStreetMap",
          maxZoom: 19,
        }).addTo(map);

        // Pickup & Dropoff pins
        const pCoord = CITY_COORDS[pickupCity];
        const dCoord = CITY_COORDS[dropoffCity];
        if (pCoord) L.circleMarker(pCoord, { radius: 6, color: "#f97316", fillOpacity: 1 }).addTo(map).bindPopup(`Pickup: ${pickupCity}`);
        if (dCoord) L.circleMarker(dCoord, { radius: 6, color: "#22c55e", fillOpacity: 1 }).addTo(map).bindPopup(`Dropoff: ${dropoffCity}`);

        const marker = L.marker([lat, lng], { icon: yellowRedCarIcon }).addTo(map);
        marker.bindPopup(`<b>Courier Vehicle</b><br/>Status: ${status.toUpperCase()}`);

        mapInstanceRef.current = map;
        carMarkerRef.current = marker;
      } else {
        // Smoothly move car marker as new GPS coordinates arrive
        carMarkerRef.current.setLatLng([lat, lng]);
        mapInstanceRef.current.panTo([lat, lng]);
      }
    };

    if (window.L) {
      initMap();
    } else {
      const script = document.createElement("script");
      script.src = "https://unpkg.com";
      script.onload = initMap;
      document.body.appendChild(script);
    }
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
        <span style={{ color: driverLat ? "#22c55e" : "#a3a3a3" }}>
          {driverLat ? "● Live Signal Active" : "Waiting for driver GPS..."}
        </span>
      </div>
      <div
        ref={mapContainerRef}
        style={{
          width: "100%",
          height: "230px",
          borderRadius: "0 0 8px 8px",
          border: "1px solid #262626",
          zIndex: 1,
        }}
      />
    </div>
  );
}
