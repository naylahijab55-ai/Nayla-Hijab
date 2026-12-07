/**
 * app/api/admin/orders/[id]/route.ts
 * GET  – Detail pesanan
 * PATCH – Update status pesanan (admin only)
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminContext, getServiceClient } from "@/lib/adminServer";
import {
  notifyUserOrderStatus,
  notifyUserOrderRejected,
  notifyUserOrderConfirmed,
} from "@/lib/notifications";
import { STATUS_MESSAGES } from "@/lib/orders";
import type { OrderStatus } from "@/lib/orders";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { isAdmin } = await getAdminContext();
    if (!isAdmin) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    const { id } = await params;
    const db = getServiceClient();
    if (!db) {
      return NextResponse.json({ success: false, message: "DB unavailable" }, { status: 503 });
    }

    // Query order dengan explicitly menggunakan service role untuk bypass RLS
    const { data: order, error } = await db
      .from("orders")
      .select(`
        *,
        order_items(*),
        order_status_histories(*),
        courier_locations(*),
        courier_ratings(*)
      `)
      .eq("id", id)
      .maybeSingle(); // Gunakan maybeSingle untuk handle NULL user_id

    if (error) {
      console.error("❌ Order fetch error:", { id, error });
      return NextResponse.json({ 
        success: false, 
        message: `Gagal mengambil pesanan: ${error.message}` 
      }, { status: 500 });
    }

    if (!order) {
      console.error("❌ Order not found:", { id });
      return NextResponse.json({ 
        success: false, 
        message: "Pesanan tidak ditemukan." 
      }, { status: 404 });
    }

    if (order.order_status_histories) {
      order.order_status_histories.sort(
        (a: any, b: any) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    }

    return NextResponse.json({ success: true, order });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || "Server error" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { isAdmin, label } = await getAdminContext();
    if (!isAdmin) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    const { id } = await params;
    const db = getServiceClient();
    if (!db) {
      return NextResponse.json({ success: false, message: "DB unavailable" }, { status: 503 });
    }

    const body = await req.json();
    const { status, cancel_reason, note, courier_name, tracking_active } = body;

    const validStatuses: OrderStatus[] = [
      "pending", "confirmed", "packing", "shipping",
      "delivered", "completed", "cancelled",
    ];

    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, message: "Status tidak valid." },
        { status: 400 }
      );
    }

    // Ambil order untuk validasi dan notifikasi
    const { data: order, error: fetchError } = await db
      .from("orders")
      .select("id, order_number, user_id, status, courier_name, buyer_name, buyer_phone, address")
      .eq("id", id)
      .maybeSingle(); // Gunakan maybeSingle untuk handle NULL user_id

    if (fetchError) {
      console.error("❌ Order fetch error:", { id, fetchError });
      return NextResponse.json({ 
        success: false, 
        message: `Gagal mengambil pesanan: ${fetchError.message}` 
      }, { status: 500 });
    }

    if (!order) {
      console.error("❌ Order not found:", { id });
      return NextResponse.json({ 
        success: false, 
        message: "Pesanan tidak ditemukan." 
      }, { status: 404 });
    }

    // Siapkan payload update
    const updatePayload: Record<string, any> = { status };
    if (cancel_reason !== undefined) updatePayload.cancel_reason = String(cancel_reason).slice(0, 500);
    if (courier_name !== undefined) updatePayload.courier_name = String(courier_name).slice(0, 100);
    if (tracking_active !== undefined) updatePayload.tracking_active = Boolean(tracking_active);

    // Ketika mulai pengiriman, aktifkan tracking
    if (status === "shipping") {
      updatePayload.tracking_active = true;
    }
    // Ketika sampai atau selesai, matikan tracking
    if (status === "delivered" || status === "completed" || status === "cancelled") {
      updatePayload.tracking_active = false;
    }

    // Update order
    const { error: updateError } = await db
      .from("orders")
      .update(updatePayload)
      .eq("id", id);

    if (updateError) {
      return NextResponse.json(
        { success: false, message: "Gagal memperbarui status pesanan." },
        { status: 500 }
      );
    }

    // Kurangi stok barang di outfit_items saat pesanan pertama kali di-approve (confirmed)
    if (status === "confirmed" && order.status === "pending") {
      try {
        const { data: orderItems } = await db
          .from("order_items")
          .select("item_id, quantity")
          .eq("order_id", id);

        if (Array.isArray(orderItems)) {
          for (const oi of orderItems) {
            if (!oi.item_id || !oi.quantity) continue;
            const { data: itemRow } = await db
              .from("outfit_items")
              .select("stock")
              .eq("id", oi.item_id)
              .maybeSingle();

            if (itemRow && typeof itemRow.stock === "number") {
              const newStock = Math.max(0, itemRow.stock - Number(oi.quantity));
              await db
                .from("outfit_items")
                .update({ stock: newStock })
                .eq("id", oi.item_id);
            }
          }
        }
      } catch (stockErr) {
        console.error("Gagal mengurangi stok outfit_items:", stockErr);
      }
    }

    // Jika pesanan di-approve (confirmed) atau dikirim (shipping), otomatis set tujuan pengantaran kurir ke alamat pembeli
    if ((status === "confirmed" || status === "shipping") && order.buyer_address) {
      try {
        const dest = [
          order.buyer_name || "",
          order.buyer_phone ? `(WA: ${order.buyer_phone})` : "",
          order.buyer_address,
        ]
          .filter(Boolean)
          .join(" — ");

        const { data: existingLoc } = await db
          .from("site_settings")
          .select("value")
          .eq("key", "courier_location")
          .maybeSingle();

        let currentLoc: Record<string, any> = {};
        if (existingLoc?.value) {
          try {
            currentLoc = JSON.parse(existingLoc.value);
          } catch {}
        }

        // Ambil daftar barang yang dibeli
        const { data: itemsData } = await db
          .from("order_items")
          .select("item_name, variant_name, quantity")
          .eq("order_id", id);

        const orderItemsList = Array.isArray(itemsData)
          ? itemsData.map(
              (it: any) =>
                `${it.item_name}${it.variant_name ? ` (${it.variant_name})` : ""} × ${it.quantity}`
            )
          : [];

        await db.from("site_settings").upsert(
          {
            key: "courier_location",
            value: JSON.stringify({
              ...currentLoc,
              destinationAddress: dest,
              buyerName: order.buyer_name || "",
              buyerPhone: order.buyer_phone || "",
              orderNumber: order.order_number || "",
              orderItems: orderItemsList,
              lastUpdated: new Date().toISOString(),
            }),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        );
      } catch {
        // non-fatal
      }
    }

    // Catat riwayat
    const historyNote = order.user_id 
      ? (note || STATUS_MESSAGES[status as OrderStatus] || "")
      : `${note || STATUS_MESSAGES[status as OrderStatus] || ""} ${order.buyer_phone && order.buyer_phone !== "-" ? "(Guest - Notifikasi via WhatsApp)" : "(Guest)"}`;

    await db.from("order_status_histories").insert({
      order_id: id,
      status,
      note: historyNote,
      changed_by: label,
    });

    // Kirim notifikasi ke user
    if (order.user_id) {
      // User yang login - kirim notifikasi push/bell
      console.log(`✅ Sending notification to user_id: ${order.user_id}`);
      const statusMsg = STATUS_MESSAGES[status as OrderStatus] ?? "";
      
      try {
        if (status === "confirmed") {
          await notifyUserOrderConfirmed(order.user_id, {
            orderNumber: order.order_number,
            message: statusMsg,
            orderId: id,
          });
          console.log(`✅ Confirmed notification sent for order ${order.order_number}`);
        } else if (status === "cancelled") {
          await notifyUserOrderRejected(order.user_id, {
            orderNumber: order.order_number,
            reason: cancel_reason || "Tidak ada alasan yang diberikan.",
            orderId: id,
          });
          console.log(`✅ Rejected notification sent for order ${order.order_number}`);
        } else {
          await notifyUserOrderStatus(order.user_id, {
            orderNumber: order.order_number,
            status,
            message: statusMsg,
            orderId: id,
            manualNote: note || undefined,
          });
          console.log(`✅ Status notification sent for order ${order.order_number}`);
        }
      } catch (notifError) {
        console.error(`❌ Failed to send notification:`, notifError);
      }
    } else if (order.buyer_phone && order.buyer_phone !== "-") {
      // Guest user - siapkan info untuk notifikasi WhatsApp
      console.log(`📱 Guest order status update: ${order.order_number} -> ${status}`);
      console.log(`   Buyer: ${order.buyer_name} (${order.buyer_phone})`);
      console.log(`   Admin should send WhatsApp notification manually`);
    }

    // Jika mulai shipping, buat/update courier_location untuk order ini
    if (status === "shipping") {
      const courierNameFinal =
        courier_name || order.courier_name || "Kurir Nayla Hijab";
      // Cek apakah sudah ada
      const { data: existing } = await db
        .from("courier_locations")
        .select("id")
        .eq("order_id", id)
        .maybeSingle();

      if (existing) {
        await db
          .from("courier_locations")
          .update({ is_active: true, courier_name: courierNameFinal })
          .eq("order_id", id);
      } else {
        await db.from("courier_locations").insert({
          order_id: id,
          courier_name: courierNameFinal,
          notes: "Kurir sedang menuju alamat tujuan",
          is_active: true,
        });
      }
    }

    // Nonaktifkan tracking saat delivered/completed/cancelled
    if (["delivered", "completed", "cancelled"].includes(status)) {
      await db
        .from("courier_locations")
        .update({ is_active: false })
        .eq("order_id", id);
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("PATCH /api/admin/orders/[id] error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
