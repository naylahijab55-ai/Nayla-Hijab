import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getAdminContext, getServiceClient } from "@/lib/adminServer";

export const runtime = "nodejs";
const MIN_SHIPPING_FEE = 10000;
const DATA_FILE = path.join(process.cwd(), ".open-next", "shipping.json");
const LOCAL_DATA_FILE = path.join(process.cwd(), "public", "shipping.json");

function getStoredFee(): number {
  try {
    if (fs.existsSync(LOCAL_DATA_FILE)) {
      const content = fs.readFileSync(LOCAL_DATA_FILE, "utf-8");
      const parsed = JSON.parse(content);
      if (parsed?.shippingFee && parsed.shippingFee >= MIN_SHIPPING_FEE) {
        return parsed.shippingFee;
      }
    }
  } catch (e) {
    // ignore file read error
  }
  return MIN_SHIPPING_FEE;
}

function saveStoredFee(fee: number) {
  try {
    const data = JSON.stringify({ shippingFee: fee, updated_at: new Date().toISOString() });
    const dir = path.dirname(LOCAL_DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(LOCAL_DATA_FILE, data, "utf-8");
  } catch (e) {
    // ignore file write error
  }
}

export async function GET() {
  try {
    // 1. Coba baca dari file persistent lokal
    let fee = getStoredFee();

    // 2. Coba baca dari Supabase site_settings jika ada tabelnya
    try {
      const supabase = getServiceClient();
      if (supabase) {
        const { data } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "shipping_fee")
          .maybeSingle();

        if (data?.value) {
          const parsed = parseInt(data.value, 10);
          if (!isNaN(parsed) && parsed >= MIN_SHIPPING_FEE) {
            fee = parsed;
          }
        }
      }
    } catch {
      // Supabase table mungkin belum dibuat, gunakan file lokal
    }

    return NextResponse.json(
      { shippingFee: fee, minFee: MIN_SHIPPING_FEE },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json({
      shippingFee: MIN_SHIPPING_FEE,
      minFee: MIN_SHIPPING_FEE,
    });
  }
}

export async function POST(req: Request) {
  try {
    const { isAdmin } = await getAdminContext();
    if (!isAdmin) {
      return NextResponse.json(
        { error: "Akses ditolak. Khusus admin." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const fee = parseInt(body?.shippingFee, 10);

    if (isNaN(fee) || fee < MIN_SHIPPING_FEE) {
      return NextResponse.json(
        { error: `Biaya ongkir minimal adalah Rp ${MIN_SHIPPING_FEE.toLocaleString("id-ID")}` },
        { status: 400 }
      );
    }

    // 1. Simpan ke file lokal permanen
    saveStoredFee(fee);

    // 2. Simpan juga ke Supabase site_settings jika tersedia
    try {
      const supabase = getServiceClient();
      if (supabase) {
        await supabase.from("site_settings").upsert(
          { key: "shipping_fee", value: fee.toString(), updated_at: new Date().toISOString() },
          { onConflict: "key" }
        );
      }
    } catch {
      // ignore Supabase write error
    }

    return NextResponse.json(
      {
        success: true,
        shippingFee: fee,
        message: `Biaya ongkir berhasil diperbarui menjadi Rp ${fee.toLocaleString("id-ID")}`,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: "Gagal memperbarui biaya ongkir: " + error.message },
      { status: 500 }
    );
  }
}
