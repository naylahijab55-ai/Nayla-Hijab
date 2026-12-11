"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Plus, Trash2, Package } from "lucide-react";
import { HoloButton, HoloBadge } from "./HoloUI";
import ImageUploader from "@/components/ImageUploader";

export interface ProductVariant {
  color: string;
  motif: string;
  stock: number;
}

export interface ProductFormValues {
  name: string;
  category: string;
  price: number;
  weight: number;
  imageUrl: string;
  variants: ProductVariant[];
}

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  initial?: ProductFormValues | null;
  onSubmit?: (values: ProductFormValues) => void;
}

const EMPTY: ProductFormValues = {
  name: "",
  category: "Pashmina",
  price: 0,
  weight: 150,
  imageUrl: "",
  variants: [{ color: "", motif: "", stock: 0 }],
};

const CATEGORIES = ["Pashmina", "Square / Segi Empat", "Bergo", "Ciput", "Exclusive Series"];

/**
 * ProductFormModal — modal Tambah/Edit produk hijab.
 * Form upload foto, variasi warna/motif, harga, berat, dan stok per warna.
 */
export default function ProductFormModal({
  open,
  onClose,
  initial,
  onSubmit,
}: ProductFormModalProps) {
  const [values, setValues] = useState<ProductFormValues>(EMPTY);

  useEffect(() => {
    if (open) setValues(initial ?? EMPTY);
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const updateVariant = (idx: number, patch: Partial<ProductVariant>) => {
    setValues((v) => ({
      ...v,
      variants: v.variants.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  };

  const addVariant = () =>
    setValues((v) => ({ ...v, variants: [...v.variants, { color: "", motif: "", stock: 0 }] }));

  const removeVariant = (idx: number) =>
    setValues((v) => ({
      ...v,
      variants: v.variants.filter((_, i) => i !== idx),
    }));

  const handleSubmit = () => {
    onSubmit?.(values);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[90] bg-[#1E1B2E]/30 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed left-1/2 top-1/2 z-[95] flex max-h-[90vh] w-[94%] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[2rem] border border-white/70 bg-white/85 backdrop-blur-2xl shadow-holo-lg"
            role="dialog"
            aria-label="Form produk"
          >
            <div className="relative flex items-center justify-between border-b border-white/60 px-6 py-4">
              <div className="absolute top-0 left-0 right-0 h-[3px] bg-holo-gradient bg-[length:300%_100%] animate-holo-rotate" />
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/70 bg-white/70 text-primary shadow-holo-sm">
                  <Package className="h-4 w-4" />
                </div>
                <h2 className="font-display text-lg font-bold">
                  {initial ? "Edit Produk Hijab" : "Tambah Produk Hijab"}
                </h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Tutup"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/70 text-foreground/70 transition-colors hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Upload foto */}
              <div>
                <ImageUploader
                  value={values.imageUrl}
                  onChange={(url: string) => setValues((v) => ({ ...v, imageUrl: url }))}
                  label="Foto Produk"
                />
              </div>

              {/* Info dasar */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Nama Produk"
                  value={values.name}
                  onChange={(v) => setValues((s) => ({ ...s, name: v }))}
                  placeholder="mis. Pashmina Silk Premium"
                  className="sm:col-span-2"
                />
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-black uppercase tracking-wide text-muted-foreground">
                    Kategori
                  </span>
                  <select
                    value={values.category}
                    onChange={(e) => setValues((s) => ({ ...s, category: e.target.value }))}
                    className="w-full rounded-2xl border border-white/70 bg-white/60 px-4 py-3 text-sm font-semibold shadow-holo-sm outline-none backdrop-blur-md transition-all focus:border-primary/40 focus:bg-white/85 focus:ring-4 focus:ring-primary/15"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <Field
                  label="Harga (Rp)"
                  type="number"
                  value={String(values.price)}
                  onChange={(v) => setValues((s) => ({ ...s, price: Number(v) || 0 }))}
                  placeholder="189000"
                />
                <Field
                  label="Berat (gram)"
                  type="number"
                  value={String(values.weight)}
                  onChange={(v) => setValues((s) => ({ ...s, weight: Number(v) || 0 }))}
                  placeholder="150"
                />
              </div>

              {/* Variasi */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wide text-muted-foreground">
                    Variasi Warna / Motif &amp; Stok
                  </span>
                  <button
                    onClick={addVariant}
                    className="flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 text-[10px] font-black uppercase text-primary transition-colors hover:bg-primary/20"
                  >
                    <Plus className="h-3 w-3" /> Tambah Variasi
                  </button>
                </div>
                <div className="space-y-2.5">
                  {values.variants.map((variant, idx) => (
                    <div key={idx} className="flex items-center gap-2.5">
                      <input
                        value={variant.color}
                        onChange={(e) => updateVariant(idx, { color: e.target.value })}
                        placeholder="Warna (mis. Lavender)"
                        className="min-w-0 flex-1 rounded-xl border border-white/70 bg-white/60 px-3 py-2.5 text-xs font-semibold outline-none backdrop-blur-md transition-all focus:border-primary/40 focus:bg-white/85 focus:ring-4 focus:ring-primary/15"
                      />
                      <input
                        value={variant.motif}
                        onChange={(e) => updateVariant(idx, { motif: e.target.value })}
                        placeholder="Motif (opsional)"
                        className="min-w-0 flex-1 rounded-xl border border-white/70 bg-white/60 px-3 py-2.5 text-xs font-semibold outline-none backdrop-blur-md transition-all focus:border-primary/40 focus:bg-white/85 focus:ring-4 focus:ring-primary/15"
                      />
                      <input
                        type="number"
                        value={String(variant.stock)}
                        onChange={(e) => updateVariant(idx, { stock: Number(e.target.value) || 0 })}
                        placeholder="Stok"
                        className="w-20 shrink-0 rounded-xl border border-white/70 bg-white/60 px-3 py-2.5 text-xs font-semibold outline-none backdrop-blur-md transition-all focus:border-primary/40 focus:bg-white/85 focus:ring-4 focus:ring-primary/15"
                      />
                      <button
                        onClick={() => removeVariant(idx)}
                        disabled={values.variants.length === 1}
                        aria-label="Hapus variasi"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/70 text-foreground/50 transition-colors hover:text-red-500 disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
                  <HoloBadge variant="soft" className="!py-0">
                    {values.variants.length} variasi
                  </HoloBadge>
                  Total stok: {values.variants.reduce((s, v) => s + (v.stock || 0), 0)} pcs
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-white/60 bg-white/50 px-6 py-4 backdrop-blur-xl">
              <HoloButton variant="glass" size="md" onClick={onClose}>
                Batal
              </HoloButton>
              <HoloButton size="md" onClick={handleSubmit} disabled={!values.name.trim()}>
                {initial ? "Simpan Perubahan" : "Tambah Produk"}
              </HoloButton>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  className?: string;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="mb-1.5 block text-[11px] font-black uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-white/70 bg-white/60 px-4 py-3 text-sm font-semibold text-foreground shadow-holo-sm outline-none backdrop-blur-md transition-all placeholder:text-foreground/30 focus:border-primary/40 focus:bg-white/85 focus:ring-4 focus:ring-primary/15"
      />
    </label>
  );
}
