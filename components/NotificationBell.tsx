"use client";

/**
 * components/NotificationBell.tsx
 * Lonceng notifikasi – menampilkan badge unread + dropdown daftar notif.
 * Support: in-app realtime (Supabase) + Web Push subscription.
 */

import { useEffect, useState, useCallback, useRef } from "react";
import { Bell, BellRing, Check, CheckCheck, X, ShoppingBag, Info, Package } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export interface Notification {
  id: string;
  role: "user" | "admin";
  type:
    | "new_order"
    | "order_confirmed"
    | "order_status"
    | "order_rejected"
    | "order_completed"
    | "courier_rated"
    | "courier_location"
    | "info";
  title: string;
  body: string;
  data: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
  order_id?: string | null;
}

interface Props {
  role?: "user" | "admin";
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Baru saja";
  if (mins < 60) return `${mins} mnt lalu`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} jam lalu`;
  return `${Math.floor(hrs / 24)} hari lalu`;
}

function NotifIcon({ type }: { type: Notification["type"] }) {
  if (type === "new_order")        return <ShoppingBag className="h-4 w-4 text-amber-500" />;
  if (type === "order_confirmed")  return <Package className="h-4 w-4 text-green-500" />;
  if (type === "order_status")     return <Package className="h-4 w-4 text-blue-500" />;
  if (type === "order_rejected")   return <Package className="h-4 w-4 text-red-500" />;
  if (type === "order_completed")  return <Package className="h-4 w-4 text-emerald-500" />;
  if (type === "courier_location") return <Package className="h-4 w-4 text-cyan-500" />;
  if (type === "courier_rated")    return <Package className="h-4 w-4 text-amber-400" />;
  return <Info className="h-4 w-4 text-blue-500" />;
}

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!;

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const array = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) array[i] = rawData.charCodeAt(i);
  return array.buffer as ArrayBuffer;
}

export default function NotificationBell({ role = "user" }: Props) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const [pushStatus, setPushStatus] = useState<"idle" | "granted" | "denied" | "unsupported">("idle");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  // ── Fetch notifikasi dari API ────────────────────────────
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch(`/api/notifications?role=${role}`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setNotifications(json.notifications ?? []);
      }
    } catch {}
  }, [role]);

  // ── Realtime via Supabase ────────────────────────────────
  useEffect(() => {
    fetchNotifications();

    const supabase = createClient();
    const channel = supabase
      .channel(`notif-${role}-realtime`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `role=eq.${role}`,
        },
        () => {
          fetchNotifications();
          // Tambahkan efek suara / visual
          if (typeof window !== "undefined" && "vibrate" in navigator) {
            navigator.vibrate([100, 50, 100]);
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchNotifications, role]);

  // ── Tutup dropdown saat klik luar ───────────────────────
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ── Register Service Worker & Push ─────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setPushStatus("unsupported");
      return;
    }

    // Register SW
    navigator.serviceWorker.register("/sw.js").then((reg) => {
      if (Notification.permission === "granted") {
        setPushStatus("granted");
        subscribePush(reg);
      } else if (Notification.permission === "denied") {
        setPushStatus("denied");
      }
    }).catch(() => setPushStatus("unsupported"));
  }, []);

  async function subscribePush(reg?: ServiceWorkerRegistration) {
    try {
      const registration = reg ?? await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const appServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
      const sub = existing ?? await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey as BufferSource,
      });

      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub }),
      });
      setPushStatus("granted");
    } catch (err: any) {
      if (err?.name === "AbortError" || err?.name === "NotAllowedError") {
        console.warn("Push subscription tidak tersedia di browser ini:", err?.message);
      } else {
        console.warn("subscribePush warning:", err);
      }
    }
  }

  async function requestPushPermission() {
    if (!("Notification" in window)) return;
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      await subscribePush();
    } else {
      setPushStatus("denied");
    }
  }

  const pushStatusControl =
    pushStatus === "idle" ? (
      <button
        type="button"
        onClick={requestPushPermission}
        className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 text-[11px] font-black text-primary transition-colors hover:bg-primary/15 active:scale-95"
        title="Aktifkan notifikasi push"
      >
        <BellRing className="h-3.5 w-3.5" />
        Aktifkan Push
      </button>
    ) : pushStatus === "denied" ? (
      <span
        className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 text-[11px] font-bold text-red-500"
        title="Push diblokir browser"
      >
        Push diblokir
      </span>
    ) : pushStatus === "granted" ? (
      <span className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-green-200 bg-green-50 px-3 text-[11px] font-bold text-green-600">
        <Check className="h-3.5 w-3.5" /> Push aktif
      </span>
    ) : null;

  // ── Mark all read ────────────────────────────────────────
  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }

  // ── Mark satu notif as read ──────────────────────────────
  async function markRead(notif: Notification) {
    await fetch(`/api/notifications/${notif.id}/read`, { method: "PATCH" });
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
    );
    // Navigasi ke halaman pesanan jika notif terkait order
    const orderTypes = ["new_order","order_confirmed","order_status","order_rejected","order_completed","courier_location","courier_rated"];
    if (orderTypes.includes(notif.type)) {
      if (notif.order_id) {
        window.location.href = `/account/orders/${notif.order_id}`;
      } else {
        window.location.href = "/account/orders";
      }
    }
  }

  return (
    <div ref={dropdownRef} className="static sm:relative">
      {/* Bell Button */}
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open && unreadCount > 0) markAllRead();
        }}
        className="relative touch-target flex items-center justify-center h-9 w-9 rounded-full border border-border bg-white shadow-cartoon-sm hover:scale-105 hover:shadow-cartoon transition-all"
        aria-label={`Notifikasi${unreadCount > 0 ? ` (${unreadCount} belum dibaca)` : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={`notification-panel-${role}`}
      >
        {unreadCount > 0 ? (
          <BellRing className="h-4 w-4 text-primary animate-[wiggle_0.5s_ease-in-out_infinite]" />
        ) : (
          <Bell className="h-4 w-4 text-foreground/70" />
        )}

        {/* Badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-black text-white shadow-sm">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div
          id={`notification-panel-${role}`}
          role="dialog"
          aria-label="Daftar notifikasi"
          className="absolute inset-x-3 top-[calc(100%+0.5rem)] z-[60] flex max-h-[calc(100dvh-9rem)] flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-cartoon-lg animate-in fade-in slide-in-from-top-2 duration-200 sm:right-0 sm:left-auto sm:top-[calc(100%+0.75rem)] sm:w-96 sm:max-h-[28rem]"
        >
          {/* Header */}
          <div className="shrink-0 border-b border-border/60 bg-secondary/40 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10">
                  <Bell className="h-4 w-4 text-primary" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-black text-foreground">Notifikasi</span>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-black text-white">
                        {unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[10px] font-bold text-foreground/50">
                    {unreadCount > 0 ? `${unreadCount} belum dibaca` : "Semua sudah dibaca"}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-foreground/50 transition-colors hover:bg-white hover:text-primary active:scale-95 sm:h-8 sm:w-8"
                    title="Tandai semua dibaca"
                    aria-label="Tandai semua notifikasi sudah dibaca"
                  >
                    <CheckCheck className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-foreground/50 transition-colors hover:bg-white hover:text-foreground active:scale-95 sm:h-8 sm:w-8"
                  aria-label="Tutup notifikasi"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {pushStatusControl && (
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/40 pt-2 sm:hidden">
                <span className="truncate text-[10px] font-bold text-foreground/45">Pembaruan pesanan & toko</span>
                {pushStatusControl}
              </div>
            )}

            {pushStatusControl && (
              <div className="mt-2 hidden justify-end border-t border-border/40 pt-2 sm:flex">
                {pushStatusControl}
              </div>
            )}
          </div>

          {/* List */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain divide-y divide-border/40">
            {notifications.length === 0 ? (
              <div className="px-6 py-10 text-center sm:py-12">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/15 bg-primary/5">
                  <Bell className="h-5 w-5 text-primary/50" />
                </div>
                <p className="mt-3 text-sm font-black text-foreground/70">Belum ada notifikasi</p>
                <p className="mx-auto mt-1 max-w-56 text-[11px] font-medium leading-relaxed text-foreground/45">
                  Notifikasi pesanan dan pembaruan toko akan muncul di sini.
                </p>
              </div>
            ) : (
              notifications.map((notif) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => markRead(notif)}
                  className={`w-full text-left flex items-start gap-3 p-3.5 hover:bg-secondary/60 transition-colors ${
                    !notif.is_read ? "bg-primary/5" : ""
                  }`}
                >
                  {/* Icon */}
                  <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                    !notif.is_read ? "border-primary/30 bg-primary/10" : "border-border bg-secondary"
                  }`}>
                    <NotifIcon type={notif.type} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-black line-clamp-1 ${!notif.is_read ? "text-foreground" : "text-foreground/70"}`}>
                        {notif.title}
                      </span>
                      {!notif.is_read && (
                        <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-foreground/60 font-medium mt-0.5 line-clamp-2 leading-relaxed">
                      {notif.body}
                    </p>
                    <span className="text-[10px] text-foreground/40 font-bold mt-1 block">
                      {timeAgo(notif.created_at)}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="shrink-0 px-4 py-2.5 border-t border-border/40 bg-secondary/20 text-center">
              <span className="text-[10px] font-bold text-foreground/40">
                {notifications.length} notifikasi tersimpan
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
