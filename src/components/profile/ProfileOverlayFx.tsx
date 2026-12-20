"use client";

import React, { useEffect, useRef } from "react";
import type { ProfileConfig } from "@/lib/types";

type OverlayEffect = NonNullable<ProfileConfig["appearance"]["overlayEffect"]>;

interface Props {
  effect: OverlayEffect;
  opacity?: number;
  accentColor: string;
  secondaryColor?: string;
  gridSpacing?: number;
  contained?: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || "").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [255, 255, 255];
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

/**
 * Full-surface ambient overlay effects (shooting stars, aurora, fireflies,
 * bokeh, tech grid and film grain). Rendered behind the profile card and
 * inside preview containers without intercepting pointer input.
 */
export function ProfileOverlayFx({
  effect,
  opacity = 0.7,
  accentColor,
  secondaryColor = "#FFFFFF",
  gridSpacing = 56,
  contained = false,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const palette = useRef({ primary: hexToRgb(accentColor), secondary: hexToRgb(secondaryColor) });
  palette.current = { primary: hexToRgb(accentColor), secondary: hexToRgb(secondaryColor) };

  useEffect(() => {
    if (effect === "none" || effect === "grid") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let raf = 0;
    let w = 0;
    let h = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      w = Math.max(1, parent ? parent.clientWidth : window.innerWidth);
      h = Math.max(1, parent ? parent.clientHeight : window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    type AmbientStar = {
      nx: number;
      ny: number;
      r: number;
      baseAlpha: number;
      speed: number;
      phase: number;
      sparkle: boolean;
    };
    type MeteorSpark = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      r: number;
    };
    type ShootingStar = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      speed: number;
      len: number;
      width: number;
      age: number;
      duration: number;
      cooldown: number;
      sparkTimer: number;
    };
    type Firefly = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      phase: number;
    };
    type Bokeh = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      alpha: number;
      phase: number;
    };

    const ambientStars: AmbientStar[] = Array.from({ length: 38 }, (_, idx) => ({
      nx: Math.random(),
      ny: Math.random() * 0.88,
      r: idx < 7 ? 1.15 + Math.random() * 0.65 : 0.45 + Math.random() * 0.75,
      baseAlpha: idx < 7 ? 0.48 + Math.random() * 0.34 : 0.16 + Math.random() * 0.34,
      speed: 0.7 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      sparkle: idx < 6,
    }));

    const spawnMeteor = (initialDelay: number): ShootingStar => {
      // Consistent graceful diagonal across the full viewport from top or left edge to opposite edge
      const angleDeg = 26 + Math.random() * 14;
      const rad = (angleDeg * Math.PI) / 180;
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);
      const len = 115 + Math.random() * 110;
      const speed = 460 + Math.random() * 240; // px/sec — crisp celestial glide across full width

      // Spawn along top edge or left edge so every star crosses cleanly corner-to-corner / edge-to-edge
      const fromTop = Math.random() < 0.56;
      const startX = fromTop ? Math.random() * w * 0.78 : -28;
      const startY = fromTop ? -28 : Math.random() * h * 0.62;

      // Exact travel distance until the entire tail exits past the opposite edge
      const distToRight = (w + len + 64 - startX) / dx;
      const distToBottom = (h + len + 64 - startY) / dy;
      const travelDist = Math.max(Math.min(distToRight, distToBottom), 240);
      const duration = Math.max(1.15, travelDist / speed);

      return {
        x: startX,
        y: startY,
        vx: dx * speed,
        vy: dy * speed,
        speed,
        len,
        width: 1.35 + Math.random() * 0.85,
        age: 0,
        duration,
        cooldown: initialDelay,
        sparkTimer: 0,
      };
    };

    const meteors: ShootingStar[] = [
      spawnMeteor(0.15),
      spawnMeteor(0.95),
      spawnMeteor(1.95),
      spawnMeteor(3.05),
      spawnMeteor(4.15),
    ];
    const sparks: MeteorSpark[] = [];

    const fireflies: Firefly[] = Array.from({ length: 42 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.35) * 0.28,
      vy: (Math.random() - 0.5) * 0.22,
      r: 1.4 + Math.random() * 2.4,
      phase: Math.random() * Math.PI * 2,
    }));

    const bokeh: Bokeh[] = Array.from({ length: 22 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.18,
      vy: -(0.12 + Math.random() * 0.24),
      r: 28 + Math.random() * 86,
      alpha: 0.04 + Math.random() * 0.09,
      phase: Math.random() * Math.PI * 2,
    }));

    const auroraBands = [
      { x: 0.18, y: 0.34, r: 0.62, sx: 0.045, sy: 0.025, phase: 0 },
      { x: 0.62, y: 0.28, r: 0.56, sx: 0.035, sy: 0.032, phase: 2.1 },
      { x: 0.84, y: 0.62, r: 0.5, sx: 0.05, sy: 0.02, phase: 4.2 },
    ];

    const drawGrain = () => {
      ctx.clearRect(0, 0, w, h);
      const step = 2;
      const cols = Math.ceil(w / step);
      const rows = Math.ceil(h / step);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const v = Math.random();
          if (v > 0.62) {
            ctx.fillStyle = `rgba(255,255,255,${((v - 0.62) * 0.32).toFixed(3)})`;
            ctx.fillRect(x * step, y * step, step, step);
          }
        }
      }
    };

    let lastTime = 0;

    const draw = (t: number) => {
      const [ar, ag, ab] = palette.current.primary;
      const [sr, sg, sb] = palette.current.secondary;
      const second = `${sr},${sg},${sb}`;
      const sec = t * 0.001;
      const dt = lastTime > 0 ? Math.min(0.05, Math.max(0.001, (t - lastTime) * 0.001)) : 1 / 60;
      lastTime = t;
      ctx.clearRect(0, 0, w, h);

      if (effect === "aurora") {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (const band of auroraBands) {
          const cx = (band.x + Math.sin(sec * band.sx + band.phase) * 0.12) * w;
          const cy = (band.y + Math.cos(sec * band.sy + band.phase) * 0.08) * h;
          const r = band.r * Math.max(w, h) * 0.62;
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
          g.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.16)`);
          g.addColorStop(0.35, `rgba(${second}, 0.09)`);
          g.addColorStop(0.68, `rgba(${ar}, ${Math.round(ag * 0.8)}, ${Math.round(ab * 0.9)}, 0.04)`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(cx, cy, r * 1.25, r * 0.62, Math.sin(sec * 0.12 + band.phase) * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (effect === "shooting-stars") {
        ctx.save();

        // 1. Subtle twinkling ambient night starfield
        for (let i = 0; i < ambientStars.length; i++) {
          const st = ambientStars[i];
          const sx = st.nx * w;
          const sy = st.ny * h;
          const twinkle = reduced
            ? 0.8
            : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(sec * st.speed + st.phase));
          const alpha = st.baseAlpha * twinkle;

          ctx.fillStyle = `rgba(${second}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
          ctx.fill();

          if (st.sparkle && alpha > 0.32) {
            const arm = st.r * 3.8 * twinkle;
            const gStar = ctx.createRadialGradient(sx, sy, 0, sx, sy, arm);
            gStar.addColorStop(0, `rgba(${second}, ${(alpha * 0.55).toFixed(3)})`);
            gStar.addColorStop(0.45, `rgba(${ar}, ${ag}, ${ab}, ${(alpha * 0.22).toFixed(3)})`);
            gStar.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = gStar;
            ctx.beginPath();
            ctx.arc(sx, sy, arm, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 2. Graceful staggered shooting stars crossing the entire viewport edge-to-edge
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < meteors.length; i++) {
          const m = meteors[i];

          const dirX = m.vx / m.speed;
          const dirY = m.vy / m.speed;

          if (reduced) {
            // Static serene constellation snapshot for reduced motion
            if (i >= 2) continue;
            m.cooldown = 0;
            m.age = m.duration * 0.45;
            m.x = i === 0 ? w * 0.34 : w * 0.72;
            m.y = i === 0 ? h * 0.32 : h * 0.58;
          } else {
            if (m.cooldown > 0) {
              m.cooldown -= dt;
              continue;
            }
            m.age += dt;
            m.x += m.vx * dt;
            m.y += m.vy * dt;

            const currentTailX = m.x - dirX * m.len;
            const currentTailY = m.y - dirY * m.len;
            if (m.age >= m.duration || currentTailX > w + 48 || currentTailY > h + 48) {
              meteors[i] = spawnMeteor(0.6 + Math.random() * 2.2);
              continue;
            }
          }

          const progress = Math.max(0, Math.min(1, m.age / m.duration));
          // Flat-top envelope: crisp entry fade-in, stays 100% luminous across the entire screen, exits past opposite edge
          let env = 1;
          if (progress < 0.06) {
            env = progress / 0.06;
          } else if (progress > 0.94) {
            env = (1 - progress) / 0.06;
          }
          if (env <= 0.01) continue;

          const perpX = -dirY;
          const perpY = dirX;
          const activeLen = m.len * (0.72 + 0.28 * env);
          const tailX = m.x - dirX * activeLen;
          const tailY = m.y - dirY * activeLen;

          // Emit delicate fading stardust sparks near the head
          if (!reduced && env > 0.35 && sparks.length < 36) {
            m.sparkTimer += dt;
            if (m.sparkTimer >= 0.045) {
              m.sparkTimer = 0;
              sparks.push({
                x: m.x - dirX * (4 + Math.random() * 14) + (Math.random() - 0.5) * 3,
                y: m.y - dirY * (4 + Math.random() * 14) + (Math.random() - 0.5) * 3,
                vx: -dirX * (16 + Math.random() * 24) + (Math.random() - 0.5) * 14,
                vy: -dirY * (16 + Math.random() * 24) + (Math.random() - 0.5) * 14,
                life: 0,
                maxLife: 0.25 + Math.random() * 0.28,
                r: 0.55 + Math.random() * 0.65,
              });
            }
          }

          // Outer soft atmospheric aura trail
          const auraGrad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
          auraGrad.addColorStop(0, "rgba(0,0,0,0)");
          auraGrad.addColorStop(0.55, `rgba(${ar}, ${ag}, ${ab}, ${(0.14 * env).toFixed(3)})`);
          auraGrad.addColorStop(0.88, `rgba(${ar}, ${ag}, ${ab}, ${(0.34 * env).toFixed(3)})`);
          auraGrad.addColorStop(1, `rgba(${second}, ${(0.45 * env).toFixed(3)})`);
          ctx.strokeStyle = auraGrad;
          ctx.lineWidth = m.width * 3.4;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(m.x, m.y);
          ctx.stroke();

          // Razor-tapered needle core polygon (widest at head, pin-sharp 0px tip at tail)
          const coreGrad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
          coreGrad.addColorStop(0, "rgba(255,255,255,0)");
          coreGrad.addColorStop(0.45, `rgba(${ar}, ${ag}, ${ab}, ${(0.28 * env).toFixed(3)})`);
          coreGrad.addColorStop(0.82, `rgba(${second}, ${(0.72 * env).toFixed(3)})`);
          coreGrad.addColorStop(1, `rgba(255, 255, 255, ${(0.96 * env).toFixed(3)})`);
          const halfW = m.width * 0.72;
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(m.x + perpX * halfW, m.y + perpY * halfW);
          ctx.lineTo(m.x + dirX * 2.5, m.y + dirY * 2.5);
          ctx.lineTo(m.x - perpX * halfW, m.y - perpY * halfW);
          ctx.closePath();
          ctx.fill();

          // Soft radial head halo
          const haloR = m.width * 7.5;
          const halo = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, haloR);
          halo.addColorStop(0, `rgba(255, 255, 255, ${(0.9 * env).toFixed(3)})`);
          halo.addColorStop(0.25, `rgba(${second}, ${(0.55 * env).toFixed(3)})`);
          halo.addColorStop(0.55, `rgba(${ar}, ${ag}, ${ab}, ${(0.24 * env).toFixed(3)})`);
          halo.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(m.x, m.y, haloR, 0, Math.PI * 2);
          ctx.fill();

          // Delicate 4-point celestial star glint on head
          const glintLen = m.width * 5.2 * env;
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.65 * env).toFixed(3)})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(m.x - glintLen, m.y);
          ctx.lineTo(m.x + glintLen, m.y);
          ctx.moveTo(m.x, m.y - glintLen);
          ctx.lineTo(m.x, m.y + glintLen);
          ctx.stroke();
        }

        // 3. Update & render subtle trailing stardust sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            sparks.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          const a = (1 - sp.life / sp.maxLife) * 0.65;
          ctx.fillStyle = `rgba(${second}, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r * (1 - (sp.life / sp.maxLife) * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      } else if (effect === "fireflies") {
        ctx.save();
        for (const f of fireflies) {
          if (!reduced) {
            f.x += f.vx + Math.sin(sec * 0.7 + f.phase) * 0.16;
            f.y += f.vy + Math.cos(sec * 0.55 + f.phase) * 0.12;
            if (f.x < -20) f.x = w + 20;
            if (f.x > w + 20) f.x = -20;
            if (f.y < -20) f.y = h + 20;
            if (f.y > h + 20) f.y = -20;
          }
          const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(sec * 1.8 + f.phase));
          ctx.globalAlpha = 0.55 * pulse;
          const glow = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 7);
          glow.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.85)`);
          glow.addColorStop(0.35, `rgba(${ar}, ${ag}, ${ab}, 0.28)`);
          glow.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(${second},0.9)`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (effect === "bokeh") {
        ctx.save();
        for (const b of bokeh) {
          if (!reduced) {
            b.x += b.vx;
            b.y += b.vy;
            if (b.y < -b.r * 2) {
              b.y = h + b.r;
              b.x = Math.random() * w;
            }
            if (b.x < -b.r * 2) b.x = w + b.r;
            if (b.x > w + b.r * 2) b.x = -b.r;
          }
          const shimmer = 0.7 + 0.3 * Math.sin(sec * 0.9 + b.phase);
          const g = ctx.createRadialGradient(b.x, b.y, b.r * 0.1, b.x, b.y, b.r);
          g.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, ${b.alpha * shimmer})`);
          g.addColorStop(0.72, `rgba(${second}, ${b.alpha * 0.55 * shimmer})`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (effect === "grain") {
        drawGrain();
        if (!reduced) raf = requestAnimationFrame(draw);
        return;
      }

      if (!reduced) raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [effect]);

  if (effect === "none") return null;

  const posCls = contained ? "absolute" : "fixed";

  if (effect === "grid") {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none ${posCls} inset-0 z-[2] overflow-hidden`}
        style={{
          opacity,
          backgroundImage: `linear-gradient(${accentColor}26 1px, transparent 1px), linear-gradient(90deg, ${secondaryColor}26 1px, transparent 1px)`,
          backgroundSize: `${gridSpacing}px ${gridSpacing}px`,
          maskImage: "radial-gradient(ellipse at 50% 45%, black 15%, transparent 78%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 45%, black 15%, transparent 78%)",
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none ${posCls} inset-0 z-[2] w-full h-full`}
      style={{ opacity }}
    />
  );
}
