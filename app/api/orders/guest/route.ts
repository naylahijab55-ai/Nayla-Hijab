/**
 * app/api/orders/guest/route.ts
 * POST – Buat pesanan baru dari guest user (WhatsApp order tanpa login)
 */

import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/adminServer";
import { notifyAdminNewOrder } from "@/lib/notifications";
import {
  sanitizeText,
  isValidEmail,
  isValidPhone,
  containsSqlInjection,
  containsXss,
} from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      buyer_name,
      buyer_phone,
      buyer_email,
      buyer_address,
      shipping_fee,
      payment_method = "whatsapp",
      items,
    } = body;

    // 🔒 Sanitize inputs
    const cleanBuyerName = sanitizeText(buyer_name || "");
    const cleanBuyerPhone = sanitizeText(buyer_phone || "");
    const cleanBuyerEmail = sanitizeText(buyer_email || "");
    const cleanBuyerAddress = sanitizeText(buyer_address || "");

    // 🔒 Security checks
    if (containsSqlInjection(cleanBuyerName) || containsXss(cleanBuyerName) ||
        containsSqlInjection(cleanBuyerAddress) || containsXss(cleanBuyerAddress)) {
      console.warn("⚠️ Security: Potential attack in guest order", { 
        buyer_name: cleanBuyerName,
        buyer_address: cleanBuyerAddress.slice(0, 50)
      });
      return NextResponse.json(
        { success: false, message: "Input mengandung karakter yang tidak diizinkan." },
        { status: 400 }
      );
    }

    // 🔒 Validate email and phone if provided
    if (cleanBuyerEmail && !isValidEmail(cleanBuyerEmail)) {
      return NextResponse.json(
        { success: false, message: "Format email tidak valid." },
        { status: 400 }
      );
    }

    if (cleanBuyerPhone && !isValidPhone(cleanBuyerPhone)) {
      return NextResponse.json(
        { success: false, message: "Format nomor telepon tidak valid. Gunakan format Indonesia (08xx atau +62xx)." },
        { status: 400 }
      );
    }

    // Validasi input wajib
    if (!cleanBuyerName || !items?.length) {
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

    // Hitung subtotal dari items
    const subtotal = items.reduce(
      (sum: number, it: any) => sum + (Number(it.price || 0) * Number(it.quantity || 1)),
      0
    );
    const total = subtotal + Number(shipping_fee || 0);

    // Buat order (user_id = NULL untuk guest)
    const { data: order, error: orderError } = await db
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: null, // Guest user
        buyer_name: cleanBuyerName.slice(0, 150),
        buyer_phone: cleanBuyerPhone.slice(0, 20) || "-",
        buyer_email: cleanBuyerEmail.slice(0, 150),
        address: cleanBuyerAddress.slice(0, 500) || "Alamat tidak diisi",
        payment_method: "whatsapp",
        subtotal,
        shipping_fee: Number(shipping_fee || 0),
        total,
        notes: "Pesanan via WhatsApp (Guest)",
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
      item_name: sanitizeText(String(it.name || it.item_name || "")).slice(0, 200),
      item_brand: sanitizeText(String(it.brand || it.item_brand || "")).slice(0, 100),
      variant_name: sanitizeText(String(it.variant_name || it.color || "")).slice(0, 100),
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
      } catch (stockErr) {
        console.error("Gagal mengurangi stok:", stockErr);
        // non-fatal, lanjutkan proses
      }
    }

    // Catat riwayat status awal
    await db.from("order_status_histories").insert({
      order_id: order.id,
      status: "pending",
      note: "Pesanan baru masuk via WhatsApp (Guest)",
      changed_by: "system",
    });

    // Notifikasi ke admin
    const itemNames = (items as any[])
      .slice(0, 2)
      .map((it: any) => it.name || it.item_name)
      .join(", ");
    const extra = items.length > 2 ? ` +${items.length - 2} lagi` : "";
    const totalStr = `Rp ${total.toLocaleString("id-ID")}`;

    // Insert langsung ke admin_notifications agar bell berdering
    await db.from("admin_notifications").insert({
      type: "new_order",
      title: `🛍️ Pesanan WhatsApp dari ${buyer_name}!`,
      message: `${itemNames}${extra} • Total: ${totalStr}`,
      order_id: order.id,
      link_url: `/admin/orders/${order.id}`,
    });

    // Push notification jika tersedia
    try {
      await notifyAdminNewOrder({
        buyerName: buyer_name,
        items: itemNames + extra,
        total: totalStr,
        orderId: order.id,
        orderNumber: orderNumber,
      });
    } catch (pushErr) {
      console.error("Gagal kirim push notification:", pushErr);
    }

    return NextResponse.json({
      success: true,
      message: "Pesanan berhasil dibuat!",
      order: { id: order.id, order_number: orderNumber },
    });
  } catch (err: unknown) {
    console.error("POST /api/orders/guest error:", err);
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Terjadi kesalahan server.",
      },
      { status: 500 }
    );
  }
}
