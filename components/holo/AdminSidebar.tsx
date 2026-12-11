"use client";

import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Ticket,
  BarChart3,
  Store,
  ChevronRight,
} from "lucide-react";

export type AdminMenuKey =
  | "overview"
  | "produk"
  | "pesanan"
  | "pelanggan"
  | "promo"
  | "laporan";

export const ADMIN_MENU: { key: AdminMenuKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "produk", label: "Kelola Produk", icon: Package },
  { key: "pesanan", label: "Pesanan Masuk", icon: ShoppingCart },
  { key: "pelanggan", label: "Pelanggan", icon: Users },
  { key: "promo", label: "Promo & Voucher", icon: Ticket },
  { key: "laporan", label: "Laporan Keuangan", icon: BarChart3 },
];

interface AdminSidebarProps {
  active: AdminMenuKey;
  onSelect: (key: AdminMenuKey) => void;
}

/**
 * AdminSidebar — sidebar kaca minimalis dengan soft holographic pill
 * highlight untuk menu aktif.
 */
export default function AdminSidebar({ active, onSelect }: AdminSidebarProps) {
  return (
    <aside className="lg:w-64 lg:shrink-0">
      <div className="holo-glass lg:sticky lg:top-6 rounded-3xl p-3 sm:p-4">
        <div className="mb-4 flex items-center gap-2.5 px-2">
          <div className="h-9 w-9 overflow-hidden rounded-xl border border-white/70 bg-white/70 p-0.5">
            <img src="/logo-icon.png" alt="Nayla Hijab" className="h-full w-full object-contain" />
          </div>
          <div>
            <p className="font-display text-sm font-bold leading-none">Admin Panel</p>
            <p className="mt-0.5 text-[10px] font-semibold text-muted-foreground">Nayla Hijab</p>
          </div>
        </div>

        <nav className="flex gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible">
          {ADMIN_MENU.map(({ key, label, icon: Icon }) => {
            const isActive = active === key;
            return (
              <button
                key={key}
                onClick={() => onSelect(key)}
                className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-bold transition-all lg:w-full ${
                  isActive
                    ? "holo-pill-active"
                    : "text-foreground/70 hover:bg-white/60 hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{label}</span>
                {isActive && <ChevronRight className="ml-auto hidden h-3.5 w-3.5 lg:block" />}
              </button>
            );
          })}
        </nav>

        <div className="mt-4 hidden border-t border-white/60 pt-3 lg:block">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-foreground/70 transition-colors hover:bg-white/60 hover:text-primary"
          >
            <Store className="h-4 w-4" />
            <span>Lihat Storefront</span>
          </Link>
        </div>
      </div>
    </aside>
  );
}
