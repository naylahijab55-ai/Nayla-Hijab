"use client";

import { useMemo, useState } from "react";

export interface SalesPoint {
  label: string;
  value: number;
}

const VB_W = 720;
const VB_H = 260;
const PAD_X = 16;
const PAD_TOP = 24;
const PAD_BOTTOM = 34;

/**
 * SalesChart — area chart halus dengan gradient fill holografik
 * (lavender → sky) dan tooltip bergaya glassmorphism.
 * Dibuat dengan SVG murni agar tanpa dependensi tambahan.
 */
export default function SalesChart({
  data,
  height = 260,
}: {
  data: SalesPoint[];
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);

  const { points, areaPath, linePath, maxVal } = useMemo(() => {
    const max = Math.max(...data.map((d) => d.value), 1);
    const innerW = VB_W - PAD_X * 2;
    const innerH = VB_H - PAD_TOP - PAD_BOTTOM;

    const pts = data.map((d, i) => {
      const x = PAD_X + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
      const y = PAD_TOP + innerH - (d.value / max) * innerH;
      return { x, y, ...d };
    });

    // Kurva halus (Catmull-Rom → bezier sederhana)
    const line = pts
      .map((p, i) => {
        if (i === 0) return `M ${p.x} ${p.y}`;
        const prev = pts[i - 1];
        const cx = (prev.x + p.x) / 2;
        return `C ${cx} ${prev.y} ${cx} ${p.y} ${p.x} ${p.y}`;
      })
      .join(" ");

    const area = `${line} L ${pts[pts.length - 1].x} ${VB_H - PAD_BOTTOM} L ${pts[0].x} ${
      VB_H - PAD_BOTTOM
    } Z`;

    return { points: pts, areaPath: area, linePath: line, maxVal: max };
  }, [data]);

  return (
    <div className="w-full" style={{ height }}>
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="none"
        className="h-full w-full overflow-visible"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="holoArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A88CF5" stopOpacity="0.42" />
            <stop offset="55%" stopColor="#8EC5FC" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#8EC5FC" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="holoLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#B79CF7" />
            <stop offset="50%" stopColor="#8EC5FC" />
            <stop offset="100%" stopColor="#FBC2EB" />
          </linearGradient>
        </defs>

        {/* Gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = PAD_TOP + (VB_H - PAD_TOP - PAD_BOTTOM) * t;
          return (
            <line
              key={t}
              x1={PAD_X}
              x2={VB_W - PAD_X}
              y1={y}
              y2={y}
              stroke="rgba(150,130,235,0.12)"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
          );
        })}

        {/* Area + Line */}
        <path d={areaPath} fill="url(#holoArea)" />
        <path
          d={linePath}
          fill="none"
          stroke="url(#holoLine)"
          strokeWidth="3"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* Points + hover targets */}
        {points.map((p, i) => (
          <g key={p.label}>
            <circle
              cx={p.x}
              cy={p.y}
              r={hover === i ? 6 : 4}
              fill="#ffffff"
              stroke={hover === i ? "#8B7CF6" : "#A88CF5"}
              strokeWidth="2.5"
              className="transition-all duration-200"
            />
            <rect
              x={p.x - (VB_W - PAD_X * 2) / data.length / 2}
              y={0}
              width={(VB_W - PAD_X * 2) / data.length}
              height={VB_H}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          </g>
        ))}
      </svg>

      {/* Labels bawah */}
      <div className="-mt-4 flex justify-between px-1">
        {data.map((d, i) => (
          <span
            key={d.label}
            className={`text-[10px] font-bold uppercase tracking-wide transition-colors ${
              hover === i ? "text-primary" : "text-muted-foreground"
            }`}
          >
            {d.label}
          </span>
        ))}
      </div>

      {/* Ringkasan + tooltip nilai titik aktif */}
      <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
        <span>
          Puncak: <span className="text-foreground">Rp {maxVal.toLocaleString("id-ID")}rb</span>
        </span>
        {hover !== null && (
          <span className="holo-glass rounded-full px-3 py-1 text-[11px] font-bold text-foreground">
            {data[hover].label}: Rp {data[hover].value.toLocaleString("id-ID")}rb
          </span>
        )}
      </div>
    </div>
  );
}
