"use client";

import React, { useEffect, useRef } from "react";
import type { ProfileConfig } from "@/lib/types";

type ShaderMode = NonNullable<ProfileConfig["appearance"]["profileShader"]>;

interface Props {
  shader: ShaderMode;
  accentColor: string;
  contained?: boolean;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [220, 38, 38];
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

export function ProfileShaderLayer({ shader, accentColor, contained = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (shader !== "obsidian-smoke") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let raf = 0;

    // obsidian-smoke: Soft drifting atmospheric plumes tinted to the active accent color
    const [ar, ag, ab] = hexToRgbTuple(accentColor);
    const w = (canvas.width = 480);
    const h = (canvas.height = 320);

    const plumes = Array.from({ length: 7 }, (_, i) => ({
      x: (i / 7) * w + Math.random() * 60,
      y: h * (0.25 + (i % 3) * 0.25),
      r: 95 + (i % 4) * 38,
      vx: 0.14 + (i % 3) * 0.08,
      vy: (i % 2 === 0 ? 1 : -1) * 0.06,
      phase: i * 1.3,
    }));

    let t = 0;
    const drawSmoke = () => {
      t += 0.012;
      ctx.clearRect(0, 0, w, h);

      for (const p of plumes) {
        const px = ((p.x + t * 22 * p.vx) % (w + p.r * 2)) - p.r;
        const py = p.y + Math.sin(t + p.phase) * 28;
        const g = ctx.createRadialGradient(px, py, 0, px, py, p.r);
        g.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.22)`);
        g.addColorStop(0.5, `rgba(${Math.round(ar * 0.45)}, ${Math.round(ag * 0.45)}, ${Math.round(ab * 0.45)}, 0.09)`);
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) raf = requestAnimationFrame(drawSmoke);
    };

    drawSmoke();
    return () => cancelAnimationFrame(raf);
  }, [shader, accentColor]);

  if (shader === "none") return null;

  const posCls = contained ? "absolute" : "fixed";

  if (shader === "obsidian-smoke") {
    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none ${posCls} inset-0 z-[4] w-full h-full opacity-90 mix-blend-screen`}
      />
    );
  }

  if (shader === "crt") {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none ${posCls} inset-0 z-[4]`}
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(0,0,0,0.34) 0px, rgba(0,0,0,0.34) 1px, transparent 1px, transparent 3px)",
          boxShadow: "inset 0 0 110px rgba(0,0,0,0.72)",
        }}
      />
    );
  }

  if (shader === "chromatic-glitch") {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none ${posCls} inset-0 z-[4] overflow-hidden`}
      >
        {/* Subtle chromatic edge aberration */}
        <div
          className="absolute inset-0 opacity-50"
          style={{
            boxShadow: `inset 2px 0 18px ${accentColor}35, inset -2px 0 18px rgba(255,255,255,0.12)`,
          }}
        />
        {/* Crisp ultra-fine scan shimmer */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, transparent 1px, transparent 4px)",
          }}
        />
      </div>
    );
  }

  return null;
}
