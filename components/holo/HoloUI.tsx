"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/* ══════════════════════════════════════════════════════════════
   HOLOGRAPHIC UI PRIMITIVES
   Fondasi komponen bergaya Soft Iridescent Luxury untuk Nayla Hijab.
   Semua komponen memakai palet holografik + micro-interaction halus.
   ══════════════════════════════════════════════════════════════ */

/* ─────────────────────────────────────────────
   GlassSurface — kartu kaca putih mutiara
   ───────────────────────────────────────────── */
export interface GlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Aktifkan efek lift saat hover */
  interactive?: boolean;
  /** Tampilkan bingkai gradasi holografik animatif */
  iridescent?: boolean;
  /** Sudut membulat */
  radius?: "md" | "lg" | "xl" | "2xl" | "3xl";
}

const radiusMap: Record<NonNullable<GlassSurfaceProps["radius"]>, string> = {
  md: "rounded-xl",
  lg: "rounded-2xl",
  xl: "rounded-3xl",
  "2xl": "rounded-[2rem]",
  "3xl": "rounded-[2.5rem]",
};

export function GlassSurface({
  children,
  className,
  interactive = false,
  iridescent = false,
  radius = "xl",
  ...props
}: GlassSurfaceProps) {
  return (
    <motion.div
      whileHover={interactive ? { y: -6, scale: 1.005 } : undefined}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      className={cn(
        "holo-glass relative overflow-hidden",
        radiusMap[radius],
        iridescent && "holo-border",
        className
      )}
      {...(props as unknown as React.ComponentProps<typeof motion.div>)}
    >
      {children}
    </motion.div>
  );
}

/* ─────────────────────────────────────────────
   HoloButton — CTA iridescent glossy + shimmer
   ───────────────────────────────────────────── */
export interface HoloButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "glass" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  /** Ikon di kiri/kanan (lucide component) */
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  /** Tampilkan kilau shimmer berjalan */
  shimmer?: boolean;
}

const buttonSizeMap: Record<NonNullable<HoloButtonProps["size"]>, string> = {
  sm: "px-4 py-2 text-xs gap-1.5",
  md: "px-5 py-2.5 text-sm gap-2",
  lg: "px-7 py-3.5 text-sm sm:text-base gap-2.5",
};

export function HoloButton({
  children,
  className,
  variant = "primary",
  size = "md",
  leadingIcon,
  trailingIcon,
  shimmer = false,
  type = "button",
  ...props
}: HoloButtonProps) {
  const base =
    "relative inline-flex items-center justify-center rounded-full font-extrabold tracking-tight transition-all duration-200 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 select-none";

  const variants: Record<NonNullable<HoloButtonProps["variant"]>, string> = {
    primary:
      "cartoon-btn text-white shadow-holo-btn",
    glass:
      "border border-white/70 bg-white/60 backdrop-blur-xl text-foreground shadow-holo-sm hover:bg-white/80",
    outline:
      "border border-primary/30 bg-white/50 text-primary hover:bg-primary/5 shadow-holo-sm",
    ghost:
      "text-foreground/70 hover:text-foreground hover:bg-black/5",
  };

  return (
    <button
      type={type}
      className={cn(
        base,
        variants[variant],
        buttonSizeMap[size],
        shimmer && "shimmer",
        className
      )}
      {...props}
    >
      {leadingIcon && <span className="shrink-0">{leadingIcon}</span>}
      <span>{children}</span>
      {trailingIcon && <span className="shrink-0">{trailingIcon}</span>}
    </button>
  );
}

/* ─────────────────────────────────────────────
   HoloBadge — lencana prism / status
   ───────────────────────────────────────────── */
export interface HoloBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "prism" | "soft" | "outline" | "success" | "warning" | "danger";
  size?: "sm" | "md";
}

export function HoloBadge({
  children,
  className,
  variant = "soft",
  size = "sm",
  ...props
}: HoloBadgeProps) {
  const variants: Record<NonNullable<HoloBadgeProps["variant"]>, string> = {
    prism:
      "text-white border border-white/40 shadow-holo-sm [background-image:linear-gradient(120deg,#b79cf7,#8ec5fc,#fbc2eb)]",
    soft: "bg-secondary text-secondary-foreground border border-border",
    outline: "bg-white/60 text-foreground/70 border border-border backdrop-blur",
    success: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    warning: "bg-amber-50 text-amber-700 border border-amber-200",
    danger: "bg-red-50 text-red-600 border border-red-200",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full font-black uppercase tracking-wide",
        size === "sm" ? "px-2.5 py-0.5 text-[10px]" : "px-3 py-1 text-xs",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

/* ─────────────────────────────────────────────
   HoloAura — dekorasi aurora pastel di belakang konten
   ───────────────────────────────────────────── */
export function HoloAura({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <div
        className="absolute -top-24 -left-16 h-[420px] w-[420px] rounded-full opacity-70 blur-[70px]"
        style={{
          background:
            "radial-gradient(circle at 40% 40%, rgba(224,195,252,0.7), rgba(142,197,252,0.35) 55%, transparent 75%)",
          animation: "holo-aura-drift 16s ease-in-out infinite",
        }}
      />
      <div
        className="absolute -bottom-28 -right-10 h-[460px] w-[460px] rounded-full opacity-60 blur-[80px]"
        style={{
          background:
            "radial-gradient(circle at 60% 50%, rgba(251,194,235,0.6), rgba(166,255,203,0.3) 55%, transparent 78%)",
          animation: "holo-aura-drift 20s ease-in-out infinite reverse",
        }}
      />
    </div>
  );
}

/* ─────────────────────────────────────────────
   SectionHeading — judul serif + eyebrow
   ───────────────────────────────────────────── */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "space-y-2.5",
        align === "center" ? "text-center mx-auto max-w-2xl" : "text-left",
        className
      )}
    >
      {eyebrow && (
        <HoloBadge variant="prism" size="sm" className="mx-auto">
          {eyebrow}
        </HoloBadge>
      )}
      <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground">
        {title}
      </h2>
      {subtitle && (
        <p className="text-sm sm:text-base font-medium text-muted-foreground leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
}
