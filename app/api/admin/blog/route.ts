import { NextRequest, NextResponse } from "next/server";
import { getAdminContext, getServiceClient } from "@/lib/adminServer";

export const runtime = "nodejs";

function adminOnly() {
  return NextResponse.json(
    { success: false, message: "Akses ditolak. Khusus admin." },
    { status: 403 }
  );
}

function notConfigured() {
  return NextResponse.json(
    { success: false, message: "Supabase service client belum dikonfigurasi." },
    { status: 500 }
  );
}

// ─── GET /api/admin/blog ─────────────────────────────────────────────────────
export async function GET() {
  try {
    const { isAdmin } = await getAdminContext();
    if (!isAdmin) return adminOnly();

    const db = getServiceClient();
    if (!db) return notConfigured();

    const { data, error } = await db
      .from("blog_posts")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ success: true, posts: data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Gagal memuat artikel blog." },
      { status: 500 }
    );
  }
}

// ─── POST /api/admin/blog ────────────────────────────────────────────────────
// Tambah artikel baru
export async function POST(req: NextRequest) {
  try {
    const { isAdmin } = await getAdminContext();
    if (!isAdmin) return adminOnly();

    const db = getServiceClient();
    if (!db) return notConfigured();

    const payload = await req.json();
    if (!payload.title || !payload.content) {
      return NextResponse.json(
        { success: false, message: "Judul dan konten artikel wajib diisi." },
        { status: 400 }
      );
    }

    const { data, error } = await db
      .from("blog_posts")
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ success: true, post: data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Gagal membuat artikel." },
      { status: 500 }
    );
  }
}

// ─── PUT /api/admin/blog ─────────────────────────────────────────────────────
// Update artikel
export async function PUT(req: NextRequest) {
  try {
    const { isAdmin } = await getAdminContext();
    if (!isAdmin) return adminOnly();

    const db = getServiceClient();
    if (!db) return notConfigured();

    const payload = await req.json();
    if (!payload.id || !payload.title || !payload.content) {
      return NextResponse.json(
        { success: false, message: "ID, judul, dan konten artikel wajib diisi." },
        { status: 400 }
      );
    }

    const { data, error } = await db
      .from("blog_posts")
      .update({
        ...payload,
        updated_at: new Date().toISOString(),
      })
      .eq("id", payload.id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ success: true, post: data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Gagal memperbarui artikel." },
      { status: 500 }
    );
  }
}

// ─── DELETE /api/admin/blog ──────────────────────────────────────────────────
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
        { success: false, message: "ID artikel blog wajib disertakan." },
        { status: 400 }
      );
    }

    const { error } = await db.from("blog_posts").delete().eq("id", id);
    if (error) throw error;

    return NextResponse.json({ success: true, message: "Artikel berhasil dihapus." });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Gagal menghapus artikel." },
      { status: 500 }
    );
  }
}
