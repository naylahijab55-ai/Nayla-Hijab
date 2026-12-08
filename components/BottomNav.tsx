"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Home,
  MapPin,
  ShoppingBag,
  Heart,
  User,
} from "lucide-react";
import { getWishlist, WISHLIST_UPDATED_EVENT } from "@/lib/wishlist";
import { getCartCount, CART_UPDATED_EVENT } from "@/lib/cart";
import { createClient } from "@/lib/supabase/client";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import GuestGuardLink from "@/components/GuestGuardLink";

interface BottomNavProps {
  initialIsLoggedIn?: boolean;
}

export default function BottomNav({ initialIsLoggedIn }: BottomNavProps) {
  const pathname = usePathname();
  const [wishlistCount, setWishlistCount] = useState<number>(0);
  const [cartCount, setCartCount] = useState<number>(0);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(!!initialIsLoggedIn);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  // Sync wishlist & cart badges
  useEffect(() => {
    const syncCounts = () => {
      setWishlistCount(getWishlist().length);
      setCartCount(getCartCount());
    };

    syncCounts();

    window.addEventListener(WISHLIST_UPDATED_EVENT, syncCounts);
    window.addEventListener(CART_UPDATED_EVENT, syncCounts);

    return () => {
      window.removeEventListener(WISHLIST_UPDATED_EVENT, syncCounts);
      window.removeEventListener(CART_UPDATED_EVENT, syncCounts);
    };
  }, []);

  // Check auth status
  useEffect(() => {
    // Cek admin cookie di client
    const hasAdmin =
      typeof document !== "undefined" &&
      document.cookie.includes("admin_session=adminootd_authenticated");

    setIsAdmin(hasAdmin);
    setIsLoggedIn(hasAdmin || !!initialIsLoggedIn);

    // Subscribe ke perubahan auth Supabase (untuk user biasa login/logout)
    const supabase = createClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event: AuthChangeEvent, session: Session | null) => {
        // Hanya update saat ada event eksplisit, bukan initial INITIAL_SESSION
        if (
          event === "SIGNED_IN" ||
          event === "SIGNED_OUT" ||
          event === "TOKEN_REFRESHED"
        ) {
          const adminNow =
            typeof document !== "undefined" &&
            document.cookie.includes("admin_session=adminootd_authenticated");
          setIsAdmin(adminNow);
          setIsLoggedIn(!!session?.user || adminNow);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [initialIsLoggedIn]);

  // Sembunyikan bottom nav di halaman auth atau admin jika diinginkan
  if (pathname?.startsWith("/auth") || pathname?.startsWith("/admin")) {
    return null;
  }

  const isHomeActive = pathname === "/";
  const isLacakActive = pathname === "/lacak";
  const isKeranjangActive = pathname === "/cart";
  const isFavoritActive = pathname === "/wishlist";
  const isAkunActive = pathname === "/protected" || pathname === "/auth/login";

  const accountHref = isAdmin ? "/admin/settings" : isLoggedIn ? "/protected" : "/auth/login";

  const navItems = [
    {
      id: "beranda",
      label: "Beranda",
      href: "/",
      icon: Home,
      isActive: isHomeActive,
      requiresAuth: false,
    },
    {
      id: "lacak",
      label: "Lacak",
      href: "/lacak",
      icon: MapPin,
      isActive: isLacakActive,
      requiresAuth: true,
    },
    {
      id: "keranjang",
      label: "Keranjang",
      href: "/cart",
      icon: ShoppingBag,
      isActive: isKeranjangActive,
      badge: cartCount > 0 ? (cartCount > 99 ? "99+" : cartCount) : null,
      requiresAuth: true,
    },
    {
      id: "favorit",
      label: "Favorit",
      href: "/wishlist",
      icon: Heart,
      isActive: isFavoritActive,
      badge: wishlistCount > 0 ? (wishlistCount > 99 ? "99+" : wishlistCount) : null,
      requiresAuth: true,
    },
    {
      id: "akun",
      label: isLoggedIn ? "Akun" : "Masuk",
      href: accountHref,
      icon: User,
      isActive: isAkunActive,
      requiresAuth: false,
    },
  ];

  return (
    <nav
      aria-label="Navigasi Bawah Mobile"
      className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-sm"
      style={{ filter: "drop-shadow(0 8px 24px rgba(0,0,0,0.18))" }}
    >
      <div className="grid grid-cols-5 items-center bg-white/96 backdrop-blur-2xl rounded-[2rem] border border-white/60 px-2 py-2 shadow-[0_2px_32px_rgba(0,0,0,0.12)]"
        style={{ paddingBottom: "max(8px, env(safe-area-inset-bottom, 8px))" }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.isActive;
          const linkClass = `flex flex-col items-center justify-center py-1.5 px-1 relative transition-all duration-200 group ${
            active ? "text-primary" : "text-foreground/70 hover:text-foreground"
          }`;

          const innerContent = (
            <>
              {/* Pill aktif */}
              <div
                className={`relative flex items-center justify-center rounded-2xl transition-all duration-200 ${
                  active
                    ? "bg-primary px-4 py-2 shadow-sm"
                    : "p-2 group-hover:bg-foreground/5"
                }`}
              >
                <Icon
                  className={`transition-all duration-200 ${
                    active
                      ? "h-5 w-5 stroke-[2.5] text-white"
                      : "h-5 w-5 stroke-[2] text-foreground/70"
                  } ${item.id === "favorit" && active ? "fill-white" : ""}`}
                />

                {/* Badge */}
                {item.badge !== null && item.badge !== undefined && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-0.5 rounded-full bg-primary text-white text-[9px] font-black flex items-center justify-center border-2 border-white shadow-sm">
                    {item.badge}
                  </span>
                )}
              </div>

              {/* Label */}
              <span
                className={`text-[10px] font-bold tracking-tight mt-1 leading-none ${
                  active ? "text-primary" : "text-foreground/70"
                }`}
              >
                {item.label}
              </span>
            </>
          );

          if (item.requiresAuth) {
            return (
              <GuestGuardLink
                key={item.id}
                href={item.href}
                isLoggedIn={isLoggedIn}
                className={linkClass}
              >
                {innerContent}
              </GuestGuardLink>
            );
          }

          return (
            <Link
              key={item.id}
              href={item.href}
              className={linkClass}
            >
              {innerContent}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
