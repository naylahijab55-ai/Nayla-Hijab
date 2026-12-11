"use client";

import React, { useEffect, useState } from "react";

interface NavbarClientWrapperProps {
  children: React.ReactNode;
}

/**
 * Floating Holographic Navbar — sticky frosted-glass header.
 * Pearl-white glassmorphism dengan hairline gradasi iridescent
 * yang menguat saat halaman di-scroll.
 */
export default function NavbarClientWrapper({ children }: NavbarClientWrapperProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 pt-[env(safe-area-inset-top,0px)] ${
        scrolled
          ? "bg-white/75 backdrop-blur-xl shadow-holo border-b border-white/60 py-0.5"
          : "bg-white/55 backdrop-blur-lg border-b border-white/40 py-0"
      }`}
    >
      {/* Hairline holografik di atas navbar */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-holo-gradient bg-[length:300%_100%] animate-holo-rotate opacity-70" />
      {children}
    </header>
  );
}
