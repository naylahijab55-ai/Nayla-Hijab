"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ChevronRight, ShieldCheck, MessageCircle, Award, Sparkles } from "lucide-react";

/**
 * HeroHolographic — Hero storefront Nayla Hijab.
 * Animated pastel aura di balik foto model, headline serif elegan,
 * CTA iridescent pill, dan floating glass badges.
 */
export default function HeroHolographic() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    // Parallax scroll hanya di desktop & tanpa reduced-motion.
    // Di mobile di-skip agar tidak memicu re-render tiap frame scroll.
    const mq = window.matchMedia("(min-width: 769px) and (prefers-reduced-motion: no-preference)");
    if (!mq.matches) return;

    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollY(window.scrollY);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const progress = Math.min(Math.max(scrollY / 700, 0), 1);

  const scrollToFeed = () => {
    document.getElementById("koleksi-hijab")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      ref={containerRef}
      className="hero-mesh relative w-full overflow-hidden rounded-[2.5rem] border border-white/70 bg-white/55 px-4 sm:px-8 py-14 sm:py-20 my-3 sm:my-6 shadow-holo backdrop-blur-xl"
    >
      {/* ── Animated holo aura di balik konten ── */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="hero-orb absolute -top-32 -left-24 h-[460px] w-[460px] rounded-full blur-[44px] sm:blur-[90px] opacity-70"
          style={{
            background:
              "radial-gradient(circle at 40% 40%, rgba(224,195,252,0.75), rgba(142,197,252,0.35) 55%, transparent 76%)",
            animation: "holo-aura-drift 18s ease-in-out infinite",
            transform: `translate3d(${progress * 40}px, ${progress * 50}px, 0)`,
          }}
        />
        <div
          className="hero-orb absolute -bottom-28 -right-20 h-[500px] w-[500px] rounded-full blur-[50px] sm:blur-[100px] opacity-60"
          style={{
            background:
              "radial-gradient(circle at 60% 50%, rgba(251,194,235,0.7), rgba(166,255,203,0.32) 55%, transparent 78%)",
            animation: "holo-aura-drift 22s ease-in-out infinite reverse",
            transform: `translate3d(-${progress * 45}px, -${progress * 36}px, 0)`,
          }}
        />
        {/* Hairline mesh halus */}
        <div className="absolute inset-0 bg-[radial-gradient(rgba(150,130,235,0.14)_1px,transparent_1px)] [background-size:26px_26px] opacity-40" />
      </div>

      <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center text-center">
        {/* Headline serif */}
        <h1
          className="font-display text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight leading-[1.06] text-foreground text-balance transition-transform duration-500"
          style={{ transform: `translateY(${progress * -18}px)` }}
        >
          Keanggunan Sejati <br />
          <span className="gradient-text">Nayla Hijab</span>
        </h1>

        <p
          className="mt-5 max-w-2xl text-sm sm:text-base md:text-lg font-medium text-muted-foreground leading-relaxed transition-transform duration-500"
          style={{ transform: `translateY(${progress * -8}px)` }}
        >
          Sentuhan sutra premium, jahitan presisi, dan kenyamanan sempurna. Koleksi pashmina,
          segi empat, dan busana muslimah kontemporer yang memancarkan pesona santun dan berkelas.
        </p>

        {/* Visual centerpiece — orb logo dengan aura holografik */}
        <div
          className="relative my-8 sm:my-11 flex h-48 w-48 sm:h-64 sm:w-64 items-center justify-center transition-transform duration-700 ease-out"
          style={{
            transform: `scale(${1 - progress * 0.12}) rotate(${progress * 8}deg) translateY(${progress * 22}px)`,
          }}
        >
          <div className="absolute inset-0 animate-pulse-ring rounded-full" />
          <div className="absolute -inset-3 rounded-full border border-white/70 blur-[2px]" />
          <div
            className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-white/80 p-2 shadow-holo-lg backdrop-blur-xl"
            style={{
              backgroundImage:
                "linear-gradient(135deg, rgba(224,195,252,0.85), rgba(142,197,252,0.7), rgba(251,194,235,0.8))",
            }}
          >
            <img
              src="/logo-icon.png"
              alt="Nayla Hijab Icon"
              className="h-full w-full rounded-full object-contain filter drop-shadow-[0_8px_20px_rgba(150,130,235,0.35)] transition-transform duration-500 hover:scale-105"
            />
          </div>

          {/* Floating glass badges */}
          <div className="absolute -left-4 top-6 hidden sm:block animate-hero-badge">
            <div className="badge-float flex items-center gap-2 rounded-2xl px-3.5 py-2">
              <Award className="h-4 w-4 text-primary" />
              <span className="text-[11px] font-black text-foreground">Premium Silk &amp; Voal</span>
            </div>
          </div>
          <div className="absolute -right-6 bottom-8 hidden sm:block animate-hero-badge-2">
            <div className="badge-float flex items-center gap-2 rounded-2xl px-3.5 py-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-[11px] font-black text-foreground">100% Original</span>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="flex w-full flex-col items-center justify-center gap-3.5 sm:flex-row">
          <button
            onClick={scrollToFeed}
            className="cartoon-btn shimmer flex w-full items-center justify-center gap-2 px-8 py-4 text-sm tracking-wide text-white sm:w-auto"
          >
            <span>Jelajahi Koleksi</span>
            <ArrowDown className="h-4 w-4" />
          </button>

          <Link
            href="/about"
            className="flex w-full items-center justify-center gap-2 rounded-full border border-white/70 bg-white/60 px-8 py-4 text-sm font-bold tracking-wide text-foreground backdrop-blur-xl transition-all hover:bg-white/85 hover:text-primary sm:w-auto"
          >
            <span>Tentang Brand</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Value pillars — glass cards */}
        <div className="mt-12 grid w-full max-w-4xl grid-cols-1 gap-4 border-t border-white/60 pt-8 text-left sm:mt-16 sm:grid-cols-3 sm:gap-6">
          {[
            { icon: Award, title: "Bahan Premium Silk", desc: "Adem, lembut, mudah dibentuk" },
            { icon: ShieldCheck, title: "Jaminan Mutu 100%", desc: "Kualitas teruji & garansi retur" },
            { icon: MessageCircle, title: "Pemesanan WhatsApp", desc: "Pemesanan lewat WhatsApp saja" },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="holo-glass flex items-center gap-3.5 rounded-2xl p-4 transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/70 bg-white/70 text-primary shadow-holo-sm">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs font-black text-foreground">{title}</h4>
                <p className="text-[11px] font-medium text-muted-foreground">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
