"use client";

/**
 * components/CourierTracker.tsx
 * Live tracking kurir untuk halaman detail pesanan user.
 * Polling setiap 5 detik saat status pesanan = "shipping".
 */

import { useEffect, useState, useCallback } from "react";
import { MapPin, RefreshCw, Clock, Navigation, Share2 } from "lucide-react";
import dynamic from "next/dynamic";

const LeafletMap = dynamic(() => import("@/components/LeafletMap"), {
  ssr: false,
  loading: () => (
    <div
      className="w-full rounded-3xl border-2 border-border bg-secondary/40 flex items-center justify-center"
      style={{ height: 300 }}
    >
      <div className="text-center space-y-2">
        <div className="h-7 w-7 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-bold text-foreground/50">Memuat peta…</p>
      </div>
    </div>
  ),
});

interface CourierLocation {
  lat: number | null;
  lng: number | null;
  courier_name: string;
  notes: string;
  is_active: boolean;
  updated_at: string;
}

interface CourierTrackerProps {
  orderId: string;
}

export default function CourierTracker({ orderId }: CourierTrackerProps) {
  const [location, setLocation] = useState<CourierLocation | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLocation = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/location`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.success && json.location) {
        setLocation(json.location);
      }
    } catch {}
    finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchLocation();
    const timer = setInterval(fetchLocation, 5000);
    return () => clearInterval(timer);
  }, [fetchLocation]);

  const hasCoords = !!(location?.lat && location?.lng);

  return (
    <div className="rounded-3xl border-2 border-cyan-200 bg-gradient-to-br from-cyan-50 to-white p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-2xl bg-cyan-500 text-white flex items-center justify-center shrink-0">
            <Navigation className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-black font-nunito text-foreground">
              Live Tracking Kurir
            </h2>
            <p className="text-[11px] text-foreground/50">
              {location?.courier_name || "Kurir Nayla Hijab"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Status pulse */}
          {hasCoords && location?.is_active && (
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-green-600 bg-green-100 px-2.5 py-1 rounded-full border border-green-200">
              <span className="h-2 w-2 rounded-full bg-green-500 animate-ping" />
              Live
            </span>
          )}
          <button
            onClick={fetchLocation}
            className="p-1.5 rounded-xl border border-border bg-white hover:bg-secondary transition-all"
            title="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5 text-foreground/50" />
          </button>
        </div>
      </div>

      {/* Catatan kurir */}
      {location?.notes && (
        <div className="rounded-2xl bg-white border border-cyan-200 px-3.5 py-2.5 text-xs text-foreground/70 font-medium leading-relaxed">
          💬 {location.notes}
        </div>
      )}

      {/* Peta */}
      {loading ? (
        <div className="rounded-3xl border border-dashed border-border bg-white/70 p-8 text-center">
          <div className="h-7 w-7 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs font-bold text-foreground/50">Mengambil lokasi kurir…</p>
        </div>
      ) : hasCoords ? (
        <>
          <LeafletMap
            lat={location!.lat!}
            lng={location!.lng!}
            courierName={location?.courier_name || "Kurir Nayla Hijab"}
            className="h-[280px] sm:h-[320px]"
          />
          <div className="flex items-center justify-between p-3 rounded-2xl border border-border bg-white/90 text-xs">
            <div className="flex items-center gap-1.5 text-foreground/60">
              <Clock className="h-3 w-3" />
              <span>
                Diperbarui:{" "}
                {location?.updated_at
                  ? new Date(location.updated_at).toLocaleTimeString("id-ID")
                  : "—"}
              </span>
            </div>
            <a
              href={`https://www.openstreetmap.org/?mlat=${location!.lat}&mlon=${location!.lng}&zoom=16`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary font-black hover:underline flex items-center gap-1"
            >
              <Share2 className="h-3 w-3" /> Buka Peta
            </a>
          </div>
        </>
      ) : (
        <div className="rounded-3xl border border-dashed border-border bg-white/70 p-8 text-center space-y-2">
          <MapPin className="h-8 w-8 mx-auto text-foreground/20" />
          <p className="text-xs font-bold text-foreground/50">
            Kurir belum membagikan lokasi GPS atau sedang mempersiapkan pengiriman.
          </p>
        </div>
      )}
    </div>
  );
}
