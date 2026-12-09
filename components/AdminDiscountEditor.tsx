"use client";

import { useEffect, useState } from "react";
import { Percent, CheckCircle2, AlertCircle, Tag } from "lucide-react";

export default function AdminDiscountEditor() {
  const [active, setActive] = useState(false);
  const [name, setName] = useState("");
  const [percent, setPercent] = useState("");
  const [targetProductIds, setTargetProductIds] = useState<string[]>([]);
  const [products, setProducts] = useState<Array<{ id: string; title: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [discRes, outRes] = await Promise.all([
          fetch("/api/admin/discount", { cache: "no-store", credentials: "include" }),
          fetch("/api/admin/outfits", { cache: "no-store", credentials: "include" }),
        ]);

        const discData = await discRes.json().catch(() => ({}));
        if (discData) {
          setActive(Boolean(discData.active));
          setName(discData.name || "");
          setPercent(discData.percent ? String(discData.percent) : "");
          setTargetProductIds(Array.isArray(discData.targetProductIds) ? discData.targetProductIds : []);
        }

        if (outRes.ok) {
          const outData = await outRes.json().catch(() => ({}));
          const list: any[] = Array.isArray(outData?.outfits) ? outData.outfits : [];
          setProducts(list.map((o: any) => ({ id: o.id, title: o.title })));
        }
      } catch {
        // abaikan error jaringan
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const toggleProduct = (id: string) => {
    setTargetProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const numericPercent = Number(percent) || 0;
    const effectiveActive = active || (name.trim().length > 0 && numericPercent > 0);
    try {
      const res = await fetch("/api/admin/discount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          active: effectiveActive,
          name: name.trim(),
          percent: numericPercent,
          targetProductIds,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Gagal menyimpan promo diskon.");
      }
      setActive(effectiveActive);
      setMessage({ type: "success", text: json.message });
    } catch (err: any) {
      setMessage({ type: "error", text: err?.message || "Gagal menyimpan promo diskon." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cartoon-card bg-white p-6 sm:p-8 space-y-5">
      <div className="flex items-center justify-between border-b border-border pb-4 gap-3">
        <div className="flex items-center gap-2.5">
          <Percent className="h-6 w-6 text-primary" />
          <div>
            <h2 className="text-lg sm:text-xl font-black font-nunito text-foreground">
              Pengaturan Promo Diskon
            </h2>
            <p className="text-xs font-bold text-foreground/70">
              Buat promo diskon agar harga seluruh produk otomatis terpotong.
            </p>
          </div>
        </div>
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="h-4 w-4 accent-primary rounded"
          />
          <span className="text-xs font-black text-foreground">
            {active ? "Promo Aktif" : "Nonaktif"}
          </span>
        </label>
      </div>

      {loading ? (
        <p className="text-xs font-bold text-foreground/50">Memuat pengaturan diskon...</p>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-primary" /> Nama Promo
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Promo Ramadhan / Diskon Spesial"
                className="w-full rounded-xl border border-border bg-primary/5 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">
                Persentase Diskon (%)
              </label>
              <input
                type="number"
                min={0}
                max={99}
                value={percent}
                onChange={(e) => setPercent(e.target.value)}
                placeholder="Contoh: 20"
                className="w-full rounded-xl border border-border bg-primary/5 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          {/* Pilihan Barang yang Promo */}
          <div className="space-y-2 rounded-2xl border border-border bg-secondary/20 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black text-foreground">
                Pilih Barang yang Promo
              </p>
              <span className="text-[11px] font-bold text-foreground/60">
                {targetProductIds.length === 0
                  ? "Berlaku untuk Semua Produk"
                  : `${targetProductIds.length} produk dipilih`}
              </span>
            </div>
            <p className="text-[11px] font-bold text-foreground/60">
              Kosongkan pilihan jika ingin diskon berlaku untuk semua produk, atau centang barang tertentu saja:
            </p>
            {products.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pt-1">
                {products.map((prod) => {
                  const checked = targetProductIds.includes(prod.id);
                  return (
                    <label
                      key={prod.id}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer transition-colors ${
                        checked
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-white text-foreground hover:bg-muted/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProduct(prod.id)}
                        className="h-3.5 w-3.5 accent-primary rounded"
                      />
                      <span className="truncate">{prod.title}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] font-bold text-foreground/40 italic">
                Belum ada produk di katalog.
              </p>
            )}
          </div>

          {message && (
            <div
              className={`flex items-center gap-2 rounded-xl p-3 text-xs font-black border ${
                message.type === "success"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-red-50 text-red-700 border-red-200"
              }`}
            >
              {message.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="cartoon-btn bg-primary text-white px-5 py-2.5 text-xs sm:text-sm font-black hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Simpan Promo Diskon"}
          </button>
        </form>
      )}
    </div>
  );
}
