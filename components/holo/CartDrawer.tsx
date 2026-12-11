"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from "lucide-react";
import {
  CartItem,
  getCart,
  updateCartQuantity,
  removeFromCart,
  CART_UPDATED_EVENT,
} from "@/lib/cart";
import { HoloButton } from "./HoloUI";

/** Event global untuk membuka slide-over cart dari mana saja */
export const CART_DRAWER_OPEN_EVENT = "cart_drawer_open";
export function openCartDrawer() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CART_DRAWER_OPEN_EVENT));
  }
}

export default function CartDrawer() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);

  const sync = useCallback(() => setItems(getCart()), []);

  useEffect(() => {
    sync();
    const handleOpen = () => setOpen(true);
    window.addEventListener(CART_DRAWER_OPEN_EVENT, handleOpen);
    window.addEventListener(CART_UPDATED_EVENT, sync);
    return () => {
      window.removeEventListener(CART_DRAWER_OPEN_EVENT, handleOpen);
      window.removeEventListener(CART_UPDATED_EVENT, sync);
    };
  }, [sync]);

  // Tutup dengan tombol Escape + kunci scroll saat terbuka
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const subtotal = items.reduce((sum, it) => sum + (it.price ?? 0) * (it.quantity || 1), 0);
  const totalQty = items.reduce((sum, it) => sum + (it.quantity || 1), 0);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[90] bg-[#1E1B2E]/30 backdrop-blur-sm"
          />

          {/* Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed right-0 top-0 z-[95] flex h-full w-full max-w-md flex-col bg-white/85 backdrop-blur-2xl border-l border-white/70 shadow-holo-lg"
            role="dialog"
            aria-label="Keranjang belanja"
          >
            {/* Header */}
            <div className="relative flex items-center justify-between border-b border-white/60 px-5 py-4">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-holo-gradient bg-[length:300%_100%] animate-holo-rotate opacity-80" />
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/70 bg-white/70 text-primary shadow-holo-sm">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold leading-none text-foreground">
                    Keranjang
                  </h2>
                  <p className="mt-0.5 text-[11px] font-semibold text-muted-foreground">
                    {totalQty} item dipilih
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Tutup keranjang"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/70 text-foreground/70 transition-all hover:scale-105 hover:bg-white hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto px-4 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/70 bg-white/70 text-primary/70 shadow-holo-sm">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <p className="text-sm font-bold text-foreground">Keranjang masih kosong</p>
                  <p className="max-w-[220px] text-xs font-medium text-muted-foreground">
                    Yuk jelajahi koleksi hijab premium dan tambahkan favoritmu.
                  </p>
                  <Link href="/" onClick={() => setOpen(false)}>
                    <HoloButton size="sm" trailingIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                      Mulai Belanja
                    </HoloButton>
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="holo-glass flex gap-3 rounded-2xl p-3 transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-white/70 bg-primary/5">
                        {item.outfitImage ? (
                          <img
                            src={item.outfitImage}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-primary/40">
                            <ShoppingBag className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <p className="line-clamp-2 text-xs font-bold leading-snug text-foreground">
                            {item.outfitTitle || item.name}
                          </p>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            aria-label="Hapus item"
                            className="shrink-0 rounded-full p-1 text-foreground/40 transition-colors hover:bg-red-50 hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-primary">
                            {item.price != null
                              ? `Rp ${(item.price * (item.quantity || 1)).toLocaleString("id-ID")}`
                              : "Hubungi CS"}
                          </span>
                          <div className="flex items-center gap-1 rounded-full border border-white/70 bg-white/70 px-1 py-0.5">
                            <button
                              onClick={() => updateCartQuantity(item.id, -1)}
                              aria-label="Kurangi jumlah"
                              className="flex h-5 w-5 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-primary/10 hover:text-primary"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[18px] text-center text-[11px] font-black text-foreground">
                              {item.quantity || 1}
                            </span>
                            <button
                              onClick={() => updateCartQuantity(item.id, 1)}
                              aria-label="Tambah jumlah"
                              className="flex h-5 w-5 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-primary/10 hover:text-primary"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t border-white/60 bg-white/60 px-5 py-4 backdrop-blur-xl">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Subtotal
                  </span>
                  <span className="font-display text-lg font-bold text-foreground">
                    Rp {subtotal.toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <Link href="/checkout" onClick={() => setOpen(false)}>
                    <HoloButton
                      size="lg"
                      className="w-full"
                      trailingIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      Checkout Sekarang
                    </HoloButton>
                  </Link>
                  <Link href="/cart" onClick={() => setOpen(false)}>
                    <HoloButton variant="glass" size="md" className="w-full">
                      Lihat Keranjang Lengkap
                    </HoloButton>
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
