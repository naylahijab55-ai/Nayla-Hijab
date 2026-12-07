"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Package, Printer, ChevronRight, ShoppingBag,
  Loader2, RefreshCw, Star, CheckCircle2,
} from "lucide-react";
import {
  Order, OrderStatus, STATUS_LABELS, STATUS_ICONS,
  formatCurrency, formatOrderDate,
} from "@/lib/orders";
import OrderReceiptModal from "@/components/OrderReceiptModal";

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending:   "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  packing:   "bg-purple-50 text-purple-700 border-purple-200",
  shipping:  "bg-cyan-50 text-cyan-700 border-cyan-200",
  delivered: "bg-green-50 text-green-700 border-green-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [receiptOrder, setReceiptOrder] = useState<any | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      const json = await res.json();
      if (!json.success) {
        if (res.status === 401) {
          router.push("/auth/login?next=/account/orders");
          return;
        }
        setError(json.message || "Gagal memuat pesanan.");
        return;
      }
      setOrders(json.orders ?? []);
    } catch {
      setError("Gagal memuat pesanan.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const [ratingOrder, setRatingOrder] = useState<any | null>(null);
  const [storeRating, setStoreRating] = useState<number>(5);
  const [storeComment, setStoreComment] = useState<string>("");
  const [submittingRating, setSubmittingRating] = useState<boolean>(false);
  const [ratingNotice, setRatingNotice] = useState<string | null>(null);

  const handleSubmitStoreRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingOrder) return;
    setSubmittingRating(true);
    setRatingNotice(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: storeRating,
          comment: storeComment.trim() || "Pesanan diterima dengan baik, terima kasih Nayla Hijab!",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Gagal mengirim ulasan toko.");
      }

      setOrders((prev) =>
        prev.map((o) => (o.id === ratingOrder.id ? { ...o, status: "completed" } : o))
      );
      setRatingNotice("Terima kasih! Ulasan Anda berhasil dikirim ke Testimony.");
      setTimeout(() => {
        setRatingOrder(null);
        setStoreComment("");
        setStoreRating(5);
        setRatingNotice(null);
      }, 1500);
    } catch (err: any) {
      setRatingNotice(err?.message || "Gagal mengirim ulasan.");
    } finally {
      setSubmittingRating(false);
    }
  };

  const filtered =
    filterStatus === "all"
      ? orders
      : orders.filter((o) => o.status === filterStatus);

  const statusOptions: { value: string; label: string }[] = [
    { value: "all", label: "Semua" },
    { value: "pending", label: "Menunggu" },
    { value: "confirmed", label: "Dikonfirmasi" },
    { value: "packing", label: "Dikemas" },
    { value: "shipping", label: "Dikirim" },
    { value: "delivered", label: "Sampai" },
    { value: "completed", label: "Selesai" },
    { value: "cancelled", label: "Dibatalkan" },
  ];

  return (
    <main className="container max-w-3xl py-6 sm:py-10 px-3 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/protected"
            className="p-2 rounded-xl border border-border bg-white hover:bg-secondary transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-black font-nunito tracking-tight">Pesanan Saya</h1>
            <p className="text-xs text-foreground/60">{orders.length} total pesanan</p>
          </div>
        </div>
        <button
          onClick={fetchOrders}
          className="p-2 rounded-xl border border-border bg-white hover:bg-secondary transition-all"
          title="Refresh"
        >
          <RefreshCw className="h-4 w-4 text-foreground/60" />
        </button>
      </div>

      {/* Filter Status */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {statusOptions.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setFilterStatus(opt.value)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-black border transition-all ${
              filterStatus === opt.value
                ? "bg-primary text-white border-primary shadow-cartoon-sm"
                : "bg-white text-foreground/70 border-border hover:border-primary/40"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center gap-3 py-16 text-foreground/50">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm font-bold">Memuat pesanan…</span>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="text-center py-12 space-y-3">
          <Package className="h-12 w-12 mx-auto text-foreground/20" />
          <p className="text-sm font-bold text-foreground/60">{error}</p>
          <button onClick={fetchOrders} className="text-primary font-black text-sm">Coba Lagi</button>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && filtered.length === 0 && (
        <div className="text-center py-12 space-y-4">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <ShoppingBag className="h-8 w-8 text-primary/40" />
          </div>
          <p className="text-sm font-black text-foreground/50">
            {filterStatus === "all" ? "Belum ada pesanan" : "Tidak ada pesanan dengan status ini"}
          </p>
          {filterStatus === "all" && (
            <Link
              href="/katalog"
              className="inline-flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded-2xl text-xs font-black hover:scale-105 transition-all"
            >
              <ShoppingBag className="h-4 w-4" /> Mulai Belanja
            </Link>
          )}
        </div>
      )}

      {/* Order Cards */}
      {!loading && !error && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((order: any) => {
            const hasRated = order.courier_ratings?.length > 0;
            const needsRating = order.status === "delivered" && !hasRated;
            return (
              <div
                key={order.id}
                className="rounded-3xl border border-border bg-white shadow-cartoon-sm overflow-hidden"
              >
                {/* Header Kartu */}
                <div className="flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-3 border-b border-border/50">
                  <div>
                    <p className="text-xs font-black text-foreground">#{order.order_number}</p>
                    <p className="text-[11px] text-foreground/50">{formatOrderDate(order.created_at)}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black border ${
                    STATUS_COLORS[order.status as OrderStatus] || "bg-secondary text-foreground border-border"
                  }`}>
                    {STATUS_ICONS[order.status as OrderStatus]} {STATUS_LABELS[order.status as OrderStatus]}
                  </span>
                </div>

                {/* Produk Preview */}
                <div className="px-4 sm:px-5 py-3 space-y-2">
                  {order.order_items?.slice(0, 2).map((item: any) => (
                    <div key={item.id} className="flex items-center gap-3">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.item_name}
                          className="h-10 w-10 rounded-xl object-cover border border-border shrink-0"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                          <Package className="h-4 w-4 text-primary/40" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-black truncate">{item.item_name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {item.variant_name && (
                            <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-bold">
                              {item.variant_name}
                            </span>
                          )}
                          <span className="text-[11px] text-foreground/50">
                            × {item.quantity}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs font-bold text-foreground/70 shrink-0">
                        {formatCurrency(item.subtotal)}
                      </p>
                    </div>
                  ))}
                  {order.order_items?.length > 2 && (
                    <p className="text-[11px] text-foreground/50 pl-13">
                      +{order.order_items.length - 2} produk lainnya
                    </p>
                  )}
                </div>

                {/* Footer Kartu */}
                <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-secondary/30 border-t border-border/50">
                  <div>
                    <p className="text-[11px] text-foreground/50">Total</p>
                    <p className="text-sm font-black text-primary">{formatCurrency(order.total)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setReceiptOrder(order)}
                      className="p-2 rounded-xl border border-border bg-white hover:bg-secondary transition-all"
                      title="Cetak Struk"
                    >
                      <Printer className="h-3.5 w-3.5 text-foreground/60" />
                    </button>
                    {(order.status === "delivered" || order.status === "shipping") && (
                      <button
                        type="button"
                        onClick={() => {
                          setRatingOrder(order);
                          setStoreRating(5);
                          setStoreComment("");
                          setRatingNotice(null);
                        }}
                        className="inline-flex items-center gap-1.5 bg-emerald-600 text-white px-3 py-2 rounded-xl text-xs font-black hover:bg-emerald-700 transition-all"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Pesanan Diterima
                      </button>
                    )}
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="inline-flex items-center gap-1.5 bg-primary text-white px-3 py-2 rounded-xl text-xs font-black hover:scale-105 transition-all"
                    >
                      Detail <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Badge perlu rating */}
                {needsRating && (
                  <Link
                    href={`/account/orders/${order.id}`}
                    className="flex items-center gap-2 px-4 sm:px-5 py-2.5 bg-amber-50 border-t border-amber-200 text-amber-700 text-xs font-black hover:bg-amber-100 transition-colors"
                  >
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    Pesanan sampai! Berikan rating kurir →
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Struk */}
      {receiptOrder && (
        <OrderReceiptModal
          order={receiptOrder}
          onClose={() => setReceiptOrder(null)}
        />
      )}

      {/* Modal Rating Toko (Masuk ke Testimony) */}
      {ratingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <form
            onSubmit={handleSubmitStoreRating}
            className="w-full max-w-md rounded-[2rem] border-2 border-border bg-white p-6 shadow-cartoon-lg space-y-4"
          >
            <div className="text-center space-y-1">
              <h3 className="text-lg font-black font-nunito text-foreground">
                Pesanan Diterima! Beri Rating Toko
              </h3>
              <p className="text-xs font-bold text-foreground/65">
                Ulasan Anda untuk pesanan #{ratingOrder.order_number} akan masuk ke halaman Testimony.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setStoreRating(star)}
                  className="p-1 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= storeRating
                        ? "fill-amber-400 text-amber-400"
                        : "text-foreground/20"
                    }`}
                  />
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={storeComment}
              onChange={(e) => setStoreComment(e.target.value)}
              placeholder="Tulis pengalaman belanja Anda di Nayla Hijab..."
              className="w-full rounded-2xl border border-border bg-muted/30 p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary"
            />

            {ratingNotice && (
              <p className="text-xs font-bold text-center text-primary">{ratingNotice}</p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRatingOrder(null)}
                className="flex-1 py-2.5 rounded-xl border border-border bg-white text-xs font-black text-foreground hover:bg-muted/40"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingRating}
                className="flex-1 py-2.5 rounded-xl bg-primary text-white text-xs font-black hover:bg-primary/90 disabled:opacity-50"
              >
                {submittingRating ? "Mengirim..." : "Kirim Rating & Ulasan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
