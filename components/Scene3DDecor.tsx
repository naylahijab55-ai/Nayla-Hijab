"use client";

import { useEffect, useRef } from "react";

interface FloatingItem {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  swingAmplitude: number;
  swingSpeed: number;
  angle: number;
  angleSpeed: number;
  tilt: number;
  tiltSpeed: number;
  opacity: number;
  hue: number;
  type: "petal" | "sparkle" | "crystal" | "glowOrb";
}

/**
 * Efek Animasi Premium Nayla Hijab — versi adaptif performa.
 *
 * Desktop  : 65 partikel, 60 fps, interaksi mouse, shadow + gradien penuh.
 * Mobile   : 18 partikel, 30 fps, tanpa shadow, tanpa mouse listener,
 *            gradien hanya untuk petal (sparkle/crystal/orb pakai warna solid).
 * Reduced-motion : animasi dimatikan sepenuhnya.
 */
export default function Scene3DDecor() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    // Hormati preferensi aksesibilitas reduced-motion
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // ── Deteksi perangkat ──────────────────────────────────────────────────
    const isMobile =
      width < 768 ||
      (typeof navigator !== "undefined" &&
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));

    // Hemat lebih lanjut di layar sangat kecil (< 400px)
    const isTinyScreen = width < 400;

    const TARGET_FPS = isMobile ? 30 : 60;
    const FRAME_INTERVAL = 1000 / TARGET_FPS;
    let lastFrameTime = 0;

    const ITEM_COUNT = isTinyScreen ? 10 : isMobile ? 18 : 65;

    // ── Resize ────────────────────────────────────────────────────────────
    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize, { passive: true });

    // ── Mouse (hanya desktop) ─────────────────────────────────────────────
    const mouse = { x: -9999, y: -9999, radius: 180 };
    let handleMouseMove: ((e: MouseEvent) => void) | null = null;

    if (!isMobile) {
      handleMouseMove = (e: MouseEvent) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
      };
      window.addEventListener("mousemove", handleMouseMove, { passive: true });
    }

    // ── Buat partikel ─────────────────────────────────────────────────────
    const types: FloatingItem["type"][] = ["petal", "petal", "sparkle", "crystal", "glowOrb"];
    const items: FloatingItem[] = [];

    for (let i = 0; i < ITEM_COUNT; i++) {
      const type = types[i % types.length];
      items.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size:
          type === "petal"
            ? Math.random() * 12 + 10
            : type === "crystal"
            ? Math.random() * 8 + 6
            : Math.random() * 6 + 4,
        speedY: type === "petal" ? Math.random() * 0.7 + 0.4 : Math.random() * 0.4 + 0.2,
        speedX: (Math.random() - 0.5) * 0.5,
        swingAmplitude: Math.random() * 1.5 + 0.8,
        swingSpeed: Math.random() * 0.02 + 0.01,
        angle: Math.random() * Math.PI * 2,
        angleSpeed: (Math.random() - 0.5) * 0.03,
        tilt: Math.random() * Math.PI,
        tiltSpeed: Math.random() * 0.03 + 0.015,
        opacity: Math.random() * 0.35 + 0.65,
        // Hue pastel holografik: lavender → sky → rose (200–340)
        hue: Math.random() * 140 + 200,
        type,
      });
    }

    let time = 0;

    // ── Loop render ───────────────────────────────────────────────────────
    const render = (timestamp: number) => {
      animId = requestAnimationFrame(render);

      // Throttle FPS di mobile
      if (timestamp - lastFrameTime < FRAME_INTERVAL) return;
      lastFrameTime = timestamp;

      time += isMobile ? 0.012 : 0.015;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < items.length; i++) {
        const item = items[i];

        // Gerak dasar
        const wind = Math.sin(time + item.y * 0.005) * item.swingAmplitude;
        item.x += item.speedX + wind;
        item.y += item.speedY;
        item.angle += item.angleSpeed;
        item.tilt += item.tiltSpeed;

        // Interaksi mouse — hanya desktop
        if (!isMobile) {
          const dx = mouse.x - item.x;
          const dy = mouse.y - item.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < mouse.radius && dist > 0) {
            const force = (mouse.radius - dist) / mouse.radius;
            item.x -= (dx / dist) * force * 5;
            item.y -= (dy / dist) * force * 5;
            item.angle += force * 0.1;
          }
        }

        // Wrap posisi
        if (item.y > height + 40) { item.y = -30; item.x = Math.random() * width; }
        if (item.x > width + 40) item.x = -30;
        if (item.x < -40) item.x = width + 40;

        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(item.angle);

        const scaleY = Math.cos(item.tilt);
        ctx.scale(1, scaleY);

        if (item.type === "petal") {
          // ── Kelopak sutra emas ──
          ctx.beginPath();
          ctx.moveTo(0, -item.size);
          ctx.bezierCurveTo(
            item.size * 0.9, -item.size * 0.4,
            item.size * 0.9,  item.size * 0.7,
            0,                item.size * 1.1
          );
          ctx.bezierCurveTo(
            -item.size * 0.9, item.size * 0.7,
            -item.size * 0.9, -item.size * 0.4,
            0,                -item.size
          );

          if (isMobile) {
            // Warna solid — tidak ada gradient/shadow di mobile
            ctx.fillStyle = `hsla(${item.hue}, 82%, 80%, ${item.opacity * 0.9})`;
          } else {
            const grad = ctx.createLinearGradient(0, -item.size, 0, item.size);
            grad.addColorStop(0, `hsla(${item.hue}, 90%, 90%, ${item.opacity})`);
            grad.addColorStop(0.4, `hsla(${item.hue - 8}, 88%, 82%, ${item.opacity * 0.85})`);
            grad.addColorStop(1, `hsla(${item.hue - 18}, 85%, 74%, ${item.opacity * 0.6})`);
            ctx.fillStyle = grad;
            ctx.shadowColor = "rgba(160, 140, 240, 0.45)";
            ctx.shadowBlur = 12;
          }

          ctx.fill();

          // Urat tengah — hanya desktop
          if (!isMobile) {
            ctx.beginPath();
            ctx.moveTo(0, -item.size * 0.7);
            ctx.lineTo(0, item.size * 0.8);
            ctx.strokeStyle = `hsla(${item.hue + 10}, 100%, 92%, ${item.opacity * 0.4})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }

        } else if (item.type === "sparkle") {
          // ── Bintang kilau ──
          const s = item.size;
          const pulse = isMobile ? 1 : (Math.sin(time * 3 + item.x) + 1) * 0.3 + 0.7;

          ctx.beginPath();
          ctx.moveTo(0, -s * 1.6 * pulse);
          ctx.quadraticCurveTo(0, 0,  s * 1.6 * pulse, 0);
          ctx.quadraticCurveTo(0, 0,  0,                s * 1.6 * pulse);
          ctx.quadraticCurveTo(0, 0, -s * 1.6 * pulse, 0);
          ctx.quadraticCurveTo(0, 0,  0,               -s * 1.6 * pulse);

          ctx.fillStyle = `rgba(233, 222, 255, ${item.opacity * pulse})`;

          if (!isMobile) {
            ctx.shadowColor = "rgba(180, 160, 250, 0.9)";
            ctx.shadowBlur = 16;
          }

          ctx.fill();

        } else if (item.type === "crystal") {
          // ── Kristal berlian ──
          const cs = item.size;
          ctx.beginPath();
          ctx.moveTo(0, -cs);
          ctx.lineTo(cs * 0.7, 0);
          ctx.lineTo(0, cs);
          ctx.lineTo(-cs * 0.7, 0);
          ctx.closePath();

          if (isMobile) {
            ctx.fillStyle = `rgba(196, 176, 250, ${item.opacity * 0.7})`;
          } else {
            const crystalGrad = ctx.createLinearGradient(-cs, -cs, cs, cs);
            crystalGrad.addColorStop(0, `rgba(255, 255, 255, ${item.opacity * 0.95})`);
            crystalGrad.addColorStop(0.4, `rgba(224, 195, 252, ${item.opacity * 0.85})`);
            crystalGrad.addColorStop(0.7, `rgba(142, 197, 252, ${item.opacity * 0.7})`);
            crystalGrad.addColorStop(1, `rgba(251, 194, 235, ${item.opacity * 0.55})`);
            ctx.fillStyle = crystalGrad;
            ctx.shadowColor = "rgba(170, 150, 245, 0.6)";
            ctx.shadowBlur = 10;
          }

          ctx.fill();

        } else {
          // ── Orb cahaya ──
          const orbPulse = isMobile ? 1 : (Math.sin(time * 2 + item.y) + 1) * 0.25 + 0.8;
          const r = item.size * orbPulse;

          if (isMobile) {
            // Lingkaran solid ringan — tidak ada radialGradient
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(190, 170, 250, ${item.opacity * 0.32})`;
            ctx.fill();
          } else {
            const orbGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.8);
            orbGrad.addColorStop(0, `rgba(226, 210, 255, ${item.opacity})`);
            orbGrad.addColorStop(0.5, `rgba(142, 197, 252, ${item.opacity * 0.55})`);
            orbGrad.addColorStop(1, "rgba(170, 150, 245, 0)");

            ctx.beginPath();
            ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
            ctx.fillStyle = orbGrad;
            ctx.fill();
          }
        }

        ctx.restore();
      }
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      if (handleMouseMove) {
        window.removeEventListener("mousemove", handleMouseMove);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-10 h-full w-full"
      style={{ opacity: 0.95 }}
      aria-hidden
    />
  );
}
