/**
 * app/api/orders/route.ts
 * POST – Buat pesanan baru dari checkout user
 * GET  – Ambil daftar pesanan milik user (riwayat pesanan)
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getServiceClient } from "@/lib/adminServer";
import { notifyAdminNewOrder } from "@/lib/notifications";
import type { PaymentMethod } from "@/lib/orders";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Silakan login terlebih dahulu untuk memesan." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      buyer_name,
      buyer_phone,
      buyer_email,
      address,
      payment_method,
      notes,
      items,
      subtotal,
      shipping_fee,
    } = body;

    // Validasi input wajib
    if (!buyer_name || !buyer_phone || !address || !items?.length) {
      return NextResponse.json(
        { success: false, message: "Data pesanan tidak lengkap." },
        { status: 400 }
      );
    }

    const db = getServiceClient();
    if (!db) {
      return NextResponse.json(
        { success: false, message: "Layanan database tidak tersedia." },
        { status: 503 }
      );
    }

    // Generate nomor pesanan unik
    const { data: orderNumData } = await db.rpc("generate_order_number");
    const orderNumber = orderNumData || `NH-${Date.now()}`;

    const total = Number(subtotal) + Number(shipping_fee);

    // Buat order
    const { data: order, error: orderError } = await db
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: user.id,
        buyer_name: String(buyer_name).slice(0, 150),
        buyer_phone: String(buyer_phone).slice(0, 20),
        buyer_email: String(buyer_email || user.email || "").slice(0, 150),
        address: String(address).slice(0, 500),
        payment_method: (["cod", "transfer", "qris"].includes(payment_method)
          ? payment_method
          : "cod") as PaymentMethod,
        subtotal: Number(subtotal),
        shipping_fee: Number(shipping_fee),
        total,
        notes: String(notes || "").slice(0, 500),
        status: "pending",
      })
      .select()
      .single();

    if (orderError || !order) {
      console.error("Order insert error:", orderError);
      return NextResponse.json(
        { success: false, message: "Gagal menyimpan pesanan." },
        { status: 500 }
      );
    }

    // Insert order items
    const orderItems = (items as any[]).map((it) => ({
      order_id: order.id,
      item_id: it.item_id || null,
      outfit_id: it.outfit_id || null,
      item_name: String(it.name || it.item_name || "").slice(0, 200),
      item_brand: String(it.brand || it.item_brand || "").slice(0, 100),
      variant_name: String(it.variant_name || it.color || "").slice(0, 100),
      image_url: String(it.image_url || it.outfitImage || "").slice(0, 500),
      price: Number(it.price || 0),
      quantity: Number(it.quantity || 1),
      subtotal: Number(it.price || 0) * Number(it.quantity || 1),
    }));

    await db.from("order_items").insert(orderItems);

    // Langsung kurangi stok barang di outfit_items saat pesanan dibuat / struk diunduh
    for (const oi of orderItems) {
      if (!oi.item_id || !oi.quantity) continue;
      try {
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
      } catch {
        // non-fatal
      }
    }

    // Catat riwayat status awal
    await db.from("order_status_histories").insert({
      order_id: order.id,
      status: "pending",
      note: "Pesanan baru masuk",
      changed_by: "system",
    });

    // Notifikasi ke admin — masuk ke bell (admin_notifications) + push
    const itemNames = (items as any[])
      .slice(0, 2)
      .map((it: any) => it.name || it.item_name)
      .join(", ");
    const extra = items.length > 2 ? ` +${items.length - 2} lagi` : "";
    const totalStr = `Rp ${total.toLocaleString("id-ID")}`;

    // Insert langsung ke admin_notifications agar bell berdering
    const db2 = getServiceClient();
    if (db2) {
      const { error: notifError } = await db2.from("admin_notifications").insert({
        type: "new_order",
        title: `🛍️ Pesanan Baru dari ${buyer_name}!`,
        message: `${itemNames}${extra} · Total: ${totalStr} · ${order.order_number}`,
        is_read: false,
      });
      
      if (notifError) {
        console.warn("admin_notifications insert error:", notifError.message);
      }
    }

    await notifyAdminNewOrder({
      buyerName: buyer_name,
      items: itemNames + extra,
      total: totalStr,
      orderId: order.id,
      orderNumber,
    } as any);

    return NextResponse.json({ success: true, order });
  } catch (err: any) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;

    if (!user) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const db = getServiceClient();
    if (!db) {
      return NextResponse.json({ success: false, message: "DB unavailable" }, { status: 503 });
    }

    const { data: orders, error } = await db
      .from("orders")
      .select(`
        *,
        order_items(*),
        courier_ratings(id, rating)
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, orders: orders ?? [] });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
