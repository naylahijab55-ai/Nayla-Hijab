"use client";

import { useRef, useState, useEffect } from "react";
import { Image as ImageIcon, MessageCircle, X, AlertTriangle, Check, Loader2 } from "lucide-react";
import { useShippingFee } from "@/lib/shipping";
import { useActiveDiscount, applyDiscount } from "@/lib/discount";
import { getSavedAddress, type UserAddress as SavedAddress } from "@/lib/userAddress";

export interface ReceiptItem {
  id: string;
  name: string;
  brand?: string;
  price?: number;
  quantity?: number;
  size?: string;
  color?: string;
  colors?: string[];
}

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: ReceiptItem[];
  orderId?: string;
  waNumber?: string;
  customShippingFee?: number;
}

export default function ReceiptModal({
  isOpen,
  onClose,
  items,
  orderId = `NH-${Date.now().toString().slice(-6)}`,
  waNumber = "6282321863369",
  customShippingFee,
}: ReceiptModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [stockUpdated, setStockUpdated] = useState(false);
  const [savedAddr, setSavedAddr] = useState<SavedAddress | null>(null);
  const orderSubmittedRef = useRef(false);
  const { shippingFee: defaultShippingFee } = useShippingFee();
  const discount = useActiveDiscount();

  useEffect(() => {
    if (isOpen) {
      setSavedAddr(getSavedAddress());
      orderSubmittedRef.current = false;
      setStockUpdated(false);
    }
  }, [isOpen]);

  const shippingFee = customShippingFee !== undefined ? customShippingFee : defaultShippingFee;

  if (!isOpen) return null;

  const totalCount = items.reduce((sum, it) => sum + (it.quantity || 1), 0);
  const subtotalPrice = items.reduce(
    (sum, it) => sum + (it.price || 0) * (it.quantity || 1),
    0
  );
  const discountAmount =
    discount.active && discount.percent > 0 && subtotalPrice > 0
      ? subtotalPrice - applyDiscount(subtotalPrice, { ...discount, targetProductIds: [] })
      : 0;
  const finalSubtotal = Math.max(0, subtotalPrice - discountAmount);
  const grandTotal = subtotalPrice > 0 ? finalSubtotal + shippingFee : 0;

  const currentDate = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Generator file gambar PNG beresolusi tinggi menggunakan Canvas API asli (100% native)
  const handleDownloadImage = () => {
    try {
      setDownloading(true);

      // Otomatis kirim pesanan ke database & notifikasi admin saat struk diunduh
      if (!orderSubmittedRef.current && items.length > 0) {
        orderSubmittedRef.current = true;
        const addr = savedAddr || getSavedAddress();
        fetch("/api/orders/guest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            buyer_name: addr?.name || "Pembeli Nayla Hijab",
            buyer_phone: addr?.phone || "-",
            buyer_address: addr?.address || "Alamat belum diisi",
            buyer_email: addr?.email || "",
            shipping_fee: shippingFee,
            payment_method: "whatsapp",
            items: items.map((it) => ({
              item_id: it.id, // ID produk untuk pengurangan stok
              name: it.name,
              item_name: it.name,
              brand: it.brand || "",
              item_brand: it.brand || "",
              price: it.price || 0,
              quantity: it.quantity || 1,
            })),
          }),
        }).then(async (res) => {
          if (res.ok) {
            console.log("✅ Pesanan berhasil dibuat, stok otomatis berkurang");
            setStockUpdated(true);
            setTimeout(() => setStockUpdated(false), 3000);
          } else {
            console.error("❌ Gagal membuat pesanan:", await res.text());
            orderSubmittedRef.current = false;
          }
        }).catch((err) => {
          console.error("❌ Error saat submit order:", err);
          orderSubmittedRef.current = false;
        });
      }

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setDownloading(false);
        return;
      }

      // Ukuran Canvas (Rasio struk kasir yang sangat jernih 2x Retina)
      const scale = 2;
      const width = 420;
      
      // Hitung tinggi dinamis berdasarkan jumlah item
      const baseHeight = 390;
      const itemRowHeight = 44;
      const height = baseHeight + items.length * itemRowHeight;

      canvas.width = width * scale;
      canvas.height = height * scale;
      ctx.scale(scale, scale);

      // 1. Background Struk
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, width, height);

      // Border putus-putus elegan di tepi struk
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(12, 12, width - 24, height - 24);
      ctx.setLineDash([]); // Reset line dash

      let y = 42;

      // 2. Header Brand
      ctx.textAlign = "center";
      ctx.fillStyle = "#0F172A";
      ctx.font = "bold 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("NAYLA HIJAB", width / 2, y);

      y += 18;
      ctx.fillStyle = "#64748B";
      ctx.font = "11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("Koleksi Hijab Eksklusif Muslimah", width / 2, y);

      y += 16;
      ctx.font = "10px monospace";
      ctx.fillStyle = "#94A3B8";
      ctx.fillText(`WhatsApp Order: +${waNumber}`, width / 2, y);

      // Garis pemisah Header
      y += 16;
      ctx.strokeStyle = "#E2E8F0";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(width - 24, y);
      ctx.stroke();

      // No Pesanan & Tanggal
      y += 16;
      ctx.font = "10px monospace";
      ctx.fillStyle = "#64748B";
      ctx.textAlign = "left";
      ctx.fillText(`No: #${orderId}`, 24, y);
      ctx.textAlign = "right";
      ctx.fillText(currentDate, width - 24, y);

      // Garis pemisah kolom item
      y += 12;
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(width - 24, y);
      ctx.stroke();

      // Header Kolom Tabel
      y += 16;
      ctx.font = "bold 10px monospace";
      ctx.fillStyle = "#475569";
      ctx.textAlign = "left";
      ctx.fillText("ITEM", 24, y);
      ctx.textAlign = "right";
      ctx.fillText("HARGA", width - 24, y);

      // 3. Daftar Item
      items.forEach((item) => {
        y += 20;
        const qty = item.quantity || 1;
        const price = item.price || 0;
        const subtotal = price * qty;

        // Nama Produk
        ctx.font = "bold 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillStyle = "#0F172A";
        ctx.textAlign = "left";
        
        let displayName = item.name;
        if (displayName.length > 28) {
          displayName = displayName.substring(0, 26) + "...";
        }
        ctx.fillText(displayName, 24, y);

        // Subtotal Harga
        ctx.textAlign = "right";
        ctx.font = "bold 11px monospace";
        ctx.fillText(
          price > 0 ? `Rp ${subtotal.toLocaleString("id-ID")}` : "Toko",
          width - 24,
          y
        );

        // Qty & Brand Info
        y += 14;
        ctx.textAlign = "left";
        ctx.font = "10px monospace";
        ctx.fillStyle = "#94A3B8";
        const brandText = item.brand ? `${item.brand} • ` : "";
        const sizeText = item.size ? `Ukuran: ${item.size} • ` : "";
        const colorText = item.color ? `Warna: ${item.color} • ` : "";
        const qtyText = qty > 1 ? `${qty} x Rp ${price.toLocaleString("id-ID")}` : "Qty: 1";
        ctx.fillText(`${brandText}${sizeText}${colorText}${qtyText}`, 24, y);
      });

      // Garis Pemisah Subtotal & Ongkir
      y += 14;
      ctx.strokeStyle = "#CBD5E1";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(width - 24, y);
      ctx.stroke();

      // 4. Ringkasan Subtotal, Ongkir Kurir & Grand Total
      y += 18;
      ctx.setLineDash([]);
      ctx.font = "11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#475569";
      ctx.textAlign = "left";
      ctx.fillText(`Subtotal (${totalCount} item)`, 24, y);
      ctx.textAlign = "right";
      ctx.font = "bold 11px monospace";
      ctx.fillText(
        subtotalPrice > 0 ? `Rp ${subtotalPrice.toLocaleString("id-ID")}` : "Sesuai Toko",
        width - 24,
        y
      );

      // Biaya Ongkir Kurir
      if (discountAmount > 0) {
        y += 18;
        ctx.textAlign = "left";
        ctx.fillStyle = "#dc2626";
        ctx.font = "bold 11px monospace";
        ctx.fillText(`Promo ${discount.name || "Diskon"} (-${discount.percent}%)`, 24, y);
        ctx.textAlign = "right";
        ctx.fillText(`- Rp ${discountAmount.toLocaleString("id-ID")}`, width - 24, y);
        ctx.fillStyle = "#4b5563";
        ctx.font = "11px monospace";
      }

      y += 18;
      ctx.textAlign = "left";
      ctx.fillText("Ongkos Kirim Kurir", 24, y);
      ctx.textAlign = "right";
      ctx.font = "bold 11px monospace";
      ctx.fillText(`Rp ${shippingFee.toLocaleString("id-ID")}`, width - 24, y);

      // Total Keseluruhan
      y += 22;
      ctx.font = "bold 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#0F172A";
      ctx.textAlign = "left";
      ctx.fillText("TOTAL PEMBAYARAN", 24, y);
      
      ctx.textAlign = "right";
      ctx.font = "bold 14px monospace";
      ctx.fillStyle = "#d97706"; // Warna gold/amber Nayla
      ctx.fillText(
        grandTotal > 0 ? `Rp ${grandTotal.toLocaleString("id-ID")}` : "Sesuai Toko",
        width - 24,
        y
      );

      // Garis Penutup
      y += 16;
      ctx.strokeStyle = "#E2E8F0";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(width - 24, y);
      ctx.stroke();

      // 5. Footer Struk
      y += 18;
      ctx.textAlign = "center";
      ctx.font = "bold 9px monospace";
      ctx.fillStyle = "#0F172A";
      ctx.fillText("*** BUKTI PEMESANAN RESMI ***", width / 2, y);

      y += 14;
      ctx.font = "9px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#64748B";
      ctx.fillText("Kirimkan bukti struk ini ke WhatsApp admin", width / 2, y);

      y += 14;
      ctx.fillStyle = "#94A3B8";
      ctx.font = "italic 9px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("Terima kasih telah berbelanja di Nayla Hijab ❤️", width / 2, y);

      // Download sebagai file PNG
      const imageUri = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.download = `Struk-NaylaHijab-${orderId}.png`;
      downloadLink.href = imageUri;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);

      setDownloading(false);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (err) {
      console.error("Gagal generate gambar struk:", err);
      setDownloading(false);
    }
  };

  const buildWaWithReceiptLink = () => {
    const listText = items
      .map(
        (it) =>
          `- ${it.name}${it.brand ? ` (${it.brand})` : ""}${
            it.price ? ` @Rp ${it.price.toLocaleString("id-ID")}` : ""
          }${it.quantity && it.quantity > 1 ? ` x${it.quantity}` : ""}`
      )
      .join("\n");

    const message = encodeURIComponent(
      `Halo Nayla Hijab!\n\n` +
      `Saya sudah mengunduh Gambar Struk Pesanan Resmi dengan nomor: *#${orderId}*.\n\n` +
      `📋 *Rincian Pesanan:*\n${listText}\n\n` +
      `📦 *Subtotal:* ${subtotalPrice > 0 ? `Rp ${subtotalPrice.toLocaleString("id-ID")}` : "Sesuai Toko"}\n` +
      `🚚 *Ongkos Kirim Kurir:* Rp ${shippingFee.toLocaleString("id-ID")}\n` +
      `💰 *Total Pembayaran:* ${
        grandTotal > 0 ? `Rp ${grandTotal.toLocaleString("id-ID")}` : "Sesuai Toko"
      }\n\n` +
      `⚠️ *Catatan:* Saya melampirkan file gambar struk pesanan ini ke chat untuk validasi stok & alamat pengiriman.\n\n` +
      `Mohon segera diproses ya kak. Terima kasih! 🙏✨`
    );

    return `https://wa.me/${waNumber}?text=${message}`;
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md">
      {/* Container Modal - Pas di tengah layar tanpa overflow luar */}
      <div className="relative w-full max-w-sm sm:max-w-md bg-white rounded-3xl shadow-2xl border border-border/80 overflow-hidden flex flex-col max-h-[92vh] sm:max-h-[88vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header Modal Ringkas */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-amber-50/70 shrink-0">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white font-black text-xs">
              🧾
            </span>
            <div className="leading-tight">
              <h2 className="text-xs sm:text-sm font-black font-nunito text-foreground">
                Struk Pemesanan Resmi
              </h2>
              <p className="text-[10px] font-semibold text-foreground/50">
                Nayla Hijab Official
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-black/5 text-foreground/60 hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Kotak Catatan Wajib Kirim Struk ke WA - Compact & Ringkas */}
        <div className="mx-3.5 mt-2.5 p-2 sm:p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-950 flex items-center gap-2 shrink-0">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <p className="text-[10px] sm:text-[11px] leading-tight font-medium text-amber-900">
            <strong>Wajib:</strong> Klik <strong>Unduh Gambar Struk</strong> & kirimkan file fotonya ke WhatsApp admin untuk konfirmasi.
          </p>
        </div>

        {/* Notifikasi Stok Berhasil Dikurangi */}
        {stockUpdated && (
          <div className="mx-3.5 mt-2 p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-950 flex items-center gap-2 shrink-0 animate-in fade-in slide-in-from-top-2 duration-300">
            <Check className="h-4 w-4 text-emerald-600 shrink-0" />
            <p className="text-[10px] sm:text-[11px] leading-tight font-medium text-emerald-900">
              <strong>Berhasil!</strong> Stok produk telah berkurang sesuai pesanan Anda.
            </p>
          </div>
        )}

        {/* Tampilan Struk Fisik yang Compact */}
        <div className="p-3 sm:p-3.5 overflow-y-auto flex-1">
          <div className="border-2 border-dashed border-gray-300 rounded-xl p-3 sm:p-4 bg-[#fafafa] font-mono text-[11px] text-gray-800 space-y-2.5 shadow-xs">
            {/* Header Struk */}
            <div className="text-center space-y-0.5 border-b border-dashed border-gray-300 pb-2.5">
              <h3 className="text-sm sm:text-base font-black tracking-wider text-black font-nunito leading-tight">
                NAYLA HIJAB
              </h3>
              <p className="text-[9px] text-gray-500 font-sans">
                Koleksi Hijab Eksklusif Muslimah
              </p>
              <div className="pt-1 flex justify-between text-[9px] text-gray-500 font-sans border-t border-gray-200 mt-1">
                <span>No: #{orderId}</span>
                <span>{currentDate}</span>
              </div>
            </div>

            {/* Info Penerima & Alamat Pengiriman */}
            {savedAddr && (
              <div className="border-b border-dashed border-gray-300 pb-2 text-[10px] font-sans text-gray-700 space-y-0.5">
                <p><strong className="text-gray-900">Penerima:</strong> {savedAddr.name}</p>
                {savedAddr.phone && (
                  <p><strong className="text-gray-900">No. WA:</strong> {savedAddr.phone}</p>
                )}
                <p className="leading-snug"><strong className="text-gray-900">Alamat:</strong> {savedAddr.address}</p>
              </div>
            )}

            {/* List Item Struk */}
            <div className="space-y-1.5 border-b border-dashed border-gray-300 pb-2.5 max-h-32 overflow-y-auto pr-1">
              <div className="flex justify-between font-bold text-gray-500 pb-0.5 text-[10px]">
                <span>ITEM</span>
                <span>HARGA</span>
              </div>
              {items.map((item, idx) => {
                const qty = item.quantity || 1;
                const price = item.price || 0;
                const subtotal = price * qty;
                return (
                  <div key={item.id || idx} className="space-y-0.5">
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-semibold text-black leading-tight truncate max-w-[190px] sm:max-w-[220px]">
                        {item.name}
                      </span>
                      <span className="shrink-0 font-bold">
                        {price > 0 ? `Rp ${subtotal.toLocaleString("id-ID")}` : "Toko"}
                      </span>
                    </div>
                    <div className="flex justify-between text-[9px] text-gray-500 font-sans">
                      <span>
                        {item.brand ? `${item.brand} • ` : ""}
                        {item.size ? `Ukuran: ${item.size} • ` : ""}
                        {item.color ? `Warna: ${item.color} • ` : ""}
                        {qty > 1 ? `${qty} x Rp ${price.toLocaleString("id-ID")}` : "Qty: 1"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Subtotal, Ongkir Kurir & Grand Total */}
            <div className="space-y-1 border-b border-dashed border-gray-300 pb-2 text-[10px]">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal ({totalCount} item)</span>
                <span className="font-bold">
                  {subtotalPrice > 0 ? `Rp ${subtotalPrice.toLocaleString("id-ID")}` : "Sesuai Toko"}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-red-600 font-bold">
                  <span>🏷️ {discount.name || "Promo"} (-{discount.percent}%)</span>
                  <span>- Rp {discountAmount.toLocaleString("id-ID")}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <span>Ongkos Kirim Kurir</span>
                <span className="font-bold text-black">
                  Rp {shippingFee.toLocaleString("id-ID")}
                </span>
              </div>
              <div className="flex justify-between text-xs font-black text-black pt-1 border-t border-gray-200">
                <span>TOTAL PEMBAYARAN</span>
                <span className="text-primary font-black">
                  {grandTotal > 0 ? `Rp ${grandTotal.toLocaleString("id-ID")}` : "Sesuai Toko"}
                </span>
              </div>
            </div>

            {/* Catatan Konfirmasi Struk */}
            <div className="text-center pt-1 space-y-0.5 text-[9px] text-gray-500 font-sans leading-tight">
              <p className="font-bold text-black uppercase tracking-wider">
                *** BUKTI PEMESANAN RESMI ***
              </p>
              <p className="italic text-gray-400">
                Terima kasih telah berbelanja di Nayla Hijab ❤️
              </p>
            </div>
          </div>
        </div>

        {/* Footer Tombol Aksi - Unduh Gambar & Kirim ke WhatsApp */}
        <div className="p-3 border-t border-border bg-gray-50 flex items-center gap-2 shrink-0">
          <button
            onClick={handleDownloadImage}
            disabled={downloading}
            type="button"
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-gray-800 text-[11px] font-bold shadow-xs transition-all active:scale-95 disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 className="h-3.5 w-3.5 text-gray-600 animate-spin" />
            ) : downloadSuccess ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <ImageIcon className="h-3.5 w-3.5 text-gray-600" />
            )}
            <span>{downloadSuccess ? "Tersimpan!" : "Unduh Gambar Struk"}</span>
          </button>

          <a
            href={buildWaWithReceiptLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-xl bg-[#25D366] hover:bg-[#1db954] text-white text-[11px] font-black shadow-cartoon-sm transition-all hover:scale-105 active:scale-95"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Kirim ke WhatsApp</span>
          </a>
        </div>

      </div>
    </div>
  );
}
