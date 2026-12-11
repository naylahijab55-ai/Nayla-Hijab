"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  Package,
  AlertTriangle,
  Search,
  Plus,
  Pencil,
  Receipt,
  Truck,
  Bell,
  ArrowUpRight,
} from "lucide-react";
import AdminSidebar, { AdminMenuKey, ADMIN_MENU } from "@/components/holo/AdminSidebar";
import SalesChart, { SalesPoint } from "@/components/holo/SalesChart";
import ProductFormModal, { ProductFormValues } from "@/components/holo/ProductFormModal";
import { GlassSurface, HoloButton, HoloBadge } from "@/components/holo/HoloUI";

type OrderStatus = "Lunas" | "Dikemas" | "Dikirim" | "Dibatalkan";
type BadgeVariant = "success" | "soft" | "prism" | "danger";

const SALES_DATA: SalesPoint[] = [
  { label: "Jan", value: 42 },
  { label: "Feb", value: 58 },
  { label: "Mar", value: 51 },
  { label: "Apr", value: 74 },
  { label: "Mei", value: 68 },
  { label: "Jun", value: 92 },
  { label: "Jul", value: 85 },
  { label: "Agu", value: 110 },
  { label: "Sep", value: 98 },
  { label: "Okt", value: 126 },
  { label: "Nov", value: 143 },
  { label: "Des", value: 168 },
];

const ORDERS: {
  no: string;
  customer: string;
  date: string;
  total: number;
  status: OrderStatus;
}[] = [
  { no: "NJ-2026-1042", customer: "Aisyah Putri", date: "05 Des 2026", total: 189000, status: "Dikirim" },
  { no: "NJ-2026-1041", customer: "Salma Kirana", date: "05 Des 2026", total: 259000, status: "Dikemas" },
  { no: "NJ-2026-1040", customer: "Nabila Zahra", date: "04 Des 2026", total: 149000, status: "Lunas" },
  { no: "NJ-2026-1039", customer: "Hannah Yusrina", date: "04 Des 2026", total: 410000, status: "Dibatalkan" },
  { no: "NJ-2026-1038", customer: "Fatimah Az", date: "03 Des 2026", total: 320000, status: "Lunas" },
];

const PRODUCTS: {
  name: string;
  category: string;
  price: number;
  stock: number;
  sold: number;
}[] = [
  { name: "Pashmina Silk Premium", category: "Pashmina", price: 189000, stock: 42, sold: 320 },
  { name: "Bergo Instant Maryam", category: "Bergo", price: 99000, stock: 8, sold: 265 },
  { name: "Square Voal Motif", category: "Square / Segi Empat", price: 149000, stock: 3, sold: 190 },
  { name: "Exclusive Prism Voile", category: "Exclusive Series", price: 259000, stock: 21, sold: 142 },
  { name: "Ciput Jersey Basic", category: "Ciput", price: 35000, stock: 0, sold: 410 },
];

const STATUS_BADGE: Record<OrderStatus, BadgeVariant> = {
  Lunas: "success",
  Dikemas: "soft",
  Dikirim: "prism",
  Dibatalkan: "danger",
};

export default function AdminDashboardPage() {
  const [menu, setMenu] = useState<AdminMenuKey>("overview");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductFormValues | null>(null);
  const [query, setQuery] = useState("");

  const kpis = [
    {
      label: "Total Pendapatan",
      sub: "Bulan ini",
      value: "Rp 168,4 jt",
      delta: "+18%",
      up: true,
      icon: TrendingUp,
    },
    {
      label: "Pesanan Baru",
      sub: "7 hari terakhir",
      value: "324",
      delta: "+9%",
      up: true,
      icon: ShoppingCart,
    },
    {
      label: "Produk Terlaris",
      sub: "Pashmina Silk Series",
      value: "320 pcs",
      delta: "+24%",
      up: true,
      icon: Package,
    },
    {
      label: "Stok Menipis",
      sub: "Perlu restock",
      value: "6 varian",
      delta: "-3",
      up: false,
      icon: AlertTriangle,
    },
  ];

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (name: string) => {
    setEditing({
      name,
      category: "Pashmina",
      price: 189000,
      weight: 150,
      imageUrl: "",
      variants: [{ color: "Lavender", motif: "", stock: 12 }],
    });
    setModalOpen(true);
  };

  const filteredOrders = ORDERS.filter(
    (o) =>
      o.no.toLowerCase().includes(query.toLowerCase()) ||
      o.customer.toLowerCase().includes(query.toLowerCase())
  );

  const activeLabel = ADMIN_MENU.find((m) => m.key === menu)?.label ?? "Overview";

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-3 py-6 sm:px-6 lg:flex-row lg:gap-8">
      {/* ══════════ Sidebar ══════════ */}
      <AdminSidebar active={menu} onSelect={setMenu} />

      {/* ══════════ Konten ══════════ */}
      <main className="min-w-0 flex-1 space-y-6">
        {/* Topbar */}
        <div className="holo-glass flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Admin Panel
            </p>
            <h1 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
              {activeLabel}
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/40" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari pesanan / pelanggan..."
                className="w-full rounded-full border border-white/70 bg-white/60 py-2.5 pl-10 pr-4 text-xs font-semibold shadow-holo-sm outline-none backdrop-blur-md transition-all focus:border-primary/40 focus:bg-white/85 focus:ring-4 focus:ring-primary/15"
              />
            </div>
            <button
              aria-label="Notifikasi"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/60 text-foreground/70 shadow-holo-sm backdrop-blur-md transition-colors hover:text-primary"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-primary" />
            </button>
            <div className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-holo-cta text-xs font-black text-white sm:flex">
              AD
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((k, i) => {
            const Icon = k.icon;
            return (
              <motion.div
                key={k.label}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06, duration: 0.35 }}
                className="holo-topline holo-glass rounded-3xl p-5"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/70 bg-white/70 text-primary shadow-holo-sm">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-black ${
                      k.up ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"
                    }`}
                  >
                    {k.up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {k.delta}
                  </span>
                </div>
                <p className="mt-3.5 font-display text-2xl font-bold leading-none">{k.value}</p>
                <p className="mt-1.5 text-[11px] font-black uppercase tracking-wide text-muted-foreground">
                  {k.label}
                </p>
                <p className="text-[10px] font-medium text-muted-foreground">{k.sub}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Revenue Analytics */}
        {(menu === "overview" || menu === "laporan") && (
          <GlassSurface radius="2xl" className="p-5 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold">Revenue Analytics</h2>
                <p className="text-xs font-medium text-muted-foreground">
                  Grafik penjualan 12 bulan terakhir (dalam ribuan Rupiah)
                </p>
              </div>
              <HoloBadge variant="prism">
                <ArrowUpRight className="h-3 w-3" /> +18% YoY
              </HoloBadge>
            </div>
            <SalesChart data={SALES_DATA} height={280} />
          </GlassSurface>
        )}

        {/* Pesanan Masuk */}
        {(menu === "overview" || menu === "pesanan") && (
          <GlassSurface radius="2xl" className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/60 p-5">
              <h2 className="font-display text-lg font-bold">Pesanan Masuk</h2>
              <HoloButton variant="glass" size="sm">
                Lihat Semua
              </HoloButton>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    <th className="px-5 py-3">No. Pesanan</th>
                    <th className="px-5 py-3">Pelanggan</th>
                    <th className="px-5 py-3">Tanggal</th>
                    <th className="px-5 py-3">Total</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((o) => (
                    <tr
                      key={o.no}
                      className="border-t border-white/50 transition-colors hover:bg-white/50"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-black">{o.no}</td>
                      <td className="px-5 py-3.5 text-xs font-semibold">{o.customer}</td>
                      <td className="px-5 py-3.5 text-xs font-medium text-muted-foreground">{o.date}</td>
                      <td className="px-5 py-3.5 text-xs font-black text-primary">
                        Rp {o.total.toLocaleString("id-ID")}
                      </td>
                      <td className="px-5 py-3.5">
                        <HoloBadge variant={STATUS_BADGE[o.status]}>{o.status}</HoloBadge>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <IconAction label="Detail Pesanan" icon={Receipt} />
                          <IconAction label="Update Resi" icon={Truck} />
                          <IconAction label="Edit Stok" icon={Pencil} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassSurface>
        )}

        {/* Kelola Produk */}
        {(menu === "overview" || menu === "produk") && (
          <GlassSurface radius="2xl" className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/60 p-5">
              <h2 className="font-display text-lg font-bold">Kelola Produk Hijab</h2>
              <HoloButton size="sm" leadingIcon={<Plus className="h-3.5 w-3.5" />} onClick={openAdd}>
                Tambah Produk
              </HoloButton>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    <th className="px-5 py-3">Produk</th>
                    <th className="px-5 py-3">Kategori</th>
                    <th className="px-5 py-3">Harga</th>
                    <th className="px-5 py-3">Stok</th>
                    <th className="px-5 py-3">Terjual</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {PRODUCTS.map((p) => (
                    <tr
                      key={p.name}
                      className="border-t border-white/50 transition-colors hover:bg-white/50"
                    >
                      <td className="px-5 py-3.5 text-xs font-bold">{p.name}</td>
                      <td className="px-5 py-3.5 text-xs font-medium text-muted-foreground">
                        {p.category}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-black text-primary">
                        Rp {p.price.toLocaleString("id-ID")}
                      </td>
                      <td className="px-5 py-3.5">
                        <HoloBadge
                          variant={p.stock === 0 ? "danger" : p.stock <= 10 ? "warning" : "success"}
                        >
                          {p.stock === 0 ? "Habis" : `${p.stock} pcs`}
                        </HoloBadge>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold">{p.sold}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end">
                          <IconAction label="Edit Produk" icon={Pencil} onClick={() => openEdit(p.name)} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassSurface>
        )}

        {menu === "pelanggan" && (
          <PlaceholderCard
            title="Kelola Pelanggan"
            desc="Tabel pelanggan, riwayat pesanan, dan segmentasi member akan tampil di sini."
          />
        )}
        {menu === "promo" && (
          <PlaceholderCard
            title="Promo & Voucher"
            desc="Atur diskon, kupon, dan campaign promo holografik di halaman ini."
          />
        )}
      </main>

      <ProductFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initial={editing}
        onSubmit={() => setModalOpen(false)}
      />
    </div>
  );
}

function IconAction({
  label,
  icon: Icon,
  onClick,
}: {
  label: string;
  icon: typeof Pencil;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/70 bg-white/60 text-foreground/60 shadow-holo-sm transition-all hover:scale-105 hover:text-primary"
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}

function PlaceholderCard({ title, desc }: { title: string; desc: string }) {
  return (
    <GlassSurface radius="2xl" className="flex flex-col items-center gap-2 p-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/70 bg-white/70 text-primary/60 shadow-holo-sm">
        <Package className="h-6 w-6" />
      </div>
      <p className="font-display text-lg font-bold">{title}</p>
      <p className="max-w-sm text-xs font-medium text-muted-foreground">{desc}</p>
      <HoloButton variant="outline" size="sm" className="mt-2">
        Segera Hadir
      </HoloButton>
    </GlassSurface>
  );
}
