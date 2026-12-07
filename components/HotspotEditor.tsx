"use client";

import { useState, useRef } from "react";
import { Plus, Trash2, MapPin, X, Palette } from "lucide-react";
import { OutfitItem } from "./OutfitCard";

// Warna preset hijab Nayla Hijab
const PRESET_COLORS: { name: string; hex: string }[] = [
  { name: "Hitam",      hex: "#1a1a1a" },
  { name: "Putih",      hex: "#f8f8f8" },
  { name: "Warm Grey",  hex: "#9e8e82" },
  { name: "Biscuit",    hex: "#e8d5b7" },
  { name: "Mahogany",   hex: "#7b2d2d" },
  { name: "Khaki",      hex: "#bfae8e" },
  { name: "Navy",       hex: "#1e2f5e" },
  { name: "Cream",      hex: "#fffbf0" },
  { name: "Dusty Pink", hex: "#e8a4a4" },
  { name: "Sage",       hex: "#b2c4a8" },
  { name: "Maroon",     hex: "#6b1a1a" },
  { name: "Coklat",     hex: "#7a4a2a" },
  { name: "Olive",      hex: "#7b7a3a" },
  { name: "Lilac",      hex: "#b8a9d0" },
  { name: "Tosca",      hex: "#4ab8b8" },
];

interface ColorEditorProps {
  colors: string[];
  onChange: (colors: string[]) => void;
}

function ColorEditor({ colors, onChange }: ColorEditorProps) {
  const [customInput, setCustomInput] = useState("");
  const [showPreset, setShowPreset] = useState(false);

  const addColor = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed || colors.includes(trimmed)) return;
    onChange([...colors, trimmed]);
    setCustomInput("");
  };

  const removeColor = (c: string) => onChange(colors.filter((x) => x !== c));

  return (
    <div className="pt-1 space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-[11px] text-muted-foreground font-bold flex items-center gap-1">
          <Palette className="h-3 w-3" /> Pilihan Warna
        </label>
        <button
          type="button"
          onClick={() => setShowPreset((v) => !v)}
          className="text-[10px] font-black text-primary hover:underline"
        >
          {showPreset ? "Tutup preset" : "+ Pilih dari preset"}
        </button>
      </div>

      {/* Warna yang sudah dipilih */}
      {colors.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {colors.map((c) => {
            const preset = PRESET_COLORS.find((p) => p.name === c);
            return (
              <span
                key={c}
                className="inline-flex items-center gap-1 pl-1.5 pr-1 py-0.5 rounded-full border border-border bg-white text-[11px] font-bold text-foreground shadow-sm"
              >
                {preset && (
                  <span
                    className="h-3 w-3 rounded-full border border-border/40 shrink-0"
                    style={{ backgroundColor: preset.hex }}
                  />
                )}
                {c}
                <button
                  type="button"
                  onClick={() => removeColor(c)}
                  className="h-4 w-4 rounded-full hover:bg-red-100 text-foreground/40 hover:text-red-500 flex items-center justify-center transition-colors"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Grid preset warna */}
      {showPreset && (
        <div className="rounded-xl border border-border bg-white/80 p-2.5 grid grid-cols-3 gap-1.5">
          {PRESET_COLORS.map((p) => {
            const selected = colors.includes(p.name);
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => selected ? removeColor(p.name) : addColor(p.name)}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10px] font-bold transition-all ${
                  selected
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-white text-foreground/70 hover:border-primary/40"
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-border/50 shrink-0"
                  style={{ backgroundColor: p.hex }}
                />
                {p.name}
                {selected && <span className="ml-auto text-primary text-[9px]">✓</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* Input warna custom */}
      <div className="flex gap-1.5">
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addColor(customInput); } }}
          placeholder="Tambah warna lain… (Enter)"
          className="flex-1 rounded-lg border border-border bg-white px-2.5 py-1 text-[11px] font-medium focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <button
          type="button"
          onClick={() => addColor(customInput)}
          disabled={!customInput.trim()}
          className="px-2.5 py-1 rounded-lg bg-primary text-white text-[11px] font-black disabled:opacity-40 hover:scale-105 transition-all"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

interface HotspotEditorProps {
  imageUrl: string;
  items: OutfitItem[];
  onChange: (items: OutfitItem[]) => void;
}

export default function HotspotEditor({
  imageUrl,
  items,
  onChange,
}: HotspotEditorProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const imageRef = useRef<HTMLDivElement>(null);

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);

    const newItem: OutfitItem = {
      id: crypto.randomUUID(),
      name: `Item #${items.length + 1}`,
      affiliate_url: "",
      x: Math.round(x),
      y: Math.round(y),
    };

    const nextItems = [...items, newItem];
    onChange(nextItems);
    setSelectedIdx(nextItems.length - 1);
  };

  const updateItem = (index: number, field: keyof OutfitItem, value: any) => {
    const nextItems = [...items];
    nextItems[index] = { ...nextItems[index], [field]: value };
    onChange(nextItems);
  };

  const removeItem = (index: number) => {
    const nextItems = items.filter((_, i) => i !== index);
    onChange(nextItems);
    setSelectedIdx(null);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Interactive Canvas */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Klik pada gambar untuk menandai produk:</label>
        <div
          ref={imageRef}
          onClick={handleImageClick}
          className="relative aspect-[3/4] w-full cursor-crosshair overflow-hidden rounded-xl border border-dashed border-border bg-muted"
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Pratinjau"
              className="h-full w-full object-cover select-none pointer-events-none"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              Masukkan URL gambar terlebih dahulu
            </div>
          )}

          {items.map((item, idx) => (
            <div
              key={item.id}
              style={{ left: `${item.x}%`, top: `${item.y}%` }}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedIdx(idx);
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white shadow-cartoon cursor-pointer ${
                selectedIdx === idx ? "bg-red-500 scale-125 ring-4 ring-red-300" : "bg-primary"
              }`}
            >
              {idx + 1}
            </div>
          ))}
        </div>
      </div>

      {/* Item List / Editor */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-foreground flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-primary" /> Daftar Hotspot Item ({items.length})
          </h3>
        </div>

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
            Belum ada hotspot. Klik bagian pakaian/aksesoris di foto untuk menandai produk.
          </p>
        ) : (
          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className={`rounded-lg border p-3 space-y-2 transition-all ${
                  selectedIdx === idx ? "border-primary bg-primary/5" : "border-border bg-card"
                }`}
                onClick={() => setSelectedIdx(idx)}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeItem(idx);
                    }}
                    className="text-muted-foreground hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-muted-foreground">Nama Item</label>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => updateItem(idx, "name", e.target.value)}
                      placeholder="mis. Kemeja Linen Oversize"
                      className="mt-1 w-full rounded border border-border bg-background px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground">Brand</label>
                    <input
                      type="text"
                      value={item.brand || ""}
                      onChange={(e) => updateItem(idx, "brand", e.target.value)}
                      placeholder="mis. Uniqlo"
                      className="mt-1 w-full rounded border border-border bg-background px-2 py-1 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-muted-foreground">Harga (Rp)</label>
                      {item.price ? (
                        <span className="text-[10px] text-primary font-bold">
                          Rp {item.price.toLocaleString("id-ID")}
                        </span>
                      ) : null}
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={item.price ? item.price.toLocaleString("id-ID") : ""}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/[^\d]/g, "");
                        updateItem(idx, "price", raw ? parseInt(raw, 10) : undefined);
                      }}
                      placeholder="mis. 56.420"
                      className="mt-1 w-full rounded border border-border bg-background px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-muted-foreground">Sisa Stok</label>
                      {item.affiliate_url && /^\d+$/.test(item.affiliate_url) ? (
                        <span className={`text-[10px] font-bold ${parseInt(item.affiliate_url, 10) <= 1 ? "text-red-500" : "text-emerald-600"}`}>
                          {parseInt(item.affiliate_url, 10) <= 1 ? "Habis" : `${item.affiliate_url} pcs`}
                        </span>
                      ) : null}
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={item.affiliate_url || ""}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^\d]/g, "");
                        updateItem(idx, "affiliate_url", val);
                      }}
                      placeholder="mis. 10 (stok <= 1 = habis)"
                      className="mt-1 w-full rounded border border-border bg-background px-2 py-1 text-xs"
                    />
                  </div>
                </div>

                {/* Pilihan Ukuran S, M, L, XL */}
                <div className="pt-1">
                  <label className="text-[11px] text-muted-foreground block mb-1">
                    Ukuran Tersedia
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {["S", "M", "L", "XL"].map((sz) => {
                      const currentSizes: string[] = Array.isArray((item as any).sizes)
                        ? (item as any).sizes
                        : ["S", "M", "L", "XL"];
                      const active = currentSizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? currentSizes.filter((s) => s !== sz)
                              : [...currentSizes, sz];
                            updateItem(idx, "sizes" as any, next as any);
                          }}
                          className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black border transition-colors ${
                            active
                              ? "bg-primary text-white border-primary"
                              : "bg-white text-foreground/60 border-border hover:bg-muted/40"
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ── Pilihan Warna ───────────────────────── */}
                <ColorEditor
                  colors={item.colors ?? []}
                  onChange={(newColors) => updateItem(idx, "colors" as keyof OutfitItem, newColors as any)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
