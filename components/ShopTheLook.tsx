"use client";

import { useState, useEffect } from "react";
import { MessageCircle, ShoppingBag, Printer, AlertTriangle } from "lucide-react";
import { OutfitItem } from "./OutfitCard";
import { addToCart } from "@/lib/cart";
import { notifyCartToast } from "./CartToast";
import ReceiptModal, { ReceiptItem } from "./ReceiptModal";
import AddressInput from "./AddressInput";
import { useShippingFee } from "@/lib/shipping";
import { useActiveDiscount, applyDiscount, isDiscountApplicable } from "@/lib/discount";
import { UserAddress, getSavedAddress, formatAddressForWA } from "@/lib/userAddress";

const WA_NUMBER = "6282321863369";

interface ShopTheLookProps {
  imageUrl: string;
  items: OutfitItem[];
  outfitId?: string;
}

function buildWaLink(item: OutfitItem, addr?: UserAddress | null, selectedSize?: string, selectedColor?: string): string {
  const addrBlock = addr ? `\n\n📍 *Alamat Pengiriman:*\n${formatAddressForWA(addr)}` : "";
  const sizeText = selectedSize ? `\nUkuran: ${selectedSize}` : "";
  const colorText = selectedColor ? `\nWarna: ${selectedColor}` : "";
  const text = encodeURIComponent(
    `Halo Nayla Hijab! Saya ingin memesan produk berikut:\n\n` +
    `Produk: ${item.name}` +
    (item.brand ? `\nBrand: ${item.brand}` : "") +
    (item.price ? `\nHarga: Rp ${item.price.toLocaleString("id-ID")}` : "") +
    sizeText +
    colorText +
    addrBlock +
    `\n\nMohon dikonfirmasi ketersediaan dan segera diproses. Terima kasih 😊`
  );
  return `https://wa.me/${WA_NUMBER}?text=${text}`;
}

function buildWaLinkMultiple(items: OutfitItem[], addr?: UserAddress | null, selectedSizes?: Record<string, string>, selectedColors?: Record<string, string>): string {
  const list = items
    .map(
      (it, i) =>
        `${i + 1}. ${it.name}` +
        (it.brand ? ` (${it.brand})` : "") +
        (it.price ? ` - Rp ${it.price.toLocaleString("id-ID")}` : "") +
        (selectedSizes?.[it.id] ? ` [Ukuran: ${selectedSizes[it.id]}]` : "") +
        (selectedColors?.[it.id] ? ` [Warna: ${selectedColors[it.id]}]` : "")
    )
    .join("\n");
  const addrBlock = addr ? `\n\n📍 *Alamat Pengiriman:*\n${formatAddressForWA(addr)}` : "";
  const text = encodeURIComponent(
    `Halo Nayla Hijab! Saya ingin memesan beberapa produk berikut:\n\n${list}` +
    addrBlock +
    `\n\nMohon informasi ketersediaan dan segera diproses. Terima kasih 😊`
  );
  return `https://wa.me/${WA_NUMBER}?text=${text}`;
}

export default function ShopTheLook({
  imageUrl,
  items,
  outfitId,
}: ShopTheLookProps) {
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const { shippingFee } = useShippingFee();
  const discount = useActiveDiscount();
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [selectedReceiptItems, setSelectedReceiptItems] = useState<ReceiptItem[]>([]);
  const [userAddress, setUserAddress] = useState<UserAddress | null>(() =>
    typeof window !== "undefined" ? getSavedAddress() : null
  );

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      {/* Image with interactive hotspot pins */}
      <div className="relative aspect-[3/4] w-full rounded-2xl border border-border bg-muted">
        {/* Gambar diklip sendiri agar tooltip hotspot tidak ikut terpotong di layer atas */}
        <div className="absolute inset-0 overflow-hidden rounded-2xl">
          <img
            src={imageUrl}
            alt="Tampilan Koleksi Hijab"
            className="h-full w-full object-cover"
          />
        </div>

        {items.map((item) => {
          if (item.x === undefined || item.y === undefined) return null;
          const isSelected = activeItemId === item.id;
          return (
            <div
              key={item.id}
              style={{ left: `${item.x}%`, top: `${item.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 transform cursor-pointer"
              onClick={() => setActiveItemId(isSelected ? null : item.id)}
            >
              <div className="relative flex items-center justify-center">
                <span className="absolute inline-flex h-8 w-8 sm:h-7 sm:w-7 animate-ping rounded-full bg-primary/40 opacity-75" />
                <button
                  className={`relative flex h-7 w-7 sm:h-6 sm:w-6 items-center justify-center rounded-full text-xs font-bold shadow-cartoon-sm transition-transform ${isSelected
                      ? "scale-125 bg-primary text-primary-foreground"
                      : "bg-background/90 text-foreground hover:scale-110"
                    }`}
                  title={item.name}
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Product List Breakdown */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-border pb-3 gap-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold tracking-tight">Belanja Produk Ini</h2>
          </div>

          {/* Tombol Cetak Struk Semua & Pesan Semua via WhatsApp */}
          {items.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedReceiptItems(
                    items.map((it) => ({ 
                      ...it, 
                      size: selectedSizes[it.id] || "M",
                      color: selectedColors[it.id] || it.colors?.[0]
                    }))
                  );
                  setIsReceiptOpen(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-full shadow-cartoon-sm transition-all active:scale-95"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Unduh Struk</span>
              </button>

              <a
                href={buildWaLinkMultiple(items, userAddress, selectedSizes, selectedColors)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  // Kirim notif + alamat ke admin saat klik Pesan Semua
                  if (typeof fetch !== "undefined") {
                    const itemNames = items.slice(0, 2).map((it) => it.name).join(", ");
                    const extra = items.length > 2 ? ` +${items.length - 2} lagi` : "";
                    fetch("/api/admin/notify-order", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        items: itemNames + extra,
                        buyerName: userAddress?.name,
                        address: userAddress
                          ? `${userAddress.name}${userAddress.phone ? ` (${userAddress.phone})` : ""} — ${userAddress.address}`
                          : undefined,
                      }),
                    }).catch(() => {});
                  }
                }}
                className="cartoon-btn inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-black text-white shadow-cartoon-sm transition-all hover:scale-105 bg-[#25D366] hover:bg-[#1db954]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Pesan Semua via WA</span>
              </a>
            </div>
          )}
        </div>

        {/* Catatan Wajib Cetak/Unduh Struk Sebelum Pesan ke WhatsApp */}
        <div className="p-3 sm:p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-950 flex items-start gap-2.5 shadow-xs">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-0.5">
            <p className="font-black text-amber-950">
              📌 Catatan Pemesanan:
            </p>
            <p className="text-amber-900/90 leading-relaxed font-medium">
              Wajib klik tombol <strong>"Unduh Struk"</strong> terlebih dahulu sebelum mengklik <strong>Pesan via WhatsApp</strong>. 
              Kirimkan file gambar struk tersebut ke WhatsApp admin agar pesanan dan stok Anda segera divalidasi.
            </p>
          </div>
        </div>

        {/* Input Alamat Pengiriman */}
        <AddressInput onChange={setUserAddress} />

        {/* Info Ongkos Kirim Kurir */}
        <div className="flex items-center justify-between rounded-2xl border border-border bg-white/70 px-4 py-2.5 text-xs">
          <span className="font-bold text-foreground/70">🚚 Ongkos Kirim Kurir</span>
          <span className="font-black text-primary">
            Rp {shippingFee.toLocaleString("id-ID")}
          </span>
        </div>

        <div className="space-y-3">
          {items.map((item) => {
            // Evaluasi stok: jika tertera angka di stock atau affiliate_url
            const rawStock = item.stock ?? (item.affiliate_url && /^\d+$/.test(item.affiliate_url) ? parseInt(item.affiliate_url, 10) : undefined);
            // Validasi: jika stok <= 1 atau kosong, maka dianggap stok habis
            const isOutOfStock = rawStock !== undefined && rawStock <= 1;

            return (
              <div
                key={item.id}
                onMouseEnter={() => setActiveItemId(item.id)}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 sm:p-5 transition-all duration-300 overflow-hidden ${activeItemId === item.id
                    ? "border-primary bg-primary/5 shadow-cartoon-sm"
                    : "border-border bg-white/70 hover:border-primary/40 backdrop-blur-md"
                  }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-bold text-base text-foreground font-nunito">{item.name}</p>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full border bg-[#25D366]/10 text-[#1a9949] border-[#25D366]/30">
                      WhatsApp
                    </span>

                    {/* Badge Sisa Stok */}
                    {rawStock !== undefined && (
                      <span
                        className={`whitespace-nowrap shrink-0 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                          isOutOfStock
                            ? "bg-red-50 text-red-600 border-red-300 animate-pulse"
                            : "bg-amber-50 text-amber-700 border-amber-300"
                        }`}
                      >
                        {isOutOfStock ? "Stok Habis" : `Sisa Stok: ${rawStock} pcs`}
                      </span>
                    )}
                  </div>
                  {item.brand && (
                    <p className="text-xs font-medium text-foreground/60 mt-0.5">Brand: {item.brand}</p>
                  )}
                  {/* Pilihan Ukuran S, M, L, XL */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span className="text-[10px] font-black text-foreground/50 uppercase">Ukuran:</span>
                    {["S", "M", "L", "XL"].map((sz) => {
                      const chosen = (selectedSizes[item.id] || "M") === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSelectedSizes((prev) => ({ ...prev, [item.id]: sz }))}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-black border transition-all ${
                            chosen
                              ? "bg-primary text-white border-primary shadow-xs"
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
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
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
                        };
                        const bgColor = colorMap[color] || "#CCCCCC";
                        
                        return (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setSelectedColors((prev) => ({ ...prev, [item.id]: color }))}
                            className={`px-2.5 py-1 rounded-lg text-[9px] font-bold border transition-all flex items-center gap-1.5 ${
                              chosen
                                ? "bg-primary/20 text-primary border-primary shadow-xs"
                                : "bg-white text-foreground/70 border-border hover:bg-secondary"
                            }`}
                            title={color}
                          >
                            <div
                              className="w-3 h-3 rounded-full border border-black/20"
                              style={{ backgroundColor: bgColor }}
                            />
                            {color}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {item.price && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      {isDiscountApplicable(discount, outfitId) ? (
                        <>
                          <p className="text-xs font-bold text-foreground/40 line-through">
                            Rp {item.price.toLocaleString("id-ID")}
                          </p>
                          <p className="font-black text-sm text-primary">
                            Rp {applyDiscount(item.price, discount, outfitId).toLocaleString("id-ID")}
                          </p>
                          <span className="rounded-full bg-red-500 text-white px-2 py-0.5 text-[10px] font-black uppercase">
                            🏷️ {discount.name ? `${discount.name} ` : "PROMO "}-{discount.percent}%
                          </span>
                        </>
                      ) : (
                        <p className="font-black text-sm text-primary">
                          Rp {item.price.toLocaleString("id-ID")}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 self-end sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedReceiptItems([
                        { 
                          ...item, 
                          size: selectedSizes[item.id] || "M",
                          color: selectedColors[item.id] || item.colors?.[0]
                        },
                      ]);
                      setIsReceiptOpen(true);
                    }}
                    className="inline-flex items-center justify-center p-2.5 rounded-full border border-border bg-white hover:bg-gray-50 text-gray-700 shadow-cartoon-sm transition-all active:scale-95"
                    title="Cetak Struk Produk"
                  >
                    <Printer className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => {
                      if (isOutOfStock) return;
                      addToCart({
                        id: item.id,
                        name: item.name,
                        brand: item.brand,
                        price: item.price,
                        affiliate_url: buildWaLink(item),
                        outfitId,
                        outfitImage: imageUrl,
                        colors: item.colors,
                      });
                      notifyCartToast("added", item.name);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-black shadow-cartoon-sm transition-all ${
                      isOutOfStock
                        ? "bg-gray-200 text-gray-400 border border-gray-300 cursor-not-allowed opacity-60"
                        : "text-foreground bg-secondary hover:bg-secondary/80 border border-border active:scale-95"
                    }`}
                    title={isOutOfStock ? "Stok barang ini sudah habis" : "Tambah ke Keranjang"}
                  >
                    <ShoppingBag className="h-3.5 w-3.5 text-primary" />
                    <span className="hidden xs:inline">+ Keranjang</span>
                  </button>

                  {isOutOfStock ? (
                    <span className="inline-flex items-center justify-center px-4 sm:px-5 py-2.5 text-xs font-black text-white rounded-full bg-red-500/80 cursor-not-allowed shadow-cartoon-sm">
                      Stok Habis
                    </span>
                  ) : (
                    <a
                      href={buildWaLink(item, userAddress, selectedSizes[item.id], selectedColors[item.id])}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        fetch("/api/admin/notify-order", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            items: item.name,
                            buyerName: userAddress?.name,
                            address: userAddress
                              ? `${userAddress.name}${userAddress.phone ? ` (${userAddress.phone})` : ""} — ${userAddress.address}`
                              : undefined,
                          }),
                        }).catch(() => {});
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full px-4 sm:px-5 py-2.5 text-xs font-black text-white shadow-cartoon-sm hover:opacity-90 transition-all active:scale-95 bg-[#25D366] hover:bg-[#1db954]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Pesan via WA
                    </a>
                  )}
                </div>
              </div>
            );
          })}

          {items.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border bg-white/30 p-8 text-center text-xs font-bold text-foreground/50">
              Belum ada produk yang ditautkan untuk koleksi hijab ini.
            </div>
          )}
        </div>
      </div>

      {/* Modal Cetak Struk */}
      <ReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        items={selectedReceiptItems}
        waNumber={WA_NUMBER}
      />
    </div>
  );
}
