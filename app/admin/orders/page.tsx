"use client";

import { useEffect, useState, useCallback } from "react";
import {
  ShoppingBag, CheckCircle2, XCircle, Clock, Package,
  Truck, Star, RefreshCw, ChevronDown, ChevronUp,
  MessageCircle, Phone, MapPin, Loader2, AlertTriangle,
} from "lucide-react";

type OrderStatus =
  | "pending" | "confirmed" | "packing"
  | "shipping" | "delivered" | "completed" | "cancelled";

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending:   "Menunggu Konfirmasi",
  confirmed: "Dikonfirmasi",
  packing:   "Sedang Dikemas",
  shipping:  "Sedang Diantar",
  delivered: "Pesanan Sampai",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const STATUS_COLOR: Record<OrderStatus, string> = {
  pending:   "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  packing:   "bg-purple-50 text-purple-700 border-purple-200",
  shipping:  "bg-cyan-50 text-cyan-700 border-cyan-200",
  delivered: "bg-green-50 text-green-700 border-green-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

const STATUS_ICON: Record<OrderStatus, React.ReactNode> = {
  pending:   <Clock className="h-3.5 w-3.5" />,
  confirmed: <CheckCircle2 className="h-3.5 w-3.5" />,
  packing:   <Package className="h-3.5 w-3.5" />,
  shipping:  <Truck className="h-3.5 w-3.5" />,
  delivered: <MapPin className="h-3.5 w-3.5" />,
  completed: <Star className="h-3.5 w-3.5" />,
  cancelled: <XCircle className="h-3.5 w-3.5" />,
};

const NEXT_STATUSES: Partial<Record<OrderStatus, OrderStatus[]>> = {
  pending:   ["confirmed", "cancelled"],
  confirmed: ["packing", "cancelled"],
  packing:   ["shipping"],
  shipping:  ["delivered"],
};

const PAYMENT_LABEL: Record<string, string> = {
  cod:      "Bayar di Tempat (COD)",
  transfer: "Transfer Bank",
  qris:     "QRIS",
};

function formatCurrency(n: number) {
  return `Rp ${n.toLocaleString("id-ID")}`;
}
function formatDate(d: string) {
  return new Date(d).toLocaleDateString("id-ID", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Modal approve/reject
  const [actionOrder, setActionOrder] = useState<any | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | "status" | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [nextStatus, setNextStatus] = useState<OrderStatus | null>(null);
  const [statusNote, setStatusNote] = useState("");
  const [courierName, setCourierName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const url = filterStatus === "all"
        ? "/api/admin/orders"
        : `/api/admin/orders?status=${filterStatus}`;
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      if (json.success) setOrders(json.orders ?? []);
    } catch {}
    finally { setLoading(false); }
  }, [filterStatus]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const pendingCount = orders.filter((o) => o.status === "pending").length;

  const handleAction = async () => {
    if (!actionOrder) return;
    setIsSubmitting(true);
    setActionError("");

    let status: OrderStatus;
    let body: Record<string, any>;

    if (actionType === "approve") {
      status = "confirmed";
      body = { status, note: "Pesanan dikonfirmasi oleh admin." };
    } else if (actionType === "reject") {
      if (!rejectReason.trim()) {
        setActionError("Alasan penolakan wajib diisi.");
        setIsSubmitting(false);
        return;
      }
      status = "cancelled";
      body = { status, cancel_reason: rejectReason.trim(), note: rejectReason.trim() };
    } else {
      if (!nextStatus) { setIsSubmitting(false); return; }
      status = nextStatus;
      body = { status, note: statusNote.trim() || undefined };
      if (status === "shipping" && courierName.trim()) {
        body.courier_name = courierName.trim();
      }
    }

    try {
      const res = await fetch(`/api/admin/orders/${actionOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!json.success) {
        setActionError(json.message || "Gagal memperbarui pesanan.");
        return;
      }
      setActionOrder(null);
      setActionType(null);
      setRejectReason("");
      setNextStatus(null);
      setStatusNote("");
      setCourierName("");
      await fetchOrders();
    } catch {
      setActionError("Terjadi kesalahan. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusOptions = [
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
    <main className="container max-w-6xl py-8 px-4 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-primary text-white flex items-center justify-center shadow-cartoon-sm shrink-0">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-black font-nunito tracking-tight flex items-center gap-2">
              Manajemen Pesanan
              {pendingCount > 0 && (
                <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full bg-red-500 text-white text-[10px] font-black animate-bounce">
                  {pendingCount}
                </span>
              )}
            </h1>
            <p className="text-xs text-foreground/50">
              {orders.length} total pesanan
            </p>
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

      {/* Filter */}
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

      {/* Empty */}
      {!loading && orders.length === 0 && (
        <div className="text-center py-16 space-y-3">
          <ShoppingBag className="h-12 w-12 mx-auto text-foreground/20" />
          <p className="text-sm font-black text-foreground/40">Belum ada pesanan</p>
        </div>
      )}

      {/* Orders */}
      {!loading && orders.length > 0 && (
        <div className="space-y-3">
          {orders.map((order) => {
            const isExpanded = expandedId === order.id;
            const status = order.status as OrderStatus;
            const nextOpts = NEXT_STATUSES[status] ?? [];

            return (
              <div key={order.id} className="rounded-3xl border border-border bg-white shadow-cartoon-sm overflow-hidden">
                {/* Header kartu */}
                <div
                  className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 cursor-pointer hover:bg-secondary/20 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : order.id)}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black border shrink-0 ${STATUS_COLOR[status]}`}>
                      {STATUS_ICON[status]}
                      {STATUS_LABEL[status]}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-black truncate">#{order.order_number}</p>
                      <p className="text-[11px] text-foreground/50">{order.buyer_name} · {formatDate(order.created_at)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-black text-primary hidden sm:block">{formatCurrency(order.total)}</span>
                    {isExpanded ? <ChevronUp className="h-4 w-4 text-foreground/40" /> : <ChevronDown className="h-4 w-4 text-foreground/40" />}
                  </div>
                </div>

                {/* Detail expanded */}
                {isExpanded && (
                  <div className="border-t border-border/50 px-4 sm:px-5 py-4 space-y-4">
                    {/* Info pembeli */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-secondary/30 p-3.5 space-y-1.5 text-xs">
                        <p className="font-black text-foreground/70 uppercase tracking-wider text-[10px]">Info Pembeli</p>
                        <p className="font-black">{order.buyer_name}</p>
                        <a href={`https://wa.me/${order.buyer_phone?.replace(/\D/g,"")}`}
                          target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 text-green-700 font-bold hover:underline">
                          <Phone className="h-3 w-3" /> {order.buyer_phone}
                        </a>
                        <div className="flex items-start gap-1 text-foreground/70">
                          <MapPin className="h-3 w-3 shrink-0 mt-0.5 text-primary" />
                          <span className="leading-relaxed">{order.address}</span>
                        </div>
                      </div>
                      <div className="rounded-2xl bg-secondary/30 p-3.5 space-y-1.5 text-xs">
                        <p className="font-black text-foreground/70 uppercase tracking-wider text-[10px]">Pembayaran</p>
                        <p className="font-bold">{PAYMENT_LABEL[order.payment_method] || order.payment_method}</p>
                        <div className="space-y-0.5 pt-1 border-t border-border/40">
                          <div className="flex justify-between text-foreground/60">
                            <span>Subtotal</span><span className="font-bold">{formatCurrency(order.subtotal)}</span>
                          </div>
                          <div className="flex justify-between text-foreground/60">
                            <span>Ongkir</span><span className="font-bold">{formatCurrency(order.shipping_fee)}</span>
                          </div>
                          <div className="flex justify-between font-black text-foreground pt-1 border-t border-border/40">
                            <span>Total</span><span className="text-primary">{formatCurrency(order.total)}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Produk */}
                    <div className="space-y-2">
                      <p className="text-[10px] font-black uppercase tracking-wider text-foreground/50">Produk Dipesan</p>
                      {order.order_items?.map((item: any) => (
                        <div key={item.id} className="flex items-center gap-2.5">
                          {item.image_url ? (
                            <img src={item.image_url} alt={item.item_name}
                              className="h-10 w-10 rounded-xl object-cover border border-border shrink-0" />
                          ) : (
                            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                              <Package className="h-4 w-4 text-primary/40" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-black truncate">{item.item_name}</p>
                            {item.variant_name && (
                              <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-bold">
                                {item.variant_name}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-foreground/60 shrink-0">
                            {formatCurrency(item.price)} × {item.quantity}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Catatan */}
                    {order.notes && (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800 font-medium">
                        📝 Catatan: {order.notes}
                      </div>
                    )}

                    {/* Alasan batal */}
                    {order.cancel_reason && (
                      <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-bold">
                        ❌ Alasan penolakan: {order.cancel_reason}
                      </div>
                    )}

                    {/* Tombol aksi */}
                    {status === "pending" && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          onClick={() => { setActionOrder(order); setActionType("approve"); }}
                          className="flex items-center gap-1.5 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-xl text-xs font-black shadow-cartoon-sm hover:scale-105 transition-all"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve Pesanan
                        </button>
                        <button
                          onClick={() => { setActionOrder(order); setActionType("reject"); }}
                          className="flex items-center gap-1.5 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-black shadow-cartoon-sm hover:scale-105 transition-all"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Tolak Pesanan
                        </button>
                        <a
                          href={`https://wa.me/${order.buyer_phone?.replace(/\D/g,"")}?text=${encodeURIComponent(`Halo ${order.buyer_name}, pesanan Anda #${order.order_number} sedang kami proses.`)}`}
                          target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-4 py-2 bg-[#25D366] hover:bg-[#1db954] text-white rounded-xl text-xs font-black shadow-cartoon-sm hover:scale-105 transition-all"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> Hubungi WA
                        </a>
                      </div>
                    )}

                    {nextOpts.length > 0 && status !== "pending" && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {nextOpts.map((ns) => (
                          <button
                            key={ns}
                            onClick={() => { setActionOrder(order); setActionType("status"); setNextStatus(ns); }}
                            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black shadow-cartoon-sm hover:scale-105 transition-all ${
                              ns === "cancelled"
                                ? "bg-red-100 text-red-700 border border-red-200"
                                : "bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-white"
                            }`}
                          >
                            {STATUS_ICON[ns]}
                            Update: {STATUS_LABEL[ns]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Konfirmasi Aksi */}
      {actionOrder && actionType && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) { setActionOrder(null); setActionType(null); } }}
        >
          <div className="w-full max-w-md bg-white rounded-3xl shadow-cartoon-lg border border-border p-6 space-y-4 animate-in zoom-in-95 duration-200">
            {/* Header modal */}
            <div className="flex items-center gap-3">
              <div className={`h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 ${
                actionType === "reject" ? "bg-red-100 text-red-600" :
                actionType === "approve" ? "bg-green-100 text-green-600" :
                "bg-primary/10 text-primary"
              }`}>
                {actionType === "approve" ? <CheckCircle2 className="h-5 w-5" /> :
                 actionType === "reject"  ? <XCircle className="h-5 w-5" /> :
                 <Package className="h-5 w-5" />}
              </div>
              <div>
                <h2 className="text-sm font-black font-nunito">
                  {actionType === "approve" ? "Konfirmasi Approve" :
                   actionType === "reject"  ? "Tolak Pesanan" :
                   `Update Status: ${nextStatus ? STATUS_LABEL[nextStatus] : ""}`}
                </h2>
                <p className="text-xs text-foreground/50">#{actionOrder.order_number} · {actionOrder.buyer_name}</p>
              </div>
            </div>

            {/* Form reject */}
            {actionType === "reject" && (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-foreground">
                    Alasan Penolakan <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Contoh: Stok habis, produk sedang tidak tersedia…"
                    rows={3}
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-300 resize-none"
                  />
                </div>
                
                {/* Info tambahan untuk guest order */}
                {actionOrder && !actionOrder.user_id && actionOrder.buyer_phone && actionOrder.buyer_phone !== "-" && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 space-y-2">
                    <p className="text-xs font-bold text-amber-900 flex items-center gap-2">
                      <MessageCircle className="h-3.5 w-3.5" />
                      Guest Order - Notifikasi Manual via WhatsApp
                    </p>
                    <p className="text-xs text-amber-800">
                      Setelah reject, hubungi pembeli via WhatsApp untuk memberitahu alasan penolakan:
                    </p>
                    <a
                      href={`https://wa.me/${actionOrder.buyer_phone.replace(/^0/, '62')}?text=${encodeURIComponent(
                        `Halo ${actionOrder.buyer_name},\n\n` +
                        `Mohon maaf, pesanan kamu #${actionOrder.order_number} tidak dapat kami proses.\n\n` +
                        `*Alasan:* ${rejectReason || '[Alasan akan diisi setelah reject]'}\n\n` +
                        `Silakan hubungi kami untuk informasi lebih lanjut atau melakukan pemesanan ulang.\n\n` +
                        `Terima kasih atas pengertiannya. 🙏`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#25D366] hover:bg-[#1db954] text-white text-xs font-bold shadow-sm transition-all"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Kirim Notifikasi via WhatsApp
                    </a>
                  </div>
                )}
              </>
            )}

            {/* Form update status */}
            {actionType === "status" && (
              <div className="space-y-3">
                {nextStatus === "shipping" && (
                  <div>
                    <label className="text-xs font-black text-foreground block mb-1.5">
                      Nama Kurir / Petugas Pengiriman
                    </label>
                    <input
                      type="text"
                      value={courierName}
                      onChange={(e) => setCourierName(e.target.value)}
                      placeholder="mis. Pak Budi, Kurir Nayla Hijab"
                      className="w-full border border-border rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                )}
                <div>
                  <label className="text-xs font-black text-foreground block mb-1.5">
                    Pesan untuk Pembeli <span className="text-foreground/40 font-medium">(opsional)</span>
                  </label>
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Pesan tambahan ke pembeli…"
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>
            )}

            {/* Konfirmasi approve */}
            {actionType === "approve" && (
              <>
                <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800 font-medium">
                  Pesanan akan dikonfirmasi dan pembeli akan mendapat notifikasi bahwa pesanannya sudah diterima.
                </div>
                
                {/* Info tambahan untuk guest order */}
                {actionOrder && !actionOrder.user_id && actionOrder.buyer_phone && actionOrder.buyer_phone !== "-" && (
                  <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 space-y-2">
                    <p className="text-xs font-bold text-blue-900 flex items-center gap-2">
                      <MessageCircle className="h-3.5 w-3.5" />
                      Guest Order - Notifikasi Manual via WhatsApp
                    </p>
                    <p className="text-xs text-blue-800">
                      Pesanan ini dari pembeli tanpa akun. Setelah approve, hubungi pembeli via WhatsApp untuk konfirmasi:
                    </p>
                    <a
                      href={`https://wa.me/${actionOrder.buyer_phone.replace(/^0/, '62')}?text=${encodeURIComponent(
                        `Halo ${actionOrder.buyer_name}! 🎉\n\n` +
                        `Kabar gembira! Pesanan kamu #${actionOrder.order_number} telah DIKONFIRMASI oleh Admin Nayla Hijab.\n\n` +
                        `Pesanan kamu sedang kami proses dan akan segera dikirim. Kami akan memberikan update lebih lanjut tentang status pengiriman.\n\n` +
                        `Terima kasih sudah berbelanja di Nayla Hijab! 🧕✨`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#25D366] hover:bg-[#1db954] text-white text-xs font-bold shadow-sm transition-all"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Kirim Notifikasi via WhatsApp
                    </a>
                  </div>
                )}
              </>
            )}

            {actionError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2.5 text-xs font-bold text-red-600 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" /> {actionError}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => { setActionOrder(null); setActionType(null); setRejectReason(""); setActionError(""); }}
                className="flex-1 py-2.5 rounded-xl border border-border bg-white text-xs font-black text-foreground hover:bg-secondary transition-all"
              >
                Batal
              </button>
              <button
                onClick={handleAction}
                disabled={isSubmitting}
                className={`flex-1 py-2.5 rounded-xl text-xs font-black text-white shadow-cartoon-sm hover:scale-105 transition-all disabled:opacity-60 ${
                  actionType === "reject" ? "bg-red-500 hover:bg-red-600" :
                  actionType === "approve" ? "bg-green-500 hover:bg-green-600" :
                  "bg-primary"
                }`}
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Memproses…
                  </span>
                ) : (
                  actionType === "approve" ? "✓ Approve Sekarang" :
                  actionType === "reject"  ? "✗ Tolak Pesanan" :
                  "Update Status"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
