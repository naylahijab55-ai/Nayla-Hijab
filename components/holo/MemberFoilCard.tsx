"use client";

import { useRef } from "react";
import { Sparkles, Gem, Crown, Award } from "lucide-react";

export type MemberTier = "Pearl" | "Rose Gold" | "Prism VIP";

export interface MemberFoilCardProps {
  name: string;
  tier: MemberTier;
  points: number;
  memberId: string;
  joinedAt?: string;
}

const TIER_STYLE: Record<MemberTier, { icon: typeof Gem; label: string; accent: string }> = {
  Pearl: { icon: Gem, label: "Pearl Member", accent: "rgba(142,197,252,0.55)" },
  "Rose Gold": { icon: Award, label: "Rose Gold Member", accent: "rgba(251,194,235,0.6)" },
  "Prism VIP": { icon: Crown, label: "Prism VIP", accent: "rgba(224,195,252,0.65)" },
};

/**
 * MemberFoilCard — kartu member digital bergaya holographic foil.
 * Kilau foil mengikuti posisi kursor (CSS vars --foil-x / --foil-y).
 */
export default function MemberFoilCard({
  name,
  tier,
  points,
  memberId,
  joinedAt,
}: MemberFoilCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const meta = TIER_STYLE[tier];
  const Icon = meta.icon;

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--foil-x", `${((e.clientX - rect.left) / rect.width) * 100}%`);
    el.style.setProperty("--foil-y", `${((e.clientY - rect.top) / rect.height) * 100}%`);
  };

  const progressToNext = Math.min(Math.round((points % 1000) / 10), 100);

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      className="foil-card group relative p-5 sm:p-6 text-foreground transition-transform duration-300 hover:-translate-y-1"
    >
      {/* Kilau mengikuti kursor */}
      <div className="foil-sheen opacity-70 group-hover:opacity-100" />

      {/* Iridescent hairline */}
      <div className="absolute inset-0 rounded-[1.75rem] border-gradient" />

      <div className="relative z-[3] flex flex-col gap-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/55">
              Nayla Hijab Member
            </p>
            <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold leading-tight">
              {name}
            </h3>
          </div>
          <div
            className="flex items-center gap-1.5 rounded-full border border-white/70 bg-white/60 px-3 py-1.5 backdrop-blur-md"
            style={{ boxShadow: `0 6px 18px -8px ${meta.accent}` }}
          >
            <Icon className="h-3.5 w-3.5 text-primary" />
            <span className="text-[10px] font-black uppercase tracking-wide">{meta.label}</span>
          </div>
        </div>

        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/55">
              Poin Loyalty
            </p>
            <p className="stat-number font-display text-3xl sm:text-4xl font-bold leading-none">
              {points.toLocaleString("id-ID")}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/55">
              Member ID
            </p>
            <p className="font-mono text-xs font-bold tracking-wider">{memberId}</p>
          </div>
        </div>

        {/* Progress ke tier berikutnya */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[10px] font-bold text-foreground/60">
            <span>Progress Tier</span>
            <span>{progressToNext}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/50">
            <div
              className="h-full rounded-full bg-holo-gradient bg-[length:300%_100%] animate-holo-rotate transition-all duration-700"
              style={{ width: `${progressToNext}%` }}
            />
          </div>
        </div>

        {joinedAt && (
          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-foreground/55">
            <Sparkles className="h-3 w-3 text-primary" />
            Bergabung sejak {joinedAt}
          </div>
        )}
      </div>
    </div>
  );
}
