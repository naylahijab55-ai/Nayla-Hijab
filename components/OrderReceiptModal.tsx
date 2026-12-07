"use client";

/**
 * components/OrderReceiptModal.tsx
 * Modal struk untuk pesanan yang sudah tersimpan di database (Order object).
 * Berbeda dengan ReceiptModal yang untuk cart localStorage.
 */

import { useRef, useState } from "react";
import { X, Image as ImageIcon, MessageCircle, Check, Loader2, Printer } from "lucide-react";
import type { Order } from "@/lib/orders";
import { formatCurrency, PAYMENT_LABELS } from "@/lib/orders";

interface OrderReceiptModalProps {
  order: Order & { order_items?: any[] };
  onClose: () => void;
}

const WA_NUMBER = "6282321863369";

export default function OrderReceiptModal({ order, onClose }: OrderReceiptModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const items = order.order_items ?? [];
  const currentDate = new Date(order.created_at).toLocaleDateString("id-ID", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });

  const handleDownloadImage = () => {
    try {
      setDownloading(true);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) { setDownloading(false); return; }

      const scale = 2;
      const width = 420;
      const baseHeight = 420;
      const itemRowHeight = 44;
      const height = baseHeight + items.length * itemRowHeight;

      canvas.width = width * scale;
      canvas.height = height * scale;
      ctx.scale(scale, scale);

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(12, 12, width - 24, height - 24);
      ctx.setLineDash([]);

      let y = 42;

      ctx.textAlign = "center";
      ctx.fillStyle = "#0F172A";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("NAYLA HIJAB", width / 2, y);
      y += 18;
      ctx.fillStyle = "#64748B";
      ctx.font = "11px sans-serif";
      ctx.fillText("Koleksi Hijab Eksklusif Muslimah", width / 2, y);
      y += 14;
      ctx.font = "10px monospace";
      ctx.fillStyle = "#94A3B8";
      ctx.fillText(`WA: +${WA_NUMBER}`, width / 2, y);

      y += 16;
      ctx.strokeStyle = "#E2E8F0";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(width - 24, y); ctx.stroke();

      y += 16;
      ctx.font = "10px monospace";
      ctx.fillStyle = "#64748B";
      ctx.textAlign = "left";
      ctx.fillText(`No: #${order.order_number}`, 24, y);
      ctx.textAlign = "right";
      ctx.fillText(currentDate, width - 24, y);

      y += 12;
      ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(width - 24, y); ctx.stroke();

      y += 16;
      ctx.font = "bold 10px monospace";
      ctx.fillStyle = "#475569";
      ctx.textAlign = "left"; ctx.fillText("PRODUK", 24, y);
      ctx.textAlign = "right"; ctx.fillText("HARGA", width - 24, y);

      items.forEach((item: any) => {
        y += 20;
        const qty = item.quantity || 1;
        const price = Number(item.price) || 0;
        const subtotal = price * qty;

        ctx.font = "bold 11px sans-serif";
        ctx.fillStyle = "#0F172A";
        ctx.textAlign = "left";
        let name = item.item_name || "";
        if (name.length > 28) name = name.slice(0, 26) + "…";
        ctx.fillText(name, 24, y);
        ctx.textAlign = "right";
        ctx.font = "bold 11px monospace";
        ctx.fillText(price > 0 ? `Rp ${subtotal.toLocaleString("id-ID")}` : "—", width - 24, y);

        y += 14;
        ctx.textAlign = "left";
        ctx.font = "10px monospace";
        ctx.fillStyle = "#94A3B8";
        const info = [item.item_brand, item.variant_name, qty > 1 ? `${qty}×` : ""].filter(Boolean).join(" · ");
        ctx.fillText(info || "Qty: 1", 24, y);
      });

      y += 14;
      ctx.strokeStyle = "#CBD5E1"; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(width - 24, y); ctx.stroke();

      y += 18; ctx.setLineDash([]);
      ctx.font = "11px sans-serif"; ctx.fillStyle = "#475569";
      ctx.textAlign = "left"; ctx.fillText(`Subtotal`, 24, y);
      ctx.textAlign = "right"; ctx.font = "bold 11px monospace";
      ctx.fillText(formatCurrency(order.subtotal), width - 24, y);

      y += 18;
      ctx.textAlign = "left"; ctx.font = "11px sans-serif"; ctx.fillStyle = "#475569";
      ctx.fillText("Ongkos Kirim", 24, y);
      ctx.textAlign = "right"; ctx.font = "bold 11px monospace";
      ctx.fillText(formatCurrency(order.shipping_fee), width - 24, y);

      y += 22;
      ctx.font = "bold 13px sans-serif"; ctx.fillStyle = "#0F172A";
      ctx.textAlign = "left"; ctx.fillText("TOTAL PEMBAYARAN", 24, y);
      ctx.textAlign = "right"; ctx.font = "bold 14px monospace";
      ctx.fillStyle = "#d97706";
      ctx.fillText(formatCurrency(order.total), width - 24, y);

      y += 14;
      ctx.textAlign = "left"; ctx.font = "10px sans-serif"; ctx.fillStyle = "#64748B";
      ctx.fillText(`Metode: ${PAYMENT_LABELS[order.payment_method as keyof typeof PAYMENT_LABELS] || order.payment_method}`, 24, y);

      y += 20;
      ctx.strokeStyle = "#E2E8F0"; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(width - 24, y); ctx.stroke();

      y += 18;
      ctx.textAlign = "center"; ctx.font = "bold 9px monospace"; ctx.fillStyle = "#0F172A";
      ctx.fillText("*** BUKTI PESANAN RESMI ***", width / 2, y);
      y += 14;
      ctx.font = "9px sans-serif"; ctx.fillStyle = "#64748B";
      ctx.fillText("Simpan struk ini sebagai bukti pesanan Anda.", width / 2, y);
      y += 14;
      ctx.font = "italic 9px sans-serif"; ctx.fillStyle = "#94A3B8";
      ctx.fillText("Terima kasih sudah berbelanja di Nayla Hijab ❤️", width / 2, y);

      const uri = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.download = `Struk-NaylaHijab-${order.order_number}.png`;
      a.href = uri;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setDownloading(false);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (err) {
      console.error("Gagal generate struk:", err);
      setDownloading(false);
    }
  };

  const buildWaMessage = () => {
    const list = items
      .map((it: any) =>
        `- ${it.item_name}${it.variant_name ? ` (${it.variant_name})` : ""} × ${it.quantity}`
      )
      .join("\n");
    return encodeURIComponent(
      `Halo Nayla Hijab! Saya melampirkan struk pesanan berikut:\n\n` +
      `No. Pesanan: #${order.order_number}\n` +
      `${list}\n\n` +
      `Total: ${formatCurrency(order.total)}\n` +
      `Metode: ${PAYMENT_LABELS[order.payment_method as keyof typeof PAYMENT_LABELS] || order.payment_method}\n\n` +
      `Mohon segera diproses. Terima kasih! 🙏`
    );
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md">
      <div className="relative w-full max-w-sm sm:max-w-md bg-white rounded-3xl shadow-2xl border border-border/80 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-amber-50/70 shrink-0">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white font-black text-xs">🧾</span>
            <div>
              <h2 className="text-xs sm:text-sm font-black font-nunito">Struk Pesanan</h2>
              <p className="text-[10px] text-foreground/50">#{order.order_number}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-black/5 text-foreground/60 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3 overflow-y-auto flex-1">
          <div className="border-2 border-dashed border-gray-300 rounded-xl p-3 sm:p-4 bg-[#fafafa] font-mono text-[11px] text-gray-800 space-y-2.5">
            <div className="text-center space-y-0.5 border-b border-dashed border-gray-300 pb-2.5">
              <h3 className="text-sm font-black tracking-wider text-black font-nunito">NAYLA HIJAB</h3>
              <p className="text-[9px] text-gray-500 font-sans">Koleksi Hijab Eksklusif Muslimah</p>
              <div className="flex justify-between text-[9px] text-gray-500 font-sans border-t border-gray-200 mt-1 pt-1">
                <span>#{order.order_number}</span>
                <span>{currentDate}</span>
              </div>
            </div>

            <div className="space-y-1.5 border-b border-dashed border-gray-300 pb-2.5 max-h-32 overflow-y-auto">
              {items.map((item: any, i: number) => (
                <div key={item.id || i} className="space-y-0.5">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-black truncate max-w-[180px]">{item.item_name}</span>
                    <span className="shrink-0 font-bold">
                      {item.price > 0 ? `Rp ${(Number(item.price) * item.quantity).toLocaleString("id-ID")}` : "—"}
                    </span>
                  </div>
                  <div className="flex gap-1 text-[9px] text-gray-500 font-sans">
                    {item.variant_name && <span className="bg-primary/10 text-primary px-1 rounded">{item.variant_name}</span>}
                    <span>× {item.quantity}</span>
                    {item.item_brand && <span>· {item.item_brand}</span>}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1 border-b border-dashed border-gray-300 pb-2 text-[10px]">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span><span className="font-bold">{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Ongkos Kirim</span><span className="font-bold">{formatCurrency(order.shipping_fee)}</span>
              </div>
              <div className="flex justify-between text-xs font-black text-black pt-1 border-t border-gray-200">
                <span>TOTAL</span>
                <span className="text-primary">{formatCurrency(order.total)}</span>
              </div>
              <div className="text-[9px] text-gray-500 font-sans">
                {PAYMENT_LABELS[order.payment_method as keyof typeof PAYMENT_LABELS] || order.payment_method}
              </div>
            </div>

            <div className="text-center pt-1 space-y-0.5 text-[9px] text-gray-500 font-sans">
              <p className="font-bold text-black uppercase tracking-wider">*** BUKTI PESANAN RESMI ***</p>
              <p className="italic text-gray-400">Terima kasih sudah berbelanja di Nayla Hijab ❤️</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-border bg-gray-50 flex gap-2 shrink-0">
          <button
            onClick={handleDownloadImage}
            disabled={downloading}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-gray-800 text-[11px] font-bold transition-all active:scale-95 disabled:opacity-60"
          >
            {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> :
             downloadSuccess ? <Check className="h-3.5 w-3.5 text-emerald-600" /> :
             <ImageIcon className="h-3.5 w-3.5" />}
            {downloadSuccess ? "Tersimpan!" : "Unduh Struk"}
          </button>
          <a
            href={`https://wa.me/${WA_NUMBER}?text=${buildWaMessage()}`}
            target="_blank" rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#1db954] text-white text-[11px] font-black transition-all hover:scale-105 active:scale-95"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Kirim ke WA
          </a>
        </div>
      </div>
    </div>
  );
}
