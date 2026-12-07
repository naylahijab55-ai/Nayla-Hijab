import type { OutfitItem } from "@/components/OutfitCard";

/** Normalisasi baris outfit_items dari Supabase (angka bisa string/null). */
export function normalizeOutfitItems(raw: unknown): OutfitItem[] {
  if (!Array.isArray(raw)) return [];

  return raw.map((item) => {
    const row = item as Record<string, unknown>;
    // DB menyimpan x_pos/y_pos, tapi OutfitItem interface menggunakan x/y
    const xRaw = row.x_pos ?? row.x;
    const yRaw = row.y_pos ?? row.y;
    const priceRaw = row.price;
    const colorsRaw = Array.isArray(row.colors) ? row.colors : [];
    const sizesRaw = Array.isArray((row as any).sizes) ? (row as any).sizes : ["S","M","L","XL"];
    const stockRaw = (row as any).stock ?? (row as any).affiliate_url;

    // Parsing stock: jika affiliate_url menyimpan angka sisa stok
    let parsedStock: number | undefined = undefined;
    if (typeof stockRaw === "number") {
      parsedStock = stockRaw;
    } else if (typeof stockRaw === "string" && /^\d+$/.test(stockRaw.trim())) {
      parsedStock = parseInt(stockRaw.trim(), 10);
    }

    return {
      id: String(row.id ?? ""),
      name: String(row.name ?? "Produk"),
      brand: row.brand ? String(row.brand) : undefined,
      affiliate_url: String(row.affiliate_url ?? ""),
      stock: parsedStock,
      price:
        priceRaw != null && priceRaw !== "" && !Number.isNaN(Number(priceRaw))
          ? Number(priceRaw)
          : undefined,
      x:
        xRaw != null && xRaw !== "" && !Number.isNaN(Number(xRaw))
          ? Number(xRaw)
          : undefined,
      y:
        yRaw != null && yRaw !== "" && !Number.isNaN(Number(yRaw))
          ? Number(yRaw)
          : undefined,
      colors: colorsRaw.map((c) => String(c)),
      sizes:  sizesRaw.map((s: string) => String(s)),
    };
  });
}
