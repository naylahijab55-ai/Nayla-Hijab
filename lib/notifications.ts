/**
 * lib/notifications.ts
 * Utility untuk membuat notifikasi in-app + trigger push.
 */

import { createClient as createAdminClient } from "@supabase/supabase-js";
import { sendPushNotification, PushPayload } from "./pushSender";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

function getAdmin() {
  return createAdminClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export type NotifRole = "user" | "admin";
export type NotifType =
  | "new_order"
  | "order_confirmed"
  | "order_status"
  | "order_rejected"
  | "order_completed"
  | "courier_rated"
  | "courier_location"
  | "info";

interface CreateNotifOptions {
  userId?: string | null; // null = notif admin
  role: NotifRole;
  type: NotifType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  url?: string;
  orderId?: string | null;
}

/** Buat notifikasi in-app + kirim push ke semua device subscriber */
export async function createNotification(opts: CreateNotifOptions) {
  const admin = getAdmin();

  // 1. Simpan notifikasi ke DB
  const { data: notif, error } = await admin
    .from("notifications")
    .insert({
      user_id: opts.userId ?? null,
      role: opts.role,
      type: opts.type,
      title: opts.title,
      body: opts.body,
      data: opts.data ?? {},
      order_id: opts.orderId ?? null,
    })
    .select()
    .single();

  if (error) {
    console.error("createNotification insert error:", error.message);
    return null;
  }

  // 2. Ambil push subscriptions untuk target
  let query = admin.from("push_subscriptions").select("*");
  if (opts.role === "admin") {
    query = query.eq("role", "admin");
  } else if (opts.userId) {
    query = query.eq("user_id", opts.userId).eq("role", "user");
  }

  const { data: subs } = await query;

  if (subs && subs.length > 0) {
    const pushPayload: PushPayload = {
      title: opts.title,
      body: opts.body,
      url: opts.url ?? (opts.role === "admin" ? "/admin" : "/"),
      tag: opts.type,
      notificationId: notif?.id,
    };

    // Kirim push ke semua device (paralel)
    await Promise.allSettled(
      subs.map(async (sub) => {
        const result = await sendPushNotification(
          { endpoint: sub.endpoint, p256dh: sub.p256dh, auth_key: sub.auth_key },
          pushPayload
        );
        // Hapus subscription yang sudah expired
        if (result.error === "subscription_expired") {
          await admin.from("push_subscriptions").delete().eq("id", sub.id);
        }
      })
    );
  }

  return notif;
}

/** Notifikasi ke admin bahwa ada pesanan baru */
export async function notifyAdminNewOrder(orderInfo: {
  buyerName?: string;
  items?: string;
  total?: string;
  orderId?: string;
  orderNumber?: string;
}) {
  return createNotification({
    role: "admin",
    type: "new_order",
    title: "🛍️ Pesanan Baru Masuk!",
    body: `Ada pesanan baru dari ${orderInfo.buyerName ?? "Pembeli"}! ${orderInfo.orderNumber ? `(#${orderInfo.orderNumber}) ` : ""}${orderInfo.items ? `– ${orderInfo.items}` : ""} ${orderInfo.total ? `– Total: ${orderInfo.total}` : ""}`.trim(),
    url: "/admin/orders",
    data: orderInfo,
    orderId: orderInfo.orderId ?? null,
  });
}

/** Notifikasi ke user bahwa pesanan dikonfirmasi/diterima */
export async function notifyUserOrderConfirmed(
  userId: string | null,
  orderInfo: { items?: string; message?: string; orderId?: string; orderNumber?: string }
) {
  if (!userId) return null; // Skip untuk guest orders
  return createNotification({
    userId,
    role: "user",
    type: "order_confirmed",
    title: "✅ Pesanan Dikonfirmasi!",
    body:
      orderInfo.message ??
      `Pesanan kamu${orderInfo.orderNumber ? ` #${orderInfo.orderNumber}` : ""} telah dikonfirmasi oleh Admin Nayla Hijab.`,
    url: "/account/orders",
    data: orderInfo,
    orderId: orderInfo.orderId ?? null,
  });
}

/** Notifikasi ke user saat status pesanan berubah */
export async function notifyUserOrderStatus(
  userId: string | null,
  orderInfo: {
    orderNumber: string;
    status: string;
    message: string;
    orderId?: string;
    manualNote?: string;
  }
) {
  if (!userId) return null;
  return createNotification({
    userId,
    role: "user",
    type: "order_status",
    title: `📦 Update Pesanan #${orderInfo.orderNumber}`,
    body: orderInfo.manualNote
      ? `${orderInfo.message} "${orderInfo.manualNote}"`
      : orderInfo.message,
    url: "/account/orders",
    data: orderInfo,
    orderId: orderInfo.orderId ?? null,
  });
}

/** Notifikasi ke user saat pesanan ditolak */
export async function notifyUserOrderRejected(
  userId: string | null,
  orderInfo: { orderNumber: string; reason: string; orderId?: string }
) {
  if (!userId) return null;
  return createNotification({
    userId,
    role: "user",
    type: "order_rejected",
    title: "❌ Pesanan Ditolak",
    body: `Mohon maaf, pesanan #${orderInfo.orderNumber} ditolak. Alasan: ${orderInfo.reason}`,
    url: "/account/orders",
    data: orderInfo,
    orderId: orderInfo.orderId ?? null,
  });
}
