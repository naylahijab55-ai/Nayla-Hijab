"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowLeft,
  MessageCircle,
  Printer,
  FileText,
} from "lucide-react";
import {
  getCart,
  updateCartQuantity,
  removeFromCart,
  clearCart,
  CartItem,
  CART_UPDATED_EVENT,
} from "@/lib/cart";
import { notifyCartToast } from "@/components/CartToast";
import ReceiptModal, { ReceiptItem } from "@/components/ReceiptModal";
import { useShippingFee } from "@/lib/shipping";
import { useActiveDiscount, applyDiscount } from "@/lib/discount";
import AddressInput from "@/components/AddressInput";
import { UserAddress, formatAddressForWA } from "@/lib/userAddress";

const WA_NUMBER = "6282321863369";

function buildWaLink(item: CartItem, addr?: UserAddress | null, selectedSize?: string, selectedColor?: string): string {
  const addrBlock = addr ? `\n\n📍 *Alamat Pengiriman:*\n${formatAddressForWA(addr)}` : "";
  const sizeText = selectedSize ? `\nUkuran: ${selectedSize}` : "";
  const colorText = selectedColor ? `\nWarna: ${selectedColor}` : "";
  const text = encodeURIComponent(
    `Halo Nayla Hijab! Saya ingin memesan produk berikut:\n\n` +
    `Produk: ${item.name}` +
    (item.brand ? `\nBrand: ${item.brand}` : "") +
    (item.price ? `\nHarga: Rp ${item.price.toLocaleString("id-ID")}` : "") +
    (item.quantity > 1 ? `\nJumlah: ${item.quantity}` : "") +
    sizeText +
    colorText +
    addrBlock +
    `\n\nMohon dikonfirmasi ketersediaan dan segera diproses. Terima kasih 😊`
  );
  return `https://wa.me/${WA_NUMBER}?text=${text}`;
}

function buildWaLinkAll(items: CartItem[], addr?: UserAddress | null, selectedSizes?: Record<string, string>, selectedColors?: Record<string, string>): string {
  const list = items
    .map(
      (it) =>
        `- ${it.name}` +
        (it.brand ? ` (${it.brand})` : "") +
        (it.price ? ` Rp ${it.price.toLocaleString("id-ID")}` : "") +
        (it.quantity > 1 ? ` x${it.quantity}` : "") +
        (selectedSizes?.[it.id] ? ` [${selectedSizes[it.id]}]` : "") +
        (selectedColors?.[it.id] ? ` [${selectedColors[it.id]}]` : "")
    )
    .join("\n");
  const addrBlock = addr ? `\n\n📍 *Alamat Pengiriman:*\n${formatAddressForWA(addr)}` : "";
  const text = encodeURIComponent(
    `Halo Nayla Hijab! Saya ingin memesan produk berikut:\n\n${list}` +
    addrBlock +
    `\n\nMohon informasi ketersediaan dan segera diproses. Terima kasih 😊`
  );
  return `https://wa.me/${WA_NUMBER}?text=${text}`;
}

export default function CartPage() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [mounted, setMounted] = useState(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [selectedReceiptItems, setSelectedReceiptItems] = useState<ReceiptItem[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const [userAddress, setUserAddress] = useState<UserAddress | null>(null);
  const { shippingFee } = useShippingFee();

  // ── Trigger notifikasi admin saat user memesan ─────────
  const triggerAdminOrderNotif = useCallback(async (items: CartItem[], total: number) => {
    try {
      const itemNames = items.map((it) => it.name).slice(0, 2).join(", ");
      const totalStr = `Rp ${(total + shippingFee).toLocaleString("id-ID")}`;
      await fetch("/api/admin/notify-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: itemNames + (items.length > 2 ? ` +${items.length - 2} lagi` : ""),
          total: totalStr,
          // Kirim alamat lengkap agar tersimpan di panel kurir admin
          address: userAddress
            ? `${userAddress.name}${userAddress.phone ? ` (${userAddress.phone})` : ""} — ${userAddress.address}`
            : undefined,
          buyerName: userAddress?.name,
        }),
      });
    } catch {}
  }, [shippingFee, userAddress]);

  const load = useCallback(() => {
    setCartItems(getCart());
    setMounted(true);
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(CART_UPDATED_EVENT, load);
    return () => window.removeEventListener(CART_UPDATED_EVENT, load);
  }, [load]);

  const handleUpdateQty = (id: string, delta: number) => {
    updateCartQuantity(id, delta);
  };

  const handleRemove = (item: CartItem) => {
    removeFromCart(item.id);
    notifyCartToast("removed", item.name);
  };

  const handleClear = () => {
    if (confirm("Kosongkan semua item di keranjang belanja?")) {
      clearCart();
    }
  };

  const totalPrice = cartItems.reduce(
    (sum, item) => sum + (item.price || 0) * (item.quantity || 1),
    0
  );

  const discount = useActiveDiscount();
  const getItemDiscountedPrice = (item: CartItem) => {
    const rawPrice = item.price || 0;
    if (!discount.active || discount.percent <= 0) return rawPrice;
    const outfitId = (item as any).outfitId || (item.id.startsWith("outfit_") ? item.id.replace("outfit_", "") : undefined);
    const applies =
      !discount.targetProductIds ||
      discount.targetProductIds.length === 0 ||
      (outfitId && discount.targetProductIds.includes(outfitId)) ||
      discount.targetProductIds.includes(item.id);
    return applies ? applyDiscount(rawPrice, { ...discount, targetProductIds: [] }) : rawPrice;
  };
  const finalTotalPrice = cartItems.reduce(
    (sum, item) => sum + getItemDiscountedPrice(item) * (item.quantity || 1),
    0
  );
  const discountAmount = Math.max(0, totalPrice - finalTotalPrice);

  const totalCount = cartItems.reduce(
    (sum, item) => sum + (item.quantity || 1),
    0
  );

  return (
    <main className="container max-w-4xl py-6 sm:py-10 px-3 sm:px-6 space-y-6 min-w-0">
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3.5 py-1.5 text-xs font-black text-foreground shadow-cartoon-sm hover:-translate-y-1 hover:shadow-cartoon active:scale-95 transition-all"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
      </Link>

      <div className="flex items-center justify-between gap-4 pb-3 border-b border-border/60">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl border border-border bg-primary shadow-cartoon-sm flex items-center justify-center text-white shrink-0">
            <ShoppingBag className="h-6 w-6 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black font-nunito tracking-tight text-foreground">
              Keranjang Belanja
            </h1>
            <p className="text-xs font-bold text-foreground/70">
              {mounted
                ? `${totalCount} produk siap dipesan via WhatsApp`
                : "Memuat keranjang..."}
            </p>
          </div>
        </div>

        {mounted && cartItems.length > 0 && (
          <button
            onClick={handleClear}
            className="text-xs font-bold text-red-500 hover:text-red-700 hover:underline flex items-center gap-1 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Kosongkan</span>
          </button>
        )}
      </div>

      {!mounted ? null : cartItems.length === 0 ? (
        <div className="cartoon-card bg-white/70 backdrop-blur-xl p-8 sm:p-12 text-center space-y-4 rounded-3xl border border-border">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-secondary shadow-cartoon-sm">
            <ShoppingBag className="h-8 w-8 text-primary" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-black font-nunito text-foreground">
              Keranjang Belanja Masih Kosong
            </h3>
            <p className="text-xs font-semibold text-foreground/70 max-w-md mx-auto">
              Temukan hijab favorit Anda pada katalog dan tambahkan ke keranjang untuk memesan via WhatsApp.
            </p>
          </div>
          <div>
            <Link
              href="/"
              className="cartoon-btn inline-block bg-primary text-white px-6 py-2.5 text-xs sm:text-sm font-black rounded-full shadow-cartoon-sm hover:scale-105 transition-all"
            >
              Jelajahi Koleksi Hijab Sekarang &rarr;
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* List of items */}
          <div className="lg:col-span-2 space-y-3">
            {cartItems.map((item) => {
              const subtotal = (item.price || 0) * (item.quantity || 1);

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-border bg-white/90 backdrop-blur-md p-3.5 sm:p-4 shadow-cartoon-sm flex gap-3 sm:gap-4 items-center group transition-all"
                >
                  {/* Thumbnail / Icon */}
                  {item.outfitImage ? (
                    <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl overflow-hidden border border-border shrink-0 bg-secondary">
                      <img
                        src={item.outfitImage}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl border border-border shrink-0 bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                      <ShoppingBag className="h-7 w-7" />
                    </div>
                  )}

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black border uppercase tracking-wider bg-[#25D366]/10 text-[#1a9949] border-[#25D366]/30">
                            WhatsApp
                          </span>
                          {getItemDiscountedPrice(item) < (item.price || 0) && (
                            <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-red-500 text-white">
                              🏷️ {discount.name || "PROMO"} -{discount.percent}%
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs sm:text-sm font-bold text-foreground line-clamp-1">
                          {item.name}
                        </h4>
                        {item.brand && (
                          <p className="text-[11px] text-foreground/60 font-medium">
                            Brand: {item.brand}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-1 mt-1.5">
                          <span className="text-[10px] font-black text-foreground/50 uppercase">Ukuran:</span>
                          {["S", "M", "L", "XL"].map((sz) => {
                            const chosen = (selectedSizes[item.id] || (item as any).size || "M") === sz;
                            return (
                              <button
                                key={sz}
                                type="button"
                                onClick={() => setSelectedSizes((prev) => ({ ...prev, [item.id]: sz }))}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-black border transition-colors ${
                                  chosen
                                    ? "bg-primary text-white border-primary"
                                    : "bg-white text-foreground/70 border-border hover:bg-secondary"
                                }`}
                              >
                                {sz}
                              </button>
                            );
                          })}
                        </div>

                        {/* Pilihan Warna */}
                        {item.colors && item.colors.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 mt-1.5">
                            <span className="text-[10px] font-black text-foreground/50 uppercase">Warna:</span>
                            {item.colors.map((color) => {
                              const chosen = (selectedColors[item.id] || item.colors?.[0] || "Hitam") === color;
                              const colorMap: Record<string, string> = {
                                "Hitam": "#000000",
                                "Putih": "#FFFFFF",
                                "Warm Grey": "#8B8B7E",
                                "Biscuit": "#D4A574",
                                "Mahogany": "#8B2D2D",
                                "Khaki": "#C5A877",
                                "Blush": "#FFB3BA",
                                "Dusty Rose": "#C9B4B4",
                                "Navy": "#001F3F",
                                "Sage Green": "#6B9D7F",
                                "Olive": "#6B8E23",
                                "Plum": "#8B4789",
                                "Chocolate": "#7B3F0A",
                                "Cream": "#FFFBF0",
                                "Sage": "#B2C4A8",
                                "Maroon": "#6B1A1A",
                                "Coklat": "#7A4A2A",
                                "Lilac": "#B8A9D0",
                                "Tosca": "#4AB8B8",
                              };
                              const bgColor = colorMap[color] || "#CCCCCC";
                              
                              return (
                                <button
                                  key={color}
                                  type="button"
                                  onClick={() => setSelectedColors((prev) => ({ ...prev, [item.id]: color }))}
                                  className={`px-2 py-0.5 rounded-md text-[9px] font-bold border transition-colors flex items-center gap-1 ${
                                    chosen
                                      ? "bg-primary/20 text-primary border-primary"
                                      : "bg-white text-foreground/70 border-border hover:bg-secondary"
                                  }`}
                                  title={color}
                                >
                                  <div
                                    className="w-2.5 h-2.5 rounded-full border border-black/20"
                                    style={{ backgroundColor: bgColor }}
                                  />
                                  {color}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleRemove(item)}
                        className="p-1.5 text-foreground/40 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                        aria-label="Hapus item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-border/40">
                      <div>
                        <span className="text-xs sm:text-sm font-black text-primary">
                          {item.price
                            ? `Rp ${subtotal.toLocaleString("id-ID")}`
                            : "Harga sesuai toko"}
                        </span>
                        {item.price && item.quantity > 1 && (
                          <span className="text-[10px] text-foreground/50 ml-1.5 block sm:inline">
                            (@ Rp {item.price.toLocaleString("id-ID")})
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Quantity Counter */}
                        <div className="flex items-center border border-border rounded-full bg-white px-1.5 py-0.5 shadow-sm">
                          <button
                            onClick={() => handleUpdateQty(item.id, -1)}
                            className="p-1 hover:text-primary transition-colors disabled:opacity-40"
                            aria-label="Kurang satu"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="text-xs font-black px-2 min-w-[20px] text-center">
                            {item.quantity || 1}
                          </span>
                          <button
                            onClick={() => handleUpdateQty(item.id, 1)}
                            className="p-1 hover:text-primary transition-colors"
                            aria-label="Tambah satu"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        {/* Tombol Cetak Struk per Item */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReceiptItems([item]);
                            setIsReceiptOpen(true);
                          }}
                          className="p-1.5 text-xs font-bold text-gray-700 hover:text-primary rounded-full border border-border bg-white hover:bg-gray-50 flex items-center shadow-xs transition-all"
                          title="Cetak Struk Produk Ini"
                        >
                          <Printer className="h-3 w-3" />
                        </button>

                        {/* WhatsApp Order Button */}
                        <a
                          href={buildWaLink(item, userAddress, selectedSizes[item.id], selectedColors[item.id])}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 text-xs font-bold bg-[#25D366] text-white rounded-full hover:bg-[#1db954] flex items-center gap-1 shadow-sm transition-all"
                        >
                          <MessageCircle className="h-3 w-3" />
                          <span>Pesan</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Checkout / Summary Box */}
          <div className="lg:col-span-1 rounded-2xl border border-border bg-white/95 backdrop-blur-md p-5 shadow-cartoon space-y-4 sticky top-24">
            <h3 className="text-base font-black font-nunito text-foreground border-b border-border/60 pb-2">
              Ringkasan Pesanan
            </h3>

            {/* Input Alamat Pengiriman */}
            <AddressInput onChange={setUserAddress} />

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-foreground/70">
                <span>Total Item</span>
                <span className="font-bold text-foreground">{totalCount} item</span>
              </div>
              <div className="flex justify-between text-foreground/70">
                <span>Subtotal Produk</span>
                <span className="font-bold text-foreground">
                  {totalPrice > 0
                    ? `Rp ${totalPrice.toLocaleString("id-ID")}`
                    : "-"}
                </span>
              </div>
              {discount.active && discount.percent > 0 && discountAmount > 0 && (
                <div className="flex justify-between text-red-600">
                  <span className="font-bold">
                    🏷️ {discount.name || "Promo"} (-{discount.percent}%)
                  </span>
                  <span className="font-black">
                    - Rp {discountAmount.toLocaleString("id-ID")}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-foreground/70">
                <span>Ongkir Kurir</span>
                <span className="font-bold text-foreground">
                  Rp {shippingFee.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            <div className="border-t border-dashed border-border pt-3">
              <div className="flex justify-between items-baseline mb-3">
                <span className="text-sm font-black text-foreground">Total Pembayaran</span>
                <span className="text-lg font-black text-primary">
                  {totalPrice > 0
                    ? `Rp ${(finalTotalPrice + shippingFee).toLocaleString("id-ID")}`
                    : "Sesuai Toko"}
                </span>
              </div>

              <div className="space-y-3">
                {/* Catatan Wajib Cetak & Kirim Struk */}
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 text-[11px] leading-relaxed">
                  <span className="font-bold block text-amber-950 mb-0.5">
                    📌 Catatan Pemesanan:
                  </span>
                  Sebelum checkout, silakan klik <strong>Cetak / Unduh Struk</strong>. Saat struk diunduh, akan muncul notifikasi bahwa pesanan Anda telah tercatat, dan Anda <strong>wajib mengirimkan foto struk tersebut ke WhatsApp admin</strong> agar pesanan segera diproses.
                </div>

                {cartItems.length > 0 && (
                  <div className="space-y-2">
                    {/* Tombol Unduh Struk Semua */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedReceiptItems(cartItems);
                        setIsReceiptOpen(true);
                      }}
                      className="w-full flex items-center justify-center gap-2 border-2 border-primary/30 hover:border-primary bg-primary/5 hover:bg-primary/10 text-primary px-4 py-2.5 text-xs font-black rounded-2xl shadow-cartoon-sm transition-all active:scale-95"
                    >
                      <FileText className="h-4 w-4" />
                      Unduh Gambar Struk Pesanan
                    </button>

                    <a
                      href={buildWaLinkAll(cartItems, userAddress, selectedSizes, selectedColors)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => triggerAdminOrderNotif(cartItems, totalPrice)}
                      className="w-full cartoon-btn flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1db954] text-white px-4 py-3 text-sm font-black rounded-2xl shadow-cartoon-sm hover:scale-105 transition-all"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Pesan Semua via WhatsApp
                    </a>
                  </div>
                )}

                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                  {cartItems.map((item) => (
                    <a
                      key={item.id}
                      href={buildWaLink(item, userAddress, selectedSizes[item.id], selectedColors[item.id])}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-2 rounded-xl border border-border/80 hover:border-[#25D366] bg-secondary/50 hover:bg-[#25D366]/5 text-xs font-bold text-foreground transition-all group"
                    >
                      <span className="truncate max-w-[150px]">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-[#1a9949] flex items-center gap-1 shrink-0">
                        <MessageCircle className="h-3 w-3" /> Pesan →
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cetak Struk */}
      <ReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        items={selectedReceiptItems.map((it) => ({
          ...it,
          size: selectedSizes[it.id] || it.size || "M",
          color: selectedColors[it.id] || it.color || it.colors?.[0],
        }))}
        waNumber={WA_NUMBER}
      />
    </main>
  );
}
