"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import { Heart, ShoppingBag, Home, MapPin } from "lucide-react";
import { getWishlist, WISHLIST_UPDATED_EVENT } from "@/lib/wishlist";
import { getCartCount, CART_UPDATED_EVENT } from "@/lib/cart";
import { createClient } from "@/lib/supabase/client";
import GuestGuardLink from "@/components/GuestGuardLink";
import { openCartDrawer } from "@/components/holo/CartDrawer";

interface NavbarNavLinksProps {
  isLoggedIn: boolean;
}

export default function NavbarNavLinks({ isLoggedIn: initialIsLoggedIn }: NavbarNavLinksProps) {
  const pathname = usePathname();
  const [wishlistCount, setWishlistCount] = useState<number>(0);
  const [cartCount, setCartCount] = useState<number>(0);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(initialIsLoggedIn);

  // Sync auth state if client cookie/session changes
  useEffect(() => {
    setIsLoggedIn(initialIsLoggedIn);
  }, [initialIsLoggedIn]);

  useEffect(() => {
    const checkAuth = async () => {
      const hasAdmin =
        typeof document !== "undefined" &&
        document.cookie.includes("admin_session=adminootd_authenticated");
      if (hasAdmin) {
        setIsLoggedIn(true);
        return;
      }
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        setIsLoggedIn(true);
      }
    };
    checkAuth();
  }, [pathname]);

  useEffect(() => {
    const sync = () => {
      setWishlistCount(getWishlist().length);
      setCartCount(getCartCount());
    };
    sync();

    window.addEventListener(WISHLIST_UPDATED_EVENT, sync);
    window.addEventListener(CART_UPDATED_EVENT, sync);
    return () => {
      window.removeEventListener(WISHLIST_UPDATED_EVENT, sync);
      window.removeEventListener(CART_UPDATED_EVENT, sync);
    };
  }, []);

  const links: {
    href: string;
    label: string;
    icon: ComponentType<{ className?: string }>;
    isActive: boolean;
    badge?: string | number | null;
    requiresAuth: boolean;
    opensDrawer?: boolean;
  }[] = [
    {
      href: "/",
      label: "Beranda",
      icon: Home,
      isActive: pathname === "/",
      requiresAuth: false,
    },
    {
      href: "/lacak",
      label: "Lacak Lokasi",
      icon: MapPin,
      isActive: pathname === "/lacak",
      requiresAuth: true,
    },
    {
      href: "/cart",
      label: "Keranjang",
      icon: ShoppingBag,
      isActive: pathname === "/cart",
      badge: cartCount > 0 ? (cartCount > 99 ? "99+" : cartCount) : null,
      requiresAuth: true,
      opensDrawer: true,
    },
    {
      href: "/wishlist",
      label: "Favorit",
      icon: Heart,
      isActive: pathname === "/wishlist",
      badge: wishlistCount > 0 ? (wishlistCount > 99 ? "99+" : wishlistCount) : null,
      requiresAuth: true,
    },
  ];

  return (
    <div className="hidden md:flex items-center gap-1.5 lg:gap-2">
      {links.map((item) => {
        const Icon = item.icon;
        const active = item.isActive;
        const linkClasses = `relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-200 ${
          active
            ? "text-white shadow-holo-sm scale-105 [background-image:linear-gradient(120deg,#A88CF5,#8EC5FC)] border border-white/40"
            : "text-foreground/80 hover:text-foreground hover:bg-primary/10"
        }`;

        const innerContent = (
          <>
            <Icon
              className={`h-4 w-4 ${
                active ? "stroke-[2.5]" : "stroke-[2]"
              } ${item.href === "/wishlist" && active ? "fill-white" : ""}`}
            />
            <span>{item.label}</span>

            {item.badge !== null && item.badge !== undefined && (
              <span
                className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-black leading-none ${
                  active
                    ? "bg-white text-primary"
                    : "bg-primary text-white"
                }`}
              >
                {item.badge}
              </span>
            )}
          </>
        );

        if (item.opensDrawer) {
          return (
            <button
              key={item.href}
              type="button"
              onClick={openCartDrawer}
              aria-label="Buka keranjang"
              className={linkClasses}
            >
              {innerContent}
            </button>
          );
        }

        if (item.requiresAuth) {
          return (
            <GuestGuardLink
              key={item.href}
              href={item.href}
              isLoggedIn={isLoggedIn}
              className={linkClasses}
            >
              {innerContent}
            </GuestGuardLink>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className={linkClasses}
          >
            {innerContent}
          </Link>
        );
      })}
    </div>
  );
}
