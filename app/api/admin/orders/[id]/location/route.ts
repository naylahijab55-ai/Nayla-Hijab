/**
 * app/api/admin/orders/[id]/location/route.ts
 * GET  – Ambil lokasi kurir untuk order tertentu (user & admin)
 * POST – Update lokasi GPS kurir (admin only)
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminContext, getServiceClient } from "@/lib/adminServer";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // User atau admin bisa baca
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    const { isAdmin } = await getAdminContext();

    if (!userData?.user && !isAdmin) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const db = getServiceClient();
    if (!db) {
      return NextResponse.json({ success: false, message: "DB unavailable" }, { status: 503 });
    }

    // Pastikan user hanya bisa akses order miliknya
    if (!isAdmin && userData?.user) {
      const { data: order } = await db
        .from("orders")
        .select("id, user_id, status, tracking_active")
        .eq("id", id)
        .eq("user_id", userData.user.id)
        .maybeSingle();

      if (!order) {
        return NextResponse.json({ success: false, message: "Pesanan tidak ditemukan." }, { status: 404 });
      }
    }

    const { data: loc } = await db
      .from("courier_locations")
      .select("*")
      .eq("order_id", id)
      .maybeSingle();

    return NextResponse.json({ success: true, location: loc ?? null });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { isAdmin } = await getAdminContext();
    if (!isAdmin) {
      return NextResponse.json({ success: false, message: "Hanya admin yang dapat memperbarui lokasi." }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const { lat, lng, accuracy, speed, courier_name, notes } = body;

    const db = getServiceClient();
    if (!db) {
      return NextResponse.json({ success: false, message: "DB unavailable" }, { status: 503 });
    }

    // Pastikan order ada dan statusnya shipping
    const { data: order } = await db
      .from("orders")
      .select("id, status, tracking_active")
      .eq("id", id)
      .maybeSingle();

    if (!order || order.status !== "shipping") {
      return NextResponse.json(
        { success: false, message: "Live tracking hanya aktif saat status Sedang Diantar." },
        { status: 400 }
      );
    }

    const payload: Record<string, any> = {
      order_id: id,
      is_active: true,
      updated_at: new Date().toISOString(),
    };
    if (lat !== undefined) payload.lat = lat;
    if (lng !== undefined) payload.lng = lng;
    if (accuracy !== undefined) payload.accuracy = accuracy;
    if (speed !== undefined) payload.speed = speed;
    if (courier_name) payload.courier_name = String(courier_name).slice(0, 100);
    if (notes) payload.notes = String(notes).slice(0, 300);

    // Upsert
    const { data: loc, error } = await db
      .from("courier_locations")
      .upsert(payload, { onConflict: "order_id" })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, location: loc });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}
