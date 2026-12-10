import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getAdminContext, getServiceClient } from "@/lib/adminServer";

export const runtime = "nodejs";
const LOCAL_DISCOUNT_FILE = path.join(process.cwd(), "public", "discount.json");

function getStoredDiscount(): DiscountConfig | null {
  try {
    if (fs.existsSync(LOCAL_DISCOUNT_FILE)) {
      const content = fs.readFileSync(LOCAL_DISCOUNT_FILE, "utf-8");
      return JSON.parse(content) as DiscountConfig;
    }
  } catch {}
  return null;
}

function saveStoredDiscount(payload: DiscountConfig) {
  try {
    const dir = path.dirname(LOCAL_DISCOUNT_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(LOCAL_DISCOUNT_FILE, JSON.stringify(payload), "utf-8");
  } catch {}
}

export interface DiscountConfig {
  active: boolean;
  name: string;
  percent: number;
  targetProductIds?: string[];
}

const DEFAULT_DISCOUNT: DiscountConfig = {
  active: false,
  name: "",
  percent: 0,
  targetProductIds: [],
};

export async function GET() {
  try {
    const db = getServiceClient();
    if (db) {
      const { data } = await db
        .from("site_settings")
        .select("value")
        .eq("key", "active_discount")
        .maybeSingle();

      if (data?.value) {
        const parsed = JSON.parse(data.value) as Partial<DiscountConfig>;
        return NextResponse.json(
          {
            active: Boolean(parsed.active),
            name: typeof parsed.name === "string" ? parsed.name : "",
            percent: typeof parsed.percent === "number" ? parsed.percent : 0,
            targetProductIds: Array.isArray(parsed.targetProductIds) ? parsed.targetProductIds : [],
          },
          { headers: { "Cache-Control": "no-store" } }
        );
      }
    }
  } catch {
    // fallback default
  }

  const local = getStoredDiscount();
  if (local) {
    return NextResponse.json(
      {
        active: Boolean(local.active),
        name: typeof local.name === "string" ? local.name : "",
        percent: typeof local.percent === "number" ? local.percent : 0,
        targetProductIds: Array.isArray(local.targetProductIds) ? local.targetProductIds : [],
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(DEFAULT_DISCOUNT, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(req: Request) {
  try {
    const { isAdmin } = await getAdminContext();
    if (!isAdmin) {
      return NextResponse.json(
        { success: false, message: "Akses ditolak. Khusus admin." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const active = Boolean(body?.active);
    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 60) : "";
    const percent = Math.min(99, Math.max(0, Math.round(Number(body?.percent) || 0)));
    const targetProductIds = Array.isArray(body?.targetProductIds)
      ? body.targetProductIds.filter((id: unknown): id is string => typeof id === "string")
      : [];

    if (active && (!name || percent <= 0)) {
      return NextResponse.json(
        { success: false, message: "Nama promo dan persentase diskon (1–99%) wajib diisi saat promo aktif." },
        { status: 400 }
      );
    }

    const payload: DiscountConfig = { active, name, percent, targetProductIds };
    saveStoredDiscount(payload);

    const db = getServiceClient();
    if (db) {
      await db.from("site_settings").upsert(
        {
          key: "active_discount",
          value: JSON.stringify(payload),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
    }

    return NextResponse.json({
      success: true,
      discount: payload,
      message: active
        ? `Promo "${name}" (${percent}%) berhasil diaktifkan!`
        : "Promo diskon dinonaktifkan.",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || "Gagal menyimpan promo diskon." },
      { status: 500 }
    );
  }
}
