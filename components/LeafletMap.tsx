"use client";

/**
 * components/LeafletMap.tsx
 * Peta Leaflet + OpenStreetMap — 100% gratis, tanpa API key, tanpa tagihan.
 */

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

interface LeafletMapProps {
  lat: number;
  lng: number;
  destLat?: number;
  destLng?: number;
  courierName?: string;
  destAddress?: string;
  className?: string;
}

export default function LeafletMap({
  lat,
  lng,
  destLat,
  destLng,
  courierName = "Kurir Nayla Hijab",
  destAddress,
  className = "",
}: LeafletMapProps) {
  const mapRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const courierMarkerRef = useRef<any>(null);
  const destMarkerRef = useRef<any>(null);
  const lineRef = useRef<any>(null);

  // Inisialisasi peta satu kali
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    let isMounted = true;

    // Leaflet harus di-import client-side saja (tidak ada di SSR)
    import("leaflet").then((L) => {
      if (!isMounted || !containerRef.current || mapRef.current) return;

      // Bersihkan sisa instance Leaflet jika ada (mencegah "Map container is already initialized")
      if ((containerRef.current as any)._leaflet_id) {
        (containerRef.current as any)._leaflet_id = null;
      }

      // Fix icon default Leaflet yang sering hilang di Next.js
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(containerRef.current, {
        center: [lat, lng],
        zoom: 15,
        zoomControl: true,
        attributionControl: true,
      });

      // Tile layer OpenStreetMap — gratis selamanya
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      // Ikon kurir (oranye)
      const courierIcon = L.divIcon({
        className: "",
        html: `<div style="
          background:#d97706;
          border:3px solid white;
          border-radius:50%;
          width:38px;height:38px;
          display:flex;align-items:center;justify-content:center;
          box-shadow:0 2px 8px rgba(0,0,0,0.35);
          font-size:18px;
        ">🚴</div>`,
        iconSize: [38, 38],
        iconAnchor: [19, 19],
        popupAnchor: [0, -22],
      });

      // Ikon tujuan rumah pembeli (merah/hijau)
      const destIcon = L.divIcon({
        className: "",
        html: `<div style="
          background:#ef4444;
          border:3px solid white;
          border-radius:50%;
          width:38px;height:38px;
          display:flex;align-items:center;justify-content:center;
          box-shadow:0 2px 8px rgba(0,0,0,0.35);
          font-size:18px;
        ">🏠</div>`,
        iconSize: [38, 38],
        iconAnchor: [19, 38],
        popupAnchor: [0, -40],
      });

      // Marker kurir
      const courierMarker = L.marker([lat, lng], { icon: courierIcon })
        .addTo(map)
        .bindPopup(
          `<div style="font-weight:800;font-size:13px;min-width:140px">
            🚴 ${courierName}<br/>
            <span style="font-weight:600;font-size:11px;color:#555">Posisi kurir saat ini</span>
          </div>`
        );

      courierMarkerRef.current = courierMarker;

      // Marker tujuan (jika ada koordinat)
      if (destLat && destLng) {
        const destMarker = L.marker([destLat, destLng], { icon: destIcon })
          .addTo(map)
          .bindPopup(
            `<div style="font-weight:800;font-size:13px;min-width:140px">
              📍 Tujuan Pengiriman<br/>
              <span style="font-weight:600;font-size:11px;color:#555">${destAddress || "Alamat pembeli"}</span>
            </div>`
          );
        destMarkerRef.current = destMarker;

        // Garis dashed dari kurir ke tujuan
        const line = L.polyline([[lat, lng], [destLat, destLng]], {
          color: "#d97706",
          weight: 3,
          opacity: 0.6,
          dashArray: "8, 8",
        }).addTo(map);
        lineRef.current = line;

        // Fit bounds agar kedua marker terlihat
        map.fitBounds([[lat, lng], [destLat, destLng]], { padding: [50, 50] });
      }

      mapRef.current = map;
    });

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update posisi kurir & marker rumah pembeli saat lat/lng/destLat/destLng berubah
  useEffect(() => {
    if (!mapRef.current || !courierMarkerRef.current) return;

    import("leaflet").then((L) => {
      const map = mapRef.current;
      if (!map) return;

      const newLatLng = L.latLng(lat, lng);
      courierMarkerRef.current.setLatLng(newLatLng);

      if (destLat && destLng) {
        if (destMarkerRef.current) {
          destMarkerRef.current.setLatLng([destLat, destLng]);
        } else {
          const destIcon = L.divIcon({
            className: "",
            html: `<div style="
              background:#ef4444;
              border:3px solid white;
              border-radius:50%;
              width:38px;height:38px;
              display:flex;align-items:center;justify-content:center;
              box-shadow:0 2px 8px rgba(0,0,0,0.35);
              font-size:18px;
            ">🏠</div>`,
            iconSize: [38, 38],
            iconAnchor: [19, 38],
            popupAnchor: [0, -40],
          });
          destMarkerRef.current = L.marker([destLat, destLng], { icon: destIcon })
            .addTo(map)
            .bindPopup(
              `<div style="font-weight:800;font-size:13px;min-width:140px">
                🏠 Rumah Pembeli<br/>
                <span style="font-weight:600;font-size:11px;color:#555">${destAddress || "Alamat pembeli"}</span>
              </div>`
            );
        }

        if (lineRef.current) {
          lineRef.current.setLatLngs([
            [lat, lng],
            [destLat, destLng],
          ]);
        } else {
          lineRef.current = L.polyline([[lat, lng], [destLat, destLng]], {
            color: "#ea580c",
            weight: 4,
            opacity: 0.85,
            dashArray: "8, 8",
          }).addTo(map);
        }

        // Ambil rute jalan raya gratis dari OSRM agar kurir tidak tersesat
        fetch(
          `https://router.project-osrm.org/route/v1/driving/${lng},${lat};${destLng},${destLat}?overview=full&geometries=geojson`
        )
          .then((r) => r.json())
          .then((routeData) => {
            const coords = routeData?.routes?.[0]?.geometry?.coordinates;
            if (Array.isArray(coords) && coords.length > 0 && lineRef.current) {
              const latLngs = coords.map(([cLng, cLat]: [number, number]) => [cLat, cLng]);
              lineRef.current.setLatLngs(latLngs);
              lineRef.current.setStyle({ dashArray: undefined, weight: 5, opacity: 0.85, color: "#ea580c" });
            }
          })
          .catch(() => {
            // fallback tetap gunakan garis lurus putus-putus
          });

        map.fitBounds([[lat, lng], [destLat, destLng]], { padding: [50, 50] });
      } else {
        map.panTo(newLatLng, { animate: true, duration: 0.8 });
      }
    });
  }, [lat, lng, destLat, destLng, destAddress]);

  return (
    <div
      ref={containerRef}
      className={`w-full rounded-3xl overflow-hidden border-2 border-border shadow-cartoon ${className}`}
      style={{ height: "360px", minHeight: "280px" }}
    />
  );
}
