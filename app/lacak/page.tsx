"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
  MapPin,
  Navigation,
  Share2,
  RefreshCw,
  LogIn,
  UserPlus,
  Bike,
  ShieldCheck,
  PhoneCall,
  Power,
  CheckCircle2,
  Clock,
  Search,
  Users,
  ChevronDown,
  Package,
} from "lucide-react";
import dynamic from "next/dynamic";

// Leaflet harus di-load dynamic (tidak ada SSR) karena pakai window/document
const LeafletMap = dynamic(() => import("@/components/LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full rounded-3xl border-2 border-border bg-secondary/40 flex items-center justify-center" style={{ height: 360 }}>
      <div className="text-center space-y-2">
        <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-bold text-foreground/50">Memuat peta…</p>
      </div>
    </div>
  ),
});

const WA_NUMBER = "6282321863369"; // WhatsApp Resmi Nayla Hijab

interface CourierData {
  isDelivering: boolean;
  courierName: string;
  courierPhone: string;
  destinationAddress?: string;
  notes?: string;
  lat: number | null;
  lng: number | null;
  accuracy?: number | null;
  speed?: number | null;
  lastUpdated: string;
}

interface BuyerProfile {
  id: string;
  username: string;
  email: string;
  full_name: string;
  phone: string;
  address: string;
}

export default function LacakLokasiPage() {
  const [isAuth, setIsAuth] = useState<boolean | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [userAddress, setUserAddress] = useState<string>("");
  const [destCoords, setDestCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [homeSearchQuery, setHomeSearchQuery] = useState("");
  const [homeSearching, setHomeSearching] = useState(false);
  const [homeSuggestions, setHomeSuggestions] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const [homeLatInput, setHomeLatInput] = useState("");
  const [homeLngInput, setHomeLngInput] = useState("");
  const [homeSaving, setHomeSaving] = useState(false);
  const [homeNotice, setHomeNotice] = useState<string | null>(null);
  const [arrivedPopupOpen, setArrivedPopupOpen] = useState(false);
  const hasShownArrivedPopup = useRef(false);
  const [courierData, setCourierData] = useState<CourierData | null>(null);
  const [, setLoading] = useState(true);
  const [, setUpdatingGps] = useState(false);
  const [watchActive, setWatchActive] = useState(false);
  const [messageNotice, setMessageNotice] = useState<string | null>(null);
  const [notesInput, setNotesInput] = useState("");
  const watchIdRef = useRef<number | null>(null);
  const notesInitialized = useRef(false);
  const [gpsPermissionModal, setGpsPermissionModal] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [notesEditing, setNotesEditing] = useState(false);
  const [courierAddressLabel, setCourierAddressLabel] = useState<string>("");
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);

  // State daftar pembeli (admin only)
  const [buyers, setBuyers] = useState<BuyerProfile[]>([]);
  const [buyerSearch, setBuyerSearch] = useState("");
  const [buyerPanelOpen, setBuyerPanelOpen] = useState(false);
  const [selectedBuyer, setSelectedBuyer] = useState<BuyerProfile | null>(null);

  // 1. Cek sesi & role via API (cookie HttpOnly tidak bisa dibaca JS langsung)
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await res.json();

        if (data.isAuth) {
          setIsAuth(true);
          setIsAdmin(data.isAdmin === true);
          if (typeof data.address === "string") {
            setUserAddress(data.address);
            setHomeSearchQuery(data.address);
          }
          if (typeof data.homeLat === "number" && typeof data.homeLng === "number") {
            setDestCoords({ lat: data.homeLat, lng: data.homeLng });
            setHomeLatInput(String(data.homeLat));
            setHomeLngInput(String(data.homeLng));
          }
        } else {
          setIsAuth(false);
        }
      } catch {
        // Fallback: cek cookie admin_fallback yang bisa dibaca JS
        const hasAdminFallback =
          typeof document !== "undefined" &&
          document.cookie.includes("admin_fallback=1");
        if (hasAdminFallback) {
          setIsAuth(true);
          setIsAdmin(true);
        } else {
          setIsAuth(false);
        }
      }
    };

    checkAuth();
  }, []);

  // Fetch daftar pembeli dengan alamat (admin only)
  const fetchBuyers = useCallback(async (q = "") => {
    try {
      const res = await fetch(`/api/admin/buyers?q=${encodeURIComponent(q)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.success) setBuyers(json.buyers ?? []);
    } catch {}
  }, []);

  useEffect(() => {
    if (isAdmin) fetchBuyers();
  }, [isAdmin, fetchBuyers]);

  // 2. Fetch data kurir live
  const fetchCourier = useCallback(async () => {
    try {
      const res = await fetch("/api/courier/location", { cache: "no-store" });
      const json = await res.json();
      if (json.success && json.data) {
        setCourierData(json.data);
        if (json.data.status === "arrived") {
          if (!hasShownArrivedPopup.current) {
            hasShownArrivedPopup.current = true;
            setArrivedPopupOpen(true);
          }
        } else {
          hasShownArrivedPopup.current = false;
        }
        if (!notesInitialized.current && json.data.notes) {
          setNotesInput(json.data.notes);
          notesInitialized.current = true;
        }
      }
    } catch (err) {
      console.error("Gagal load lokasi kurir:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourier();
    // Polling interval tiap 5 detik untuk pembeli melihat pergerakan kurir secara live
    const timer = setInterval(fetchCourier, 5000);
    return () => clearInterval(timer);
  }, [fetchCourier]);

  // Geocode alamat tujuan (alamat user atau tujuan yang dipilih admin) agar muncul marker rumah pembeli di peta
  useEffect(() => {
    if (!isAdmin && homeLatInput && homeLngInput) return;
    const rawAddress = isAdmin ? courierData?.destinationAddress : userAddress;
    if (!rawAddress || rawAddress.trim().length < 5) {
      setDestCoords(null);
      return;
    }

    // Jika formatnya "Nama — (WA: 08xxx) — Alamat Lengkap", ambil bagian alamat terakhir
    const parts = rawAddress.split("—");
    const cleanQuery = (parts.length > 1 ? parts[parts.length - 1] : rawAddress).trim();

    let cancelled = false;
    const geocode = async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(cleanQuery)}`
        );
        const results = await res.json();
        if (!cancelled && Array.isArray(results) && results.length > 0) {
          const lat = parseFloat(results[0].lat);
          const lng = parseFloat(results[0].lon);
          if (!isNaN(lat) && !isNaN(lng)) {
            setDestCoords({ lat, lng });
          }
        }
      } catch {
        // abaikan jika geocoding gagal
      }
    };

    geocode();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, courierData?.destinationAddress, userAddress, homeLatInput, homeLngInput]);

  // Reverse geocode posisi kurir saat ini → nama jalan/wilayah
  useEffect(() => {
    if (!courierData?.lat || !courierData?.lng) {
      setCourierAddressLabel("");
      return;
    }
    let cancelled = false;
    const reverseGeocode = async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${courierData.lat}&lon=${courierData.lng}&zoom=16&addressdetails=1`
        );
        const data = await res.json();
        if (!cancelled && data?.display_name) {
          // Ambil bagian ringkas: nama jalan + kelurahan + kota
          const a = data.address || {};
          const parts = [
            a.road || a.pedestrian || a.path,
            a.suburb || a.village || a.town || a.neighbourhood,
            a.city || a.regency || a.county,
          ].filter(Boolean);
          setCourierAddressLabel(parts.length > 0 ? parts.join(", ") : data.display_name.split(",").slice(0, 3).join(","));
        }
      } catch {
        // abaikan error reverse geocode
      }
    };
    reverseGeocode();
    return () => { cancelled = true; };
  }, [courierData?.lat, courierData?.lng]);
  const handleSearchHomeAddress = async () => {
    const q = homeSearchQuery.trim();
    if (!q) return;
    setHomeSearching(true);
    setHomeNotice(null);
    setHomeSuggestions([]);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`
      );
      const results = await res.json();
      if (Array.isArray(results) && results.length > 0) {
        setHomeSuggestions(results);
        setHomeNotice("Pilih lokasi rumah Anda dari daftar di bawah ini:");
      } else {
        setHomeNotice("Alamat tidak ditemukan. Coba kata kunci lebih spesifik atau isi koordinat manual.");
      }
    } catch {
      setHomeNotice("Gagal mencari alamat. Periksa koneksi internet Anda.");
    } finally {
      setHomeSearching(false);
    }
  };

  const handleSelectHomeSuggestion = (item: { display_name: string; lat: string; lon: string }) => {
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);
    if (!isNaN(lat) && !isNaN(lng)) {
      setHomeSearchQuery(item.display_name);
      setHomeLatInput(lat.toFixed(6));
      setHomeLngInput(lng.toFixed(6));
      setDestCoords({ lat, lng });
      setUserAddress(item.display_name);
      setHomeSuggestions([]);
      setHomeNotice("Lokasi dipilih! Klik 'Simpan Lokasi Rumah' agar tersimpan untuk kurir.");
    }
  };

  // User: Gunakan GPS perangkat saat ini sebagai lokasi rumah
  const handleUseCurrentHomeGps = () => {
    if (!navigator.geolocation) {
      setHomeNotice("Browser tidak mendukung GPS.");
      return;
    }
    setHomeNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setHomeLatInput(lat.toFixed(6));
        setHomeLngInput(lng.toFixed(6));
        setDestCoords({ lat, lng });
        setHomeNotice("Koordinat GPS saat ini berhasil diambil! Klik 'Simpan Lokasi Rumah'.");
      },
      () => setHomeNotice("Gagal mengambil lokasi GPS. Pastikan izin lokasi diaktifkan.")
    );
  };

  // User: Simpan alamat & titik koordinat rumah ke profil
  const handleSaveHomeLocation = async () => {
    const lat = parseFloat(homeLatInput);
    const lng = parseFloat(homeLngInput);
    if (isNaN(lat) || isNaN(lng)) {
      setHomeNotice("Titik koordinat Latitude & Longitude harus berupa angka yang valid.");
      return;
    }
    setHomeSaving(true);
    setHomeNotice(null);
    try {
      const res = await fetch("/api/profile/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: homeSearchQuery.trim() || userAddress || `${lat}, ${lng}`,
          home_lat: lat,
          home_lng: lng,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Gagal menyimpan lokasi rumah.");
      }
      setUserAddress(homeSearchQuery.trim() || userAddress || `${lat}, ${lng}`);
      setDestCoords({ lat, lng });
      setHomeNotice("Lokasi rumah berhasil disimpan dan ditandai di peta!");
    } catch (err: any) {
      setHomeNotice(err?.message || "Gagal menyimpan lokasi rumah.");
    } finally {
      setHomeSaving(false);
    }
  };

  // Pilih pembeli → set sebagai tujuan pengiriman
  const selectBuyer = async (buyer: BuyerProfile) => {
    setSelectedBuyer(buyer);
    setBuyerPanelOpen(false);
    const dest = [
      buyer.full_name || buyer.username,
      buyer.phone ? `(WA: ${buyer.phone})` : "",
      buyer.address,
    ]
      .filter(Boolean)
      .join(" — ");

    await pushLocationToApi({ destinationAddress: dest });
  };

  // 3. Admin: Kirim pembaruan lokasi ke API
  const pushLocationToApi = async (data: Partial<CourierData>) => {
    try {
      const res = await fetch("/api/courier/location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success) {
        setCourierData(json.data);
      }
    } catch (err) {
      console.error("Gagal update lokasi kurir:", err);
    }
  };

  // 4. Admin: Mulai bagikan GPS live (WatchPosition)
  const startLiveTracking = () => {
    setMessageNotice(null); // clear pesan error lama
    setGpsPermissionModal(true);
    document.body.style.overflow = "hidden";
  };

  const confirmStartTracking = async () => {
    setGpsPermissionModal(false);
    document.body.style.overflow = "";

    // 1. Cek HTTPS — geolocation tidak bekerja di HTTP (kecuali localhost)
    const isSecure =
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    if (!isSecure) {
      setWatchActive(false);
      setMessageNotice(
        "GPS memerlukan koneksi HTTPS. Gunakan nayla-hijab.vercel.app atau aktifkan SSL di lokal."
      );
      return;
    }

    // 2. Cek ketersediaan API
    if (!navigator.geolocation) {
      setMessageNotice("Browser ini tidak mendukung GPS. Gunakan Chrome/Safari versi terbaru.");
      return;
    }

    // 3. Langsung minta GPS — biarkan browser yang tampilkan popup izin
    // (Tidak pakai permissions.query karena hasilnya tidak reliable setelah user ubah izin)
    setUpdatingGps(true);
    setWatchActive(true);
    setMessageNotice("Meminta izin GPS… Ketuk 'Izinkan' pada popup browser jika muncul.");

    // 4. Kirim status mulai antar ke API (tanpa koordinat dulu)
    pushLocationToApi({
      isDelivering: true,
      notes: notesInput || "Sedang dalam perjalanan mengantar pesanan",
    });

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, accuracy, speed } = pos.coords;
        setGpsAccuracy(accuracy);
        setUpdatingGps(false);
        setMessageNotice(
          accuracy <= 50
            ? `✅ GPS aktif — akurasi ±${Math.round(accuracy)}m. Lokasi disiarkan ke pembeli.`
            : `📶 GPS aktif — akurasi ±${Math.round(accuracy)}m (Wi-Fi/jaringan, bukan GPS hardware).`
        );
        pushLocationToApi({
          lat,
          lng,
          accuracy,
          speed,
          isDelivering: true,
          notes: notesInput,
        });
      },
      (err: GeolocationPositionError) => {
        const messages: Record<number, string> = {
          1: "Izin lokasi diblokir. Ketuk ikon 🔒 di address bar → Lokasi → Izinkan, lalu coba lagi.",
          2: "Sinyal GPS tidak tersedia. Pindah ke luar ruangan atau aktifkan GPS di pengaturan HP.",
          3: "GPS timeout. Pastikan GPS aktif dan sinyal cukup, lalu coba lagi.",
        };
        const msg = messages[err.code] ?? `GPS error (kode ${err.code}): ${err.message}`;
        console.warn("GPS watchPosition error:", err.code, err.message);
        setUpdatingGps(false);
        setWatchActive(false);
        setGpsAccuracy(null);
        setMessageNotice(msg);

        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }

        // Reset isDelivering karena GPS gagal
        pushLocationToApi({ isDelivering: false, lat: null, lng: null });
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
    );

    watchIdRef.current = id;
  };

  // 5. Admin: Berhenti antar
  const stopLiveTracking = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setWatchActive(false);
    setMessageNotice("Pengantaran selesai / dihentikan.");
    // Reset koordinat ke null agar marker kurir tidak tampil lagi di peta
    pushLocationToApi({
      isDelivering: false,
      lat: null,
      lng: null,
      accuracy: null,
      speed: null,
      notes: "Pengantaran selesai / kurir telah sampai",
    });
  };

  // Admin: Simpan catatan dengan feedback visual
  const handleSaveNotes = async () => {
    await pushLocationToApi({ notes: notesInput });
    setNotesEditing(false);
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 2500);
  };

  // Jika belum login, tampilkan layar suruh login / register terlebih dahulu
  if (isAuth === false) {
    return (
      <main className="container max-w-lg py-12 px-4 sm:px-6">
        <div className="rounded-3xl border border-border bg-white/80 backdrop-blur-xl p-8 sm:p-10 text-center space-y-6 shadow-cartoon">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-primary/10 text-primary shadow-cartoon-sm">
            <Bike className="h-8 w-8 stroke-[2.2]" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-black font-nunito tracking-tight text-foreground">
              Masuk untuk Mengakses Lacak Kurir
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-foreground/60 leading-relaxed">
              Silakan login atau register terlebih dahulu untuk melihat posisi live kurir Nayla Hijab yang sedang menuju ke lokasi pengantaran Anda.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/auth/login"
              className="flex-1 cartoon-btn inline-flex items-center justify-center gap-2 bg-primary text-white px-5 py-3 text-xs sm:text-sm font-black rounded-2xl shadow-cartoon-sm hover:scale-105 active:scale-95 transition-all"
            >
              <LogIn className="h-4 w-4" />
              <span>Masuk / Login</span>
            </Link>
            <Link
              href="/auth/sign-up"
              className="flex-1 cartoon-btn inline-flex items-center justify-center gap-2 bg-white text-foreground border border-border px-5 py-3 text-xs sm:text-sm font-black rounded-2xl shadow-cartoon-sm hover:scale-105 active:scale-95 transition-all"
            >
              <UserPlus className="h-4 w-4 text-primary" />
              <span>Daftar Akun</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const hasLocation = !!(courierData?.lat && courierData?.lng);

  return (
    <main className="container max-w-3xl py-8 px-4 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl border border-border bg-primary shadow-cartoon-sm flex items-center justify-center text-white shrink-0">
            <Bike className="h-6 w-6 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black font-nunito tracking-tight text-foreground">
                Lacak Kurir
              </h1>
              {isAdmin && (
                <span className="px-2.5 py-0.5 rounded-full bg-cartoon-purple text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                  Mode Admin/Kurir
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-foreground/60">
              Pantau pergerakan kurir Nayla Hijab menuju lokasi pengantaran
            </p>
          </div>
        </div>

        <button
          onClick={fetchCourier}
          className="p-2 border border-border rounded-xl bg-white hover:bg-secondary text-foreground/70 transition-all"
          title="Refresh Lokasi"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {/* Shortcut Pesanan — tampil untuk semua user (bukan admin) */}
      {!isAdmin && (
        <Link
          href="/account/orders"
          className="flex items-center justify-between gap-4 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/5 to-amber-50/60 px-5 py-4 hover:from-primary/10 hover:border-primary/40 transition-all group shadow-sm"
        >
          <div className="flex items-center gap-3.5">
            <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 group-hover:bg-primary/15 transition-colors">
              <Package className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-black text-foreground">Lihat Pesanan Saya</p>
              <p className="text-xs text-foreground/50 font-medium">Riwayat & status semua pesanan</p>
            </div>
          </div>
          <span className="text-xs font-black text-primary bg-primary/10 px-3 py-1.5 rounded-full group-hover:bg-primary group-hover:text-white transition-all">
            Buka →
          </span>
        </Link>
      )}

      {/* Status Box */}
      <div className={`rounded-3xl border p-5 sm:p-6 transition-all ${
        courierData?.isDelivering
          ? "border-amber-400/40 bg-gradient-to-r from-amber-500/10 via-amber-400/5 to-white"
          : "border-border bg-white"
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 border ${
              courierData?.isDelivering
                ? "bg-amber-500 text-white border-amber-600 animate-pulse"
                : "bg-secondary text-foreground/60 border-border"
            }`}>
              <Navigation className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-foreground/60">Status Pengantaran:</span>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-black uppercase ${
                  courierData?.isDelivering
                    ? "bg-green-100 text-green-700 border border-green-300"
                    : "bg-gray-100 text-gray-600 border border-gray-200"
                }`}>
                  {courierData?.isDelivering ? "🚀 Kurir Sedang OTW" : "Standby di Toko"}
                </span>
              </div>
              <h3 className="text-base font-black font-nunito text-foreground mt-0.5">
                {courierData?.courierName || "Kurir Nayla Hijab (Admin)"}
              </h3>
              <p className="text-xs font-medium text-foreground/70 mt-0.5">
                {courierData?.notes || "Siap mengantarkan pesanan hijab Anda."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <a
              href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent("Halo Admin / Kurir Nayla Hijab, saya ingin menanyakan status pesanan saya.")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black bg-[#25D366] text-white rounded-xl shadow-xs hover:bg-[#1db954] transition-all"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              Hubungi Kurir
            </a>
          </div>
        </div>

        {(isAdmin ? courierData?.destinationAddress : true) && (
          <div className="mt-4 pt-3 border-t border-border/50 text-xs text-foreground/80 flex flex-col gap-1.5">
            {/* Posisi kurir saat ini — hanya tampil untuk admin saat GPS aktif */}
            {isAdmin && courierData?.lat && courierData?.lng && (
              <div className="flex items-start gap-2">
                <Bike className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Posisi Kurir Sekarang:</strong>{" "}
                  {courierAddressLabel || `${Number(courierData.lat).toFixed(5)}, ${Number(courierData.lng).toFixed(5)}`}
                </span>
              </div>
            )}
            {/* Tujuan pengantaran */}
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <span>
                <strong>Tujuan Pengantaran:</strong>{" "}
                {isAdmin
                  ? courierData?.destinationAddress || "Belum dipilih"
                  : userAddress || "Alamat belum diisi (lengkapi di Pengaturan Akun)"}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* KHUSUS USER: Panel Cari Alamat / Atur Titik Koordinat Rumah */}
      {!isAdmin && (
        <div className="rounded-3xl border border-border bg-white p-5 shadow-cartoon-sm space-y-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-black font-nunito">Atur Alamat &amp; Titik Koordinat Rumah</h2>
          </div>
          <p className="text-xs text-foreground/70 font-bold">
            Cari alamat rumah atau isi titik koordinat agar ikon rumah Anda muncul di peta kurir.
          </p>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={homeSearchQuery}
              onChange={(e) => setHomeSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearchHomeAddress()}
              placeholder="Cari alamat rumah (contoh: Jl. Raya Soreang No. 10, Bandung)..."
              className="flex-1 rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="button"
              onClick={handleSearchHomeAddress}
              disabled={homeSearching}
              className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-black border border-border hover:bg-secondary/80 disabled:opacity-50"
            >
              {homeSearching ? "Mencari..." : "Cari Alamat"}
            </button>
          </div>

          {homeSuggestions.length > 0 && (
            <div className="rounded-2xl border border-border bg-muted/20 divide-y divide-border/50 max-h-48 overflow-y-auto">
              {homeSuggestions.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectHomeSuggestion(item)}
                  className="w-full text-left px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-primary/10 transition-colors flex items-start gap-2"
                >
                  <MapPin className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{item.display_name}</span>
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={homeLatInput}
              onChange={(e) => setHomeLatInput(e.target.value)}
              placeholder="Latitude (contoh: -7.031887)"
              className="rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <input
              type="text"
              value={homeLngInput}
              onChange={(e) => setHomeLngInput(e.target.value)}
              placeholder="Longitude (contoh: 107.541514)"
              className="rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUseCurrentHomeGps}
              className="px-3.5 py-2 rounded-xl border border-border bg-white text-xs font-black text-foreground hover:bg-muted/40"
            >
              Gunakan Lokasi GPS Saya
            </button>
            <button
              type="button"
              onClick={handleSaveHomeLocation}
              disabled={homeSaving}
              className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-black hover:bg-primary/90 disabled:opacity-50"
            >
              {homeSaving ? "Menyimpan..." : "Simpan Lokasi Rumah"}
            </button>
          </div>

          {homeNotice && (
            <p className="text-xs font-bold text-primary">{homeNotice}</p>
          )}
        </div>
      )}

      {/* KHUSUS ADMIN: Panel Pilih Pembeli Tujuan */}
      {isAdmin && (
        <div className="rounded-3xl border border-border bg-white p-5 shadow-cartoon-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-black font-nunito">Pilih Pembeli / Tujuan Pengiriman</h2>
            </div>
            <button
              onClick={() => setBuyerPanelOpen((v) => !v)}
              className="flex items-center gap-1 text-xs font-black text-primary hover:underline"
            >
              {buyerPanelOpen ? "Tutup" : "Pilih"}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${buyerPanelOpen ? "rotate-180" : ""}`} />
            </button>
          </div>

          {/* Pembeli yang dipilih */}
          {selectedBuyer ? (
            <div className="rounded-2xl bg-primary/5 border border-primary/20 px-4 py-3 space-y-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-black text-primary">
                  {selectedBuyer.full_name || selectedBuyer.username}
                </p>
                <button
                  onClick={() => {
                    setSelectedBuyer(null);
                    setBuyerPanelOpen(true);
                  }}
                  className="text-[10px] font-bold text-foreground/40 hover:text-primary"
                >
                  Ganti
                </button>
              </div>
              {selectedBuyer.phone && (
                <p className="text-[11px] text-foreground/60 flex items-center gap-1">
                  📱 {selectedBuyer.phone}
                </p>
              )}
              <p className="text-[11px] text-foreground/70 flex items-start gap-1 leading-relaxed">
                <MapPin className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                {selectedBuyer.address}
              </p>
            </div>
          ) : (
            <p className="text-xs text-foreground/50 font-medium">
              Belum ada pembeli dipilih. Klik <strong>Pilih</strong> untuk memilih tujuan pengiriman.
            </p>
          )}

          {/* Dropdown daftar pembeli */}
          {buyerPanelOpen && (
            <div className="space-y-2">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground/30" />
                <input
                  type="text"
                  value={buyerSearch}
                  onChange={(e) => {
                    setBuyerSearch(e.target.value);
                    fetchBuyers(e.target.value);
                  }}
                  placeholder="Cari nama, WA, atau alamat pembeli…"
                  className="w-full pl-9 border border-border rounded-xl px-3 py-2 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              {/* List */}
              <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                {buyers.length === 0 ? (
                  <p className="text-center text-xs text-foreground/40 py-6 font-medium">
                    Belum ada user yang mengisi alamat di profil mereka.
                  </p>
                ) : (
                  buyers.map((buyer) => (
                    <button
                      key={buyer.id}
                      onClick={() => selectBuyer(buyer)}
                      className="w-full text-left p-3 rounded-2xl border border-border hover:border-primary/40 hover:bg-primary/5 transition-all space-y-0.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-foreground">
                          {buyer.full_name || buyer.username}
                        </span>
                        {buyer.phone && (
                          <span className="text-[10px] font-bold text-foreground/50 flex items-center gap-1">
                            📱 {buyer.phone}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-foreground/60 leading-relaxed line-clamp-2">
                        📍 {buyer.address}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* KHUSUS ADMIN: Panel Kontrol Mulai/Berhenti Antar */}
      {isAdmin && (
        <div className="rounded-3xl border-2 border-primary/30 bg-primary/5 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-primary font-black text-sm">
              <ShieldCheck className="h-5 w-5" />
              <span>Panel Kontrol Kurir (Admin)</span>
            </div>
            {watchActive && (
              <div className="flex flex-col items-end gap-1">
                <span className="flex items-center gap-1.5 text-xs font-bold text-green-600 bg-green-100 px-2.5 py-1 rounded-full border border-green-200">
                  <span className="h-2 w-2 rounded-full bg-green-500 animate-ping" />
                  Live GPS Menyala
                </span>
                {gpsAccuracy !== null && (
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                    gpsAccuracy <= 20
                      ? "bg-green-50 text-green-700 border-green-200"
                      : gpsAccuracy <= 100
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-red-50 text-red-600 border-red-200"
                  }`}>
                    {gpsAccuracy <= 20 ? "🎯" : gpsAccuracy <= 100 ? "📶" : "⚠️"} Akurasi: ±{Math.round(gpsAccuracy)}m
                  </span>
                )}
              </div>
            )}
          </div>

          <p className="text-xs text-foreground/70">
            Aktifkan tombol di bawah ini saat Anda mulai berangkat mengantarkan paket. Pembeli akan melihat pergerakan Anda secara live di peta.
          </p>

          {/* Alamat tujuan — diisi otomatis dari pesan WA pembeli */}
          {courierData?.destinationAddress ? (
            <div className="rounded-2xl bg-white border border-primary/20 px-4 py-3 space-y-2">
              <p className="text-[11px] font-black text-primary uppercase tracking-wider">
                📍 Detail Tujuan Pengiriman
              </p>
              {(courierData as any).buyerName && (
                <p className="text-xs font-black text-foreground">
                  👤 Pembeli: {(courierData as any).buyerName}
                  {(courierData as any).orderNumber ? ` (#${(courierData as any).orderNumber})` : ""}
                  {(courierData as any).buyerPhone ? ` • WA: ${(courierData as any).buyerPhone}` : ""}
                </p>
              )}
              {Array.isArray((courierData as any).orderItems) && (courierData as any).orderItems.length > 0 && (
                <div className="text-xs font-bold text-foreground/80 space-y-0.5">
                  <p className="text-[11px] font-black text-foreground/60">🛍️ Barang yang Dibeli:</p>
                  <ul className="list-disc list-inside pl-1 space-y-0.5">
                    {(courierData as any).orderItems.map((item: string, idx: number) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-xs font-bold text-foreground leading-relaxed">
                🏠 Alamat: {courierData.destinationAddress}
              </p>
              <p className="text-[10px] text-foreground/40 font-medium">
                Diisi otomatis dari data pesanan pembeli yang di-approve
              </p>
            </div>
          ) : (
            <div className="rounded-2xl bg-white/60 border border-dashed border-primary/20 px-4 py-3 text-xs text-foreground/50 font-medium">
              Alamat tujuan akan muncul otomatis saat pembeli mengirim pesanan.
            </div>
          )}

          {/* Hanya Catatan Pengantaran yang bisa diisi admin */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold text-foreground/70">
                Catatan Pengantaran:
              </label>
              {!notesEditing && (
                <button
                  type="button"
                  onClick={() => setNotesEditing(true)}
                  className="text-[11px] font-black text-primary hover:underline flex items-center gap-1"
                >
                  ✏️ Ubah
                </button>
              )}
            </div>

            {notesEditing ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSaveNotes()}
                  placeholder="mis. Sedang melewati lampu merah alun-alun"
                  autoFocus
                  className="w-full border-2 border-primary rounded-xl px-3 py-2 text-xs font-medium bg-white focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    onClick={handleSaveNotes}
                    className="flex-1 py-2 bg-primary text-white rounded-xl text-xs font-black hover:bg-primary/90 transition-all"
                  >
                    ✓ Simpan Catatan
                  </button>
                  <button
                    onClick={() => setNotesEditing(false)}
                    className="px-4 py-2 border border-border bg-white text-foreground/60 rounded-xl text-xs font-bold hover:bg-muted/40 transition-all"
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => setNotesEditing(true)}
                className="w-full border border-border rounded-xl px-3 py-2.5 text-xs font-medium bg-white text-foreground cursor-text hover:border-primary/50 transition-colors min-h-[36px]"
              >
                {notesInput || <span className="text-foreground/40 italic">Ketuk untuk mengisi catatan pengantaran…</span>}
              </div>
            )}

            {notesSaved && (
              <p className="text-xs font-black text-green-600 flex items-center gap-1 mt-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> Catatan berhasil disimpan!
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            {!watchActive ? (
              <button
                onClick={startLiveTracking}
                className="flex-1 cartoon-btn flex items-center justify-center gap-2 bg-[#25D366] text-white px-5 py-3 text-xs sm:text-sm font-black rounded-2xl shadow-cartoon-sm hover:scale-105 active:scale-95 transition-all"
              >
                <Bike className="h-4 w-4" />
                <span>Mulai Antar &amp; Bagikan GPS Live</span>
              </button>
            ) : (
              <button
                onClick={stopLiveTracking}
                className="flex-1 cartoon-btn flex items-center justify-center gap-2 bg-red-500 text-white px-5 py-3 text-xs sm:text-sm font-black rounded-2xl shadow-cartoon-sm hover:scale-105 active:scale-95 transition-all"
              >
                <Power className="h-4 w-4" />
                <span>Selesaikan / Hentikan Pengantaran</span>
              </button>
            )}
          </div>

          {messageNotice && (
            <p className={`text-xs font-bold flex items-start gap-1.5 pt-1 leading-relaxed ${
              messageNotice.startsWith("✅") ? "text-green-600" :
              messageNotice.startsWith("📶") ? "text-amber-600" :
              messageNotice.includes("diblokir") || messageNotice.includes("ditolak") || messageNotice.includes("Error") || messageNotice.includes("error")
                ? "text-red-600" : "text-primary"
            }`}>
              {!messageNotice.startsWith("✅") && !messageNotice.startsWith("📶") && (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              {messageNotice}
            </p>
          )}

          {/* Reset posisi kurir — hapus koordinat lama dari DB */}
          {!watchActive && courierData?.lat && (
            <button
              type="button"
              onClick={() => {
                pushLocationToApi({ lat: null, lng: null, accuracy: null, speed: null, isDelivering: false });
                setMessageNotice("Posisi kurir direset. Marker kurir dihapus dari peta.");
                setCourierAddressLabel("");
                setGpsAccuracy(null);
              }}
              className="text-[11px] font-bold text-red-500 hover:underline flex items-center gap-1 pt-1"
            >
              🗑️ Reset posisi kurir di peta
            </button>
          )}
        </div>
      )}

      {/* PETA LOKASI KURIR */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-foreground font-black text-sm">
            <MapPin className="h-4 w-4 text-primary" />
            <span>Peta Lokasi Kurir Nayla Hijab</span>
          </div>
          {courierData?.lastUpdated && (
            <span className="text-[11px] font-bold text-foreground/50 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Diperbarui: {new Date(courierData.lastUpdated).toLocaleTimeString("id-ID")}
            </span>
          )}
        </div>

        {hasLocation ? (
          <>
            <LeafletMap
              lat={courierData!.lat!}
              lng={courierData!.lng!}
              destLat={destCoords?.lat}
              destLng={destCoords?.lng}
              courierName={courierData?.courierName}
              destAddress={isAdmin ? courierData?.destinationAddress : userAddress}
            />

            {/* Info posisi kurir */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-white/90 text-xs gap-3">
              <div className="text-foreground/70 min-w-0">
                <span className="text-foreground/50">📍 Posisi kurir: </span>
                <strong className="text-foreground break-words">
                  {courierAddressLabel ||
                    `${Number(courierData!.lat).toFixed(5)}, ${Number(courierData!.lng).toFixed(5)}`}
                </strong>
              </div>
              <a
                href={`https://www.openstreetmap.org/?mlat=${courierData!.lat}&mlon=${courierData!.lng}&zoom=16`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary font-black hover:underline flex items-center gap-1 shrink-0"
              >
                <Share2 className="h-3.5 w-3.5" /> Buka OpenStreetMap
              </a>
            </div>
          </>
        ) : (
          <div className="rounded-3xl border border-dashed border-border bg-white/70 p-10 text-center space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-secondary mx-auto flex items-center justify-center text-foreground/40">
              <Bike className="h-6 w-6" />
            </div>
            <p className="text-xs font-bold text-foreground/60">
              Kurir belum memulai pengantaran atau koordinat GPS belum aktif.
            </p>
          </div>
        )}
      </div>

      {/* Modal Pop-up Izin GPS sebelum Mulai Antar */}
      {gpsPermissionModal && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-5"
          style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)" }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setGpsPermissionModal(false);
              document.body.style.overflow = "";
            }
          }}
        >
          <div
            className="relative w-full max-w-[340px] rounded-[2rem] bg-white border-2 border-border shadow-[0_24px_64px_rgba(0,0,0,0.25)] animate-in zoom-in-95 fade-in duration-200 overflow-hidden"
            role="dialog"
            aria-modal="true"
          >
            {/* Gradient header strip */}
            <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-primary to-amber-300" />

            <div className="p-6 space-y-5 text-center">
              {/* Icon */}
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-amber-200 bg-amber-50 shadow-sm">
                <MapPin className="h-8 w-8 text-amber-500" />
              </div>

              {/* Text */}
              <div className="space-y-2">
                <h3 className="text-lg font-black font-nunito tracking-tight text-foreground">
                  Izinkan Akses Lokasi?
                </h3>
                <p className="text-xs font-semibold text-foreground/60 leading-relaxed">
                  Nayla Hijab membutuhkan akses GPS Anda untuk membagikan posisi kurir secara live kepada pembeli selama pengantaran berlangsung.
                </p>
              </div>

              {/* Info pills */}
              <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-left space-y-1.5">
                {[
                  "📍 Lokasi hanya aktif saat pengantaran berlangsung",
                  "🔒 Data tidak disimpan setelah pengantaran selesai",
                  "👁️ Hanya posisi pada peta yang ditampilkan ke pembeli",
                ].map((line) => (
                  <p key={line} className="text-[11px] font-bold text-amber-800">{line}</p>
                ))}
              </div>

              {/* Buttons */}
              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={confirmStartTracking}
                  className="w-full py-3.5 rounded-2xl text-sm font-black bg-[#25D366] text-white hover:bg-[#1db954] active:scale-95 transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  <Bike className="h-4 w-4" />
                  Izinkan &amp; Mulai Antar
                </button>
                <button
                  type="button"
                  onClick={() => { setGpsPermissionModal(false); document.body.style.overflow = ""; }}
                  className="w-full py-3 rounded-2xl text-xs font-black text-foreground/60 border border-border hover:bg-muted/40 active:scale-95 transition-all"
                >
                  Batalkan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pop-up Kurir Sudah Sampai Tujuan */}
      {arrivedPopupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="w-full max-w-sm rounded-[2rem] border-2 border-border bg-white p-6 shadow-cartoon-lg text-center space-y-4 animate-in zoom-in-95 duration-200"
            role="dialog"
            aria-modal="true"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-border bg-emerald-50 text-emerald-600 shadow-cartoon-sm">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xl font-black font-nunito tracking-tight text-foreground">
                Kurir Sudah Sampai Tujuan!
              </h3>
              <p className="text-xs sm:text-sm font-bold text-foreground/75 leading-relaxed">
                {courierData?.destinationAddress
                  ? `Pengantaran ke ${courierData.destinationAddress} telah tiba.`
                  : "Kurir Nayla Hijab telah tiba di lokasi tujuan pengantaran."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setArrivedPopupOpen(false)}
              className="cartoon-btn w-full py-2.5 text-xs sm:text-sm font-black bg-primary text-white hover:bg-primary/90"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
