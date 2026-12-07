/**
 * app/api/admin/notify-order/route.ts
 * POST – Dipanggil client saat user menekan tombol "Pesan via WA".
 * - Membuat notifikasi admin ke KEDUA tabel:
 *   1. admin_notifications → muncul di bell AdminNotificationBell
 *   2. notifications → push notification
 * - Menyimpan alamat pembeli ke courier_location
 */

import { NextRequest, NextResponse } from "next/server";
import { notifyAdminNewOrder } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";
import { getServiceClient } from "@/lib/adminServer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { items, total, buyerName, address } = body;

    // Ambil nama user jika login
    let resolvedName = buyerName;
    if (!resolvedName) {
      const supabase = await createClient();
      const { data: userData } = await supabase.auth.getUser();
      const user = userData?.user;
      resolvedName =
        user?.user_metadata?.username ||
        user?.email?.split("@")[0] ||
        "Pembeli";
    }

    const db = getServiceClient();

    // 1. Insert ke admin_notifications (muncul di bell header admin)
    if (db) {
      const title = `🛍️ Pesanan Baru dari ${resolvedName}!`;
      const message = [
        items ? `Produk: ${items}` : null,
        total ? `Total: ${total}` : null,
        address ? `Alamat: ${address}` : null,
      ]
        .filter(Boolean)
        .join(" · ");

      const { error: notifError } = await db.from("admin_notifications").insert({
        type: "new_order",
        title,
        message: message || `${resolvedName} melakukan pemesanan baru.`,
        is_read: false,
      });
      
      if (notifError) {
        console.warn("admin_notifications insert:", notifError?.message);
      }
    }

    // 2. Simpan alamat pembeli ke courier_location agar admin langsung tahu tujuan
    if (address && db) {
      try {
        const { data: current } = await db
          .from("admin_settings")
          .select("courier_location")
          .eq("id", 1)
          .single();

        const existing =
          typeof current?.courier_location === "object"
            ? current.courier_location
            : {};

        await db
          .from("admin_settings")
          .update({
            courier_location: {
              ...existing,
              destinationAddress: address,
              lastUpdated: new Date().toISOString(),
            },
          })
          .eq("id", 1);
      } catch (e) {
        console.warn("notify-order: gagal simpan alamat ke courier_location", e);
      }
    }

    // 3. Push notification via tabel notifications
    await notifyAdminNewOrder({
      buyerName: resolvedName,
      items: items ?? "produk",
      total: total ?? "",
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("notify-order error:", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
