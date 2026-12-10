import { NextRequest, NextResponse } from "next/server";
import { getAdminContext, getServiceClient } from "@/lib/adminServer";
import { sanitizeText, sanitizeHtml, containsSqlInjection, containsXss, isSafeRedirectUrl } from "@/lib/security";

export const runtime = "nodejs";

function adminOnly() {
  return NextResponse.json(
    { success: false, message: "Akses ditolak. Hanya admin yang berhak melakukan operasi ini." },
    { status: 403 }
  );
}

function notConfigured() {
  return NextResponse.json(
    { success: false, message: "Supabase Service Client belum dikonfigurasi." },
    { status: 500 }
  );
}

// ─── GET /api/admin/outfits ──────────────────────────────────────────────────
export async function GET() {
  try {
    const { isAdmin } = await getAdminContext();
    if (!isAdmin) return adminOnly();

    const db = getServiceClient();
    if (!db) return notConfigured();

    const { data, error } = await db
      .from("outfits")
      .select(`
        *,
        outfit_items (*)
      `)
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Gagal memuat outfits admin:", error.message);
      return NextResponse.json({ success: true, outfits: [] });
    }
    return NextResponse.json({ success: true, outfits: data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Gagal memuat data produk hijab." },
      { status: 500 }
    );
  }
}

// ─── POST /api/admin/outfits ─────────────────────────────────────────────────
// Buat koleksi hijab baru beserta items / hotspot-nya
export async function POST(req: NextRequest) {
  try {
    const { isAdmin } = await getAdminContext();
    if (!isAdmin) return adminOnly();

    const db = getServiceClient();
    if (!db) return notConfigured();

    const body = await req.json();
    const { title, description, image_url, tags, items } = body;

    // 🔒 Sanitize inputs
    const cleanTitle = sanitizeText(title || "");
    const cleanDescription = sanitizeHtml(description || "");
    const cleanImageUrl = typeof image_url === "string" ? image_url.trim() : "";
    
    // 🔒 Security checks
    if (containsSqlInjection(cleanTitle) || containsXss(cleanTitle) || 
        containsSqlInjection(cleanDescription)) {
      console.warn("⚠️ Security: Potential attack in outfit creation", { title: cleanTitle });
      return NextResponse.json({ success: false, message: "Input mengandung karakter yang tidak diizinkan." }, { status: 400 });
    }
    
    if (!isSafeRedirectUrl(cleanImageUrl) && !cleanImageUrl.startsWith("http")) {
      return NextResponse.json({ success: false, message: "URL gambar tidak valid." }, { status: 400 });
    }

    if (!cleanTitle || !cleanImageUrl) {
      return NextResponse.json(
        { success: false, message: "Judul dan foto produk wajib diisi." },
        { status: 400 }
      );
    }

    const tagList = Array.isArray(tags)
      ? tags
      : typeof tags === "string"
      ? tags.split(",").map((t) => t.trim()).filter(Boolean)
      : [];

    const { data: outfitData, error: outfitError } = await db
      .from("outfits")
      .insert({
        title: cleanTitle,
        description: cleanDescription,
        image_url: cleanImageUrl,
        tags: tagList.map(t => sanitizeText(t)),
      })
      .select()
      .single();

    if (outfitError) throw outfitError;

    // Simpan items / hotspot jika ada
    if (Array.isArray(items) && items.length > 0 && outfitData) {
      const itemsToInsert = items.map((it: any) => ({
        outfit_id: outfitData.id,
        name: sanitizeText(it.name || ""),
        brand: it.brand ? sanitizeText(it.brand) : null,
        price: (() => {
          if (it.price === undefined || it.price === null) return null;
          if (typeof it.price === "number") return isNaN(it.price) ? null : Math.round(it.price);
          const digits = String(it.price).replace(/[^\d]/g, "");
          return digits ? parseInt(digits, 10) : null;
        })(),
        affiliate_url: it.affiliate_url || "",
        x_pos:
          it.x !== undefined && it.x !== null && !isNaN(Number(it.x))
            ? Number(it.x)
            : (it.x_pos !== undefined ? Number(it.x_pos) : 50),
        y_pos:
          it.y !== undefined && it.y !== null && !isNaN(Number(it.y))
            ? Number(it.y)
            : (it.y_pos !== undefined ? Number(it.y_pos) : 50),
        colors: Array.isArray(it.colors) ? it.colors : [],
        sizes:  Array.isArray((it as any).sizes) ? (it as any).sizes : ["S","M","L","XL"],
      }));

      const { error: itemsError } = await db
        .from("outfit_items")
        .insert(itemsToInsert);

      if (itemsError) throw itemsError;
    }

    return NextResponse.json({ success: true, outfit: outfitData });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Gagal menyimpan produk hijab." },
      { status: 500 }
    );
  }
}

// ─── PUT /api/admin/outfits ──────────────────────────────────────────────────
// Update koleksi hijab beserta items
export async function PUT(req: NextRequest) {
  try {
    const { isAdmin } = await getAdminContext();
    if (!isAdmin) return adminOnly();

    const db = getServiceClient();
    if (!db) return notConfigured();

    const body = await req.json();
    const { id, title, description, image_url, tags, items } = body;
    
    // 🔒 Sanitize inputs
    const cleanTitle = sanitizeText(title || "");
    const cleanDescription = sanitizeHtml(description || "");
    const cleanImageUrl = typeof image_url === "string" ? image_url.trim() : "";
    
    // 🔒 Security checks
    if (containsSqlInjection(cleanTitle) || containsXss(cleanTitle) || 
        containsSqlInjection(cleanDescription)) {
      console.warn("⚠️ Security: Potential attack in outfit update", { id, title: cleanTitle });
      return NextResponse.json({ success: false, message: "Input mengandung karakter yang tidak diizinkan." }, { status: 400 });
    }
    
    if (!isSafeRedirectUrl(cleanImageUrl) && !cleanImageUrl.startsWith("http")) {
      return NextResponse.json({ success: false, message: "URL gambar tidak valid." }, { status: 400 });
    }

    if (!id || !cleanTitle || !cleanImageUrl) {
      return NextResponse.json(
        { success: false, message: "ID, judul, dan foto produk wajib diisi." },
        { status: 400 }
      );
    }

    const tagList = Array.isArray(tags)
      ? tags
      : typeof tags === "string"
      ? tags.split(",").map((t) => t.trim()).filter(Boolean)
      : [];

    const { data: outfitData, error: outfitError } = await db
      .from("outfits")
      .update({
        title: cleanTitle,
        description: cleanDescription,
        image_url: cleanImageUrl,
        tags: tagList.map(t => sanitizeText(t)),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (outfitError) throw outfitError;

    // Hapus child items lama lalu insert baru
    await db.from("outfit_items").delete().eq("outfit_id", id);

    if (Array.isArray(items) && items.length > 0) {
      const itemsToInsert = items.map((it: any) => ({
        outfit_id: id,
        name: sanitizeText(it.name || ""),
        brand: it.brand ? sanitizeText(it.brand) : null,
        price: (() => {
          if (it.price === undefined || it.price === null) return null;
          if (typeof it.price === "number") return isNaN(it.price) ? null : Math.round(it.price);
          const digits = String(it.price).replace(/[^\d]/g, "");
          return digits ? parseInt(digits, 10) : null;
        })(),
        affiliate_url: it.affiliate_url || "",
        x_pos:
          it.x !== undefined && it.x !== null && !isNaN(Number(it.x))
            ? Number(it.x)
            : (it.x_pos !== undefined ? Number(it.x_pos) : 50),
        y_pos:
          it.y !== undefined && it.y !== null && !isNaN(Number(it.y))
            ? Number(it.y)
            : (it.y_pos !== undefined ? Number(it.y_pos) : 50),
        colors: Array.isArray(it.colors) ? it.colors : [],
        sizes:  Array.isArray((it as any).sizes) ? (it as any).sizes : ["S","M","L","XL"],
      }));

      const { error: itemsError } = await db
        .from("outfit_items")
        .insert(itemsToInsert);

      if (itemsError) throw itemsError;
    }

    return NextResponse.json({ success: true, outfit: outfitData });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Gagal memperbarui produk hijab." },
      { status: 500 }
    );
  }
}

// ─── DELETE /api/admin/outfits ───────────────────────────────────────────────
export async function DELETE(req: NextRequest) {
  try {
    const { isAdmin } = await getAdminContext();
    if (!isAdmin) return adminOnly();

    const db = getServiceClient();
    if (!db) return notConfigured();

    const body = await req.json().catch(() => ({}));
    const id = body.id || req.nextUrl.searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, message: "ID koleksi hijab wajib disertakan." },
        { status: 400 }
      );
    }

    // Hapus child items dulu
    await db.from("outfit_items").delete().eq("outfit_id", id);
    const { error } = await db.from("outfits").delete().eq("id", id);

    if (error) throw error;
    return NextResponse.json({ success: true, message: "Produk hijab berhasil dihapus." });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Gagal menghapus produk hijab." },
      { status: 500 }
    );
  }
}
