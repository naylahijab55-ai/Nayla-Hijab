"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  User,
  Package,
  Heart,
  Ticket,
  MapPin,
  Settings,
  ChevronRight,
  Copy,
  Check,
  Coins,
  Gift,
  Star,
  Plus,
  Pencil,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { removeFromWishlist, getWishlist, WISHLIST_UPDATED_EVENT, WishlistOutfit } from "@/lib/wishlist";
import { addToCart } from "@/lib/cart";
import { notifyCartToast } from "@/components/CartToast";
import MemberFoilCard, { MemberTier } from "@/components/holo/MemberFoilCard";
import OrderTracker from "@/components/holo/OrderTracker";
import { GlassSurface, HoloButton, HoloBadge } from "@/components/holo/HoloUI";
import { createClient } from "@/lib/supabase/client";

type SectionKey = "ringkasan" | "pesanan" | "wishlist" | "voucher" | "alamat" | "pengaturan";

type OrderStatus = "Menunggu Pembayaran" | "Diproses" | "Dikirim" | "Selesai";

interface MockOrder {
  id: string;
  number: string;
  date: string;
  total: number;
  status: OrderStatus;
  items: { name: string; qty: number }[];
  activeStep: number;
}

const MOCK_ORDERS: MockOrder[] = [
  {
    id: "o1",
    number: "NJ-2026-1042",
    date: "05 Des 2026",
    total: 189000,
    status: "Dikirim",
    items: [{ name: "Pashmina Silk Premium — Lavender", qty: 1 }, { name: "Ciput Jersey Basic", qty: 2 }],
    activeStep: 2,
  },
  {
    id: "o2",
    number: "NJ-2026-1038",
    date: "02 Des 2026",
    total: 259000,
    status: "Diproses",
    items: [{ name: "Bergo Instant Maryam", qty: 1 }],
    activeStep: 1,
  },
  {
    id: "o3",
    number: "NJ-2026-1021",
    date: "28 Nov 2026",
    total: 149000,
    status: "Menunggu Pembayaran",
    items: [{ name: "Square Voal Motif", qty: 1 }],
    activeStep: 0,
  },
  {
    id: "o4",
    number: "NJ-2026-0998",
    date: "20 Nov 2026",
    total: 410000,
    status: "Selesai",
    items: [{ name: "Exclusive Series — Prism Voile", qty: 2 }],
    activeStep: 3,
  },
];

const STATUS_STYLE: Record<OrderStatus, "warning" | "soft" | "prism" | "success"> = {
  "Menunggu Pembayaran": "warning",
  Diproses: "soft",
  Dikirim: "prism",
  Selesai: "success",
};

const STATUS_TABS: ("Semua" | OrderStatus)[] = [
  "Semua",
  "Menunggu Pembayaran",
  "Diproses",
  "Dikirim",
  "Selesai",
];

const MOCK_VOUCHERS = [
  { code: "NAYLA10", title: "Diskon 10%", desc: "Min. belanja Rp150.000", exp: "31 Des 2026" },
  { code: "GRATISONGKIR", title: "Gratis Ongkir", desc: "Semua metode pengiriman", exp: "20 Des 2026" },
  { code: "PRISM25", title: "Potongan Rp25.000", desc: "Khusus member Prism VIP", exp: "05 Jan 2027" },
];

const NAV_ITEMS: { key: SectionKey; label: string; icon: typeof User }[] = [
  { key: "ringkasan", label: "Ringkasan", icon: User },
  { key: "pesanan", label: "Pesanan Saya", icon: Package },
  { key: "wishlist", label: "Wishlist", icon: Heart },
  { key: "voucher", label: "Voucher & Poin", icon: Ticket },
  { key: "alamat", label: "Buku Alamat", icon: MapPin },
  { key: "pengaturan", label: "Pengaturan Akun", icon: Settings },
];

export default function UserDashboardPage() {
  const [section, setSection] = useState<SectionKey>("ringkasan");
  const [orderTab, setOrderTab] = useState<(typeof STATUS_TABS)[number]>("Semua");
  const [copied, setCopied] = useState<string | null>(null);
  const [wishlist, setWishlist] = useState<WishlistOutfit[]>([]);
  const [profile, setProfile] = useState({ name: "Muslimah Cantik", email: "member@naylahijab.id" });

  useEffect(() => {
    setWishlist(getWishlist());
    const sync = () => setWishlist(getWishlist());
    window.addEventListener(WISHLIST_UPDATED_EVENT, sync);
    return () => window.removeEventListener(WISHLIST_UPDATED_EVENT, sync);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(
      ({
        data,
      }: {
        data: {
          user: {
            email?: string;
            user_metadata?: { full_name?: string };
          } | null;
        };
      }) => {
        const u = data?.user;
        if (u) {
          setProfile({
            name: u.user_metadata?.full_name || u.email?.split("@")[0] || "Muslimah Cantik",
            email: u.email || "",
          });
        }
      }
    );
  }, []);

  const filteredOrders = useMemo(
    () => (orderTab === "Semua" ? MOCK_ORDERS : MOCK_ORDERS.filter((o) => o.status === orderTab)),
    [orderTab]
  );

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      /* clipboard tidak tersedia */
    }
  };

  const moveToCart = (item: WishlistOutfit) => {
    addToCart({
      id: `outfit_${item.id}`,
      name: item.title,
      affiliate_url: "",
      outfitId: item.id,
      outfitTitle: item.title,
      outfitImage: item.image_url,
      quantity: 1,
    });
    notifyCartToast("added", item.title);
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-3 py-6 sm:px-6 lg:flex-row lg:gap-8">
      {/* ══════════ Sidebar kaca ══════════ */}
      <aside className="lg:w-64 lg:shrink-0">
        <div className="holo-glass lg:sticky lg:top-6 rounded-3xl p-3 sm:p-4">
          <div className="mb-4 hidden items-center gap-2.5 px-2 lg:flex">
            <div className="h-9 w-9 overflow-hidden rounded-xl border border-white/70 bg-white/70 p-0.5">
              <img src="/logo-icon.png" alt="Nayla Hijab" className="h-full w-full object-contain" />
            </div>
            <div>
              <p className="font-display text-sm font-bold leading-none">Dashboard</p>
              <p className="mt-0.5 text-[10px] font-semibold text-muted-foreground">Nayla Hijab</p>
            </div>
          </div>

          <nav className="flex gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible">
            {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
              const active = section === key;
              return (
                <button
                  key={key}
                  onClick={() => setSection(key)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-bold transition-all lg:w-full ${
                    active
                      ? "holo-pill-active"
                      : "text-foreground/70 hover:bg-white/60 hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{label}</span>
                  {active && <ChevronRight className="ml-auto hidden h-3.5 w-3.5 lg:block" />}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* ══════════ Konten utama ══════════ */}
      <main className="min-w-0 flex-1 space-y-6">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Halo, {profile.name.split(" ")[0]} 👋
          </h1>
          <p className="mt-1 text-sm font-medium text-muted-foreground">
            Selamat datang kembali di ruang member Nayla Hijab.
          </p>
        </motion.div>

        {section === "ringkasan" && (
          <div className="space-y-6">
            <div className="grid gap-5 lg:grid-cols-2">
              <MemberFoilCard
                name={profile.name}
                tier={"Rose Gold" as MemberTier}
                points={2480}
                memberId="NJ-RG-8842"
                joinedAt="Januari 2025"
              />
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: Package, label: "Total Pesanan", value: "24" },
                  { icon: Heart, label: "Wishlist", value: String(wishlist.length) },
                  { icon: Coins, label: "Poin Reward", value: "2.480" },
                  { icon: Gift, label: "Voucher Aktif", value: "3" },
                ].map(({ icon: Icon, label, value }) => (
                  <GlassSurface key={label} interactive radius="lg" className="p-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/70 bg-white/70 text-primary shadow-holo-sm">
                      <Icon className="h-4 w-4" />
                    </div>
                    <p className="mt-3 font-display text-2xl font-bold leading-none">{value}</p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {label}
                    </p>
                  </GlassSurface>
                ))}
              </div>
            </div>

            {/* Pesanan terakhir */}
            <GlassSurface radius="2xl" className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Pesanan Terakhir</h2>
                <button
                  onClick={() => setSection("pesanan")}
                  className="flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  Lihat semua <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <OrderRow order={MOCK_ORDERS[0]} />
            </GlassSurface>
          </div>
        )}

        {section === "pesanan" && (
          <div className="space-y-4">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setOrderTab(tab)}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                    orderTab === tab
                      ? "text-white shadow-holo-sm [background-image:linear-gradient(120deg,#A88CF5,#8EC5FC)]"
                      : "border border-white/70 bg-white/60 text-foreground/70 hover:bg-white"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {filteredOrders.length === 0 ? (
              <GlassSurface radius="2xl" className="p-10 text-center">
                <p className="text-sm font-bold text-muted-foreground">
                  Tidak ada pesanan pada status ini.
                </p>
              </GlassSurface>
            ) : (
              filteredOrders.map((order) => (
                <GlassSurface key={order.id} radius="2xl" className="p-5">
                  <OrderRow order={order} />
                  <div className="mt-5 border-t border-white/60 pt-4">
                    <OrderTracker activeIndex={order.activeStep} />
                  </div>
                </GlassSurface>
              ))
            )}
          </div>
        )}

        {section === "wishlist" && (
          <div className="space-y-4">
            {wishlist.length === 0 ? (
              <GlassSurface radius="2xl" className="flex flex-col items-center gap-3 p-12 text-center">
                <Heart className="h-8 w-8 text-primary/50" />
                <p className="text-sm font-bold">Wishlist masih kosong</p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  Simpan hijab favoritmu dari katalog untuk melihatnya di sini.
                </p>
                <Link href="/katalog">
                  <HoloButton size="sm">Jelajahi Katalog</HoloButton>
                </Link>
              </GlassSurface>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {wishlist.map((item) => (
                  <GlassSurface key={item.id} interactive iridescent radius="lg" className="overflow-hidden">
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-primary/5">
                      <img src={item.image_url} alt={item.title} className="h-full w-full object-cover" />
                    </div>
                    <div className="space-y-2 p-3">
                      <p className="line-clamp-1 text-xs font-bold">{item.title}</p>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => moveToCart(item)}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-holo-cta py-1.5 text-[10px] font-black text-white shadow-holo-btn transition-transform hover:scale-[1.03]"
                        >
                          <ShoppingBag className="h-3 w-3" /> Ke Keranjang
                        </button>
                        <button
                          onClick={() => removeFromWishlist(item.id)}
                          aria-label="Hapus dari wishlist"
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-white/70 bg-white/70 text-foreground/50 transition-colors hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </GlassSurface>
                ))}
              </div>
            )}
          </div>
        )}

        {section === "voucher" && (
          <div className="space-y-6">
            <GlassSurface radius="2xl" className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                    Total Poin Reward
                  </p>
                  <p className="stat-number font-display text-3xl font-bold">2.480</p>
                </div>
                <Coins className="h-9 w-9 text-primary/60" />
              </div>
            </GlassSurface>

            <div className="grid gap-4 sm:grid-cols-2">
              {MOCK_VOUCHERS.map((v) => (
                <div key={v.code} className="holo-glass relative flex items-stretch overflow-hidden rounded-2xl">
                  {/* notch tiket */}
                  <div className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-background" />
                  <div className="absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-background" />
                  <div className="flex-1 border-r border-dashed border-white/70 p-4">
                    <HoloBadge variant="prism">{v.title}</HoloBadge>
                    <p className="mt-2 text-xs font-semibold text-muted-foreground">{v.desc}</p>
                    <p className="mt-1 text-[10px] font-medium text-muted-foreground">
                      Berlaku s/d {v.exp}
                    </p>
                  </div>
                  <button
                    onClick={() => copyCode(v.code)}
                    className="flex w-28 flex-col items-center justify-center gap-1 bg-white/50 p-3 text-center transition-colors hover:bg-white/80"
                  >
                    <span className="font-mono text-[11px] font-black tracking-wider text-primary">
                      {v.code}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground">
                      {copied === v.code ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Salin
                        </>
                      )}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === "alamat" && (
          <div className="space-y-4">
            {[
              {
                label: "Rumah",
                name: profile.name,
                phone: "0812-3456-7890",
                address: "Jl. Melati Indah No. 12, Kel. Sukamaju, Kec. Cilandak, Jakarta Selatan 12430",
                primary: true,
              },
              {
                label: "Kantor",
                name: profile.name,
                phone: "0812-3456-7890",
                address: "Gedung Prism Tower Lt. 8, Jl. Sudirman Kav. 52, Jakarta Pusat 12190",
                primary: false,
              },
            ].map((a) => (
              <GlassSurface key={a.label} radius="2xl" className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-primary/10 px-2 py-0.5 text-[10px] font-black uppercase text-primary">
                        {a.label}
                      </span>
                      {a.primary && <HoloBadge variant="success">Utama</HoloBadge>}
                    </div>
                    <p className="mt-2 text-sm font-bold">{a.name}</p>
                    <p className="text-xs font-semibold text-muted-foreground">{a.phone}</p>
                    <p className="mt-1 max-w-md text-xs font-medium leading-relaxed text-muted-foreground">
                      {a.address}
                    </p>
                  </div>
                  <button className="flex h-8 w-8 items-center justify-center rounded-full border border-white/70 bg-white/70 text-foreground/60 transition-colors hover:text-primary">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              </GlassSurface>
            ))}
            <button className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/30 bg-white/40 py-4 text-xs font-black uppercase tracking-wide text-primary transition-colors hover:bg-primary/5">
              <Plus className="h-4 w-4" /> Tambah Alamat Baru
            </button>
          </div>
        )}

        {section === "pengaturan" && (
          <GlassSurface radius="2xl" className="space-y-5 p-6">
            <h2 className="font-display text-lg font-bold">Pengaturan Akun</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nama Lengkap" defaultValue={profile.name} />
              <Field label="Email" defaultValue={profile.email} type="email" />
              <Field label="Nomor WhatsApp" defaultValue="0812-3456-7890" />
              <Field label="Kota" defaultValue="Jakarta Selatan" />
            </div>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <HoloButton size="lg" className="sm:w-auto">Simpan Perubahan</HoloButton>
              <HoloButton variant="glass" size="lg" className="sm:w-auto">Ganti Kata Sandi</HoloButton>
            </div>
          </GlassSurface>
        )}
      </main>
    </div>
  );
}

/* ───────────── Sub-komponen ───────────── */

function OrderRow({ order }: { order: MockOrder }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-mono text-xs font-black tracking-wide">{order.number}</p>
          <HoloBadge variant={STATUS_STYLE[order.status]}>{order.status}</HoloBadge>
        </div>
        <p className="mt-1 text-[11px] font-medium text-muted-foreground">
          {order.date} • {order.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}
        </p>
      </div>
      <div className="text-right">
        <p className="font-display text-base font-bold text-primary">
          Rp {order.total.toLocaleString("id-ID")}
        </p>
        <div className="mt-1 flex items-center justify-end gap-2">
          <span className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground">
            <Star className="h-3 w-3 text-amber-400" /> 5.0
          </span>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  defaultValue,
  type = "text",
}: {
  label: string;
  defaultValue?: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-black uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <input
        type={type}
        defaultValue={defaultValue}
        className="w-full rounded-2xl border border-white/70 bg-white/60 px-4 py-3 text-sm font-semibold text-foreground shadow-holo-sm outline-none backdrop-blur-md transition-all placeholder:text-foreground/30 focus:border-primary/40 focus:bg-white/85 focus:ring-4 focus:ring-primary/15"
      />
    </label>
  );
}
