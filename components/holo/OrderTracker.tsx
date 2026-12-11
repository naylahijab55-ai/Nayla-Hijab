"use client";

import { Check, PackageCheck, Truck, Home, CreditCard } from "lucide-react";
import type { ComponentType } from "react";

export interface TrackStep {
  key: string;
  label: string;
  date?: string;
  icon: ComponentType<{ className?: string }>;
}

export const DEFAULT_TRACK_STEPS: TrackStep[] = [
  { key: "paid", label: "Pembayaran", icon: CreditCard },
  { key: "packed", label: "Dikemas", icon: PackageCheck },
  { key: "shipped", label: "Dikirim", icon: Truck },
  { key: "delivered", label: "Diterima", icon: Home },
];

interface OrderTrackerProps {
  /** Index step yang sedang aktif (0-based). Step < active dianggap selesai. */
  activeIndex: number;
  steps?: TrackStep[];
}

/**
 * OrderTracker — stepper pelacakan dengan garis progres gradasi holografik.
 * Horizontal di layar lebar, tetap terbaca di mobile.
 */
export default function OrderTracker({ activeIndex, steps = DEFAULT_TRACK_STEPS }: OrderTrackerProps) {
  const progress = steps.length > 1 ? (activeIndex / (steps.length - 1)) * 100 : 0;
  const lineWidth = `${progress * 0.84}%`;

  return (
    <div className="relative px-1 py-2">
      {/* Garis dasar */}
      <div className="absolute left-[8%] right-[8%] top-[18px] h-[3px] rounded-full bg-white/60" />
      {/* Garis progres holografik */}
      <div
        className="absolute left-[8%] top-[18px] h-[3px] rounded-full bg-holo-gradient bg-[length:300%_100%] animate-holo-rotate transition-all duration-700"
        style={{ width: lineWidth }}
      />

      <div className="relative grid grid-cols-4 gap-1">
        {steps.map((step, idx) => {
          const done = idx < activeIndex;
          const current = idx === activeIndex;
          const Icon = step.icon;
          const active = done || current;

          return (
            <div key={step.key} className="flex flex-col items-center text-center">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-300 ${
                  active
                    ? "border-white/50 text-white shadow-holo-sm [background-image:linear-gradient(120deg,#A88CF5,#8EC5FC)]"
                    : "border-white/70 bg-white/70 text-foreground/40"
                } ${current ? "scale-110 ring-2 ring-primary/30" : ""}`}
              >
                {done ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </div>
              <span
                className={`mt-2 text-[10px] sm:text-[11px] font-bold leading-tight ${
                  active ? "text-foreground" : "text-foreground/45"
                }`}
              >
                {step.label}
              </span>
              {step.date && (
                <span className="mt-0.5 text-[9px] font-medium text-muted-foreground">
                  {step.date}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
