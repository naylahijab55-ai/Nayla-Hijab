/**
 * app/api/admin/orders/route.ts
 * GET – Daftar semua pesanan (admin only)
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminContext, getServiceClient } from "@/lib/adminServer";
import { sanitizeText, containsSqlInjection, containsXss } from "@/lib/security";

export async function GET(req: NextRequest) {
  try {
    const { isAdmin } = await getAdminContext();
    if (!isAdmin) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    const db = getServiceClient();
    if (!db) {
      return NextResponse.json({ success: false, message: "DB unavailable" }, { status: 503 });
    }

    const { searchParams } = new URL(req.url);
    let status = searchParams.get("status") || "";
    
    // 🔒 Sanitize status parameter
    status = sanitizeText(status);
    if (containsSqlInjection(status) || containsXss(status)) {
      console.warn("⚠️ Security: Potential attack in orders query", { status });
      return NextResponse.json({ success: false, message: "Invalid parameters" }, { status: 400 });
    }
    
    const page = Math.max(1, Number(searchParams.get("page") || "1"));
    const limit = 20;
    const offset = (page - 1) * limit;

    let query = db
      .from("orders")
      .select(`
        *,
        order_items(*),
        courier_ratings(id, rating)
      `, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    const { data: orders, count, error } = await query;

    if (error) {
      return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, orders: orders ?? [], total: count ?? 0, page, limit });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
