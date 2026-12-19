"use client";

import React, { useEffect, useRef, useState } from "react";
import { ProfileConfig } from "@/lib/types";

interface Props {
  mode: ProfileConfig["appearance"]["mouseEffect"];
  color: string;
  secondaryColor?: string;
  size: number; // 12..96
  opacity: number; // 0.15..1
  clickRipple: boolean;
  contained?: boolean;
}

export function hidesNativeCursor(appearance: Pick<ProfileConfig["appearance"], "hideNativeCursor" | "mouseEffect">) {
  return appearance.hideNativeCursor && ["ring", "crosshair", "lens", "grid"].includes(appearance.mouseEffect);
}

export function MouseEffectsLayer({
  mode,
  color,
  secondaryColor = "#FFFFFF",
  size,
  opacity,
  clickRipple,
  contained = false,
}: Props) {
  const colors = useRef({ primary: color, secondary: secondaryColor });
  colors.current = { primary: color, secondary: secondaryColor };
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const followerRef = useRef<HTMLDivElement | null>(null);
  const [spot, setSpot] = useState({ x: -500, y: -500, visible: false });
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const posRef = useRef({ tx: -200, ty: -200, cx: -200, cy: -200, active: false });

  const needsCanvas = mode === "trail" || mode === "ribbon" || mode === "snow-trail" || mode === "comet" || clickRipple;
  const needsFollower = mode === "ring" || mode === "crosshair" || mode === "aura" || mode === "lens";

  // Spotlight & Spring Follower (Ring / Crosshair / Aura)
  useEffect(() => {
    if (mode !== "spotlight" && mode !== "grid" && !needsFollower) return;
    const host: HTMLElement | Window =
      contained && wrapRef.current?.parentElement ? wrapRef.current.parentElement : window;

    const onMove = (e: Event) => {
      const me = e as MouseEvent;
      let x = me.clientX;
      let y = me.clientY;
      if (wrapRef.current) {
        const rect = wrapRef.current.getBoundingClientRect();
        x = (me.clientX - rect.left) * (wrapRef.current.clientWidth / (rect.width || 1));
        y = (me.clientY - rect.top) * (wrapRef.current.clientHeight / (rect.height || 1));
      }
      if (mode === "spotlight" || mode === "grid") {
        setSpot({ x, y, visible: true });
      } else {
        posRef.current.tx = x;
        posRef.current.ty = y;
        posRef.current.active = true;
        if (mode === "crosshair") setCoords({ x: Math.round(x), y: Math.round(y) });
      }
    };

    const onLeave = () => {
      if (mode === "spotlight" || mode === "grid") setSpot((s) => ({ ...s, visible: false }));
      else posRef.current.active = false;
    };

    host.addEventListener("mousemove", onMove);
    host.addEventListener("mouseleave", onLeave);

    let raf = 0;
    if (needsFollower) {
      const ease = mode === "aura" ? 0.1 : 1;
      const loop = () => {
        const p = posRef.current;
        p.cx += (p.tx - p.cx) * ease;
        p.cy += (p.ty - p.cy) * ease;
        if (followerRef.current) {
          followerRef.current.style.transform = `translate3d(${p.cx}px, ${p.cy}px, 0) translate(-50%, -50%)`;
          followerRef.current.style.opacity = p.active ? String(opacity) : "0";
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      host.removeEventListener("mousemove", onMove);
      host.removeEventListener("mouseleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, [mode, needsFollower, opacity, contained]);

  // Unified high-FPS Canvas for Trail / Ribbon / Snow-Trail / Click Ripples
  useEffect(() => {
    if (!needsCanvas) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const host: HTMLElement | Window =
      contained && wrapRef.current?.parentElement ? wrapRef.current.parentElement : window;

    let w = 0;
    let h = 0;
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    const sparks: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      r: number;
      snow: boolean;
    }[] = [];

    const ribbonPts: { x: number; y: number; life: number }[] = [];
    const cometPts: { x: number; y: number; life: number }[] = [];
    const ripples: { x: number; y: number; r: number; maxR: number; life: number }[] = [];

    const getLocalPos = (me: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (me.clientX - rect.left) * (w / (rect.width || 1)),
        y: (me.clientY - rect.top) * (h / (rect.height || 1)),
      };
    };

    const onMove = (e: Event) => {
      const { x, y } = getLocalPos(e as MouseEvent);
      if (mode === "trail" || mode === "snow-trail") {
        const isSnow = mode === "snow-trail";
        const scale = Math.max(0.6, size / 36);
        for (let i = 0; i < (isSnow ? 1 : 2); i++) {
          sparks.push({
            x: x + (Math.random() - 0.5) * (isSnow ? 14 : 6),
            y: y + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * (isSnow ? 0.7 : 1.1),
            vy: isSnow ? 0.7 + Math.random() * 1.1 : (Math.random() - 0.5) * 1.1 + 0.15,
            life: 1,
            r: (1.5 + Math.random() * 2.1) * scale,
            snow: isSnow,
          });
        }
        if (sparks.length > 110) sparks.splice(0, sparks.length - 110);
      } else if (mode === "ribbon") {
        ribbonPts.push({ x, y, life: 1 });
        if (ribbonPts.length > 26) ribbonPts.shift();
      } else if (mode === "comet") {
        cometPts.push({ x, y, life: 1 });
        if (cometPts.length > 46) cometPts.shift();
      }
    };

    const onClick = (e: Event) => {
      if (!clickRipple) return;
      const { x, y } = getLocalPos(e as MouseEvent);
      ripples.push({ x, y, r: 4, maxR: Math.max(44, size * 1.8), life: 1 });
    };

    host.addEventListener("mousemove", onMove);
    host.addEventListener("pointerdown", onClick, true);

    let raf = 0;
    const draw = () => {
      const { primary: color, secondary } = colors.current;
      ctx.clearRect(0, 0, w, h);

      // Ribbon trail
      if (ribbonPts.length > 1) {
        for (let i = 1; i < ribbonPts.length; i++) {
          const prev = ribbonPts[i - 1];
          const cur = ribbonPts[i];
          cur.life -= 0.04;
          const t = i / ribbonPts.length;
          ctx.save();
          ctx.globalAlpha = Math.max(0, cur.life * t * opacity);
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1.2, (size / 14) * t);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(cur.x, cur.y);
          ctx.stroke();
          ctx.restore();
        }
        while (ribbonPts.length > 0 && ribbonPts[0].life <= 0) ribbonPts.shift();
      }

      // Comet glowing tail + core
      if (cometPts.length > 0) {
        const head = cometPts[cometPts.length - 1];
        for (let i = cometPts.length - 1; i >= 0; i--) {
          const pt = cometPts[i];
          pt.life -= 0.022;
          if (pt.life <= 0 || i < cometPts.length - 46) {
            cometPts.splice(0, i + 1);
            break;
          }
        }
        if (cometPts.length > 1) {
          for (let i = 1; i < cometPts.length; i++) {
            const prev = cometPts[i - 1];
            const cur = cometPts[i];
            const t = i / cometPts.length;
            ctx.save();
            ctx.globalAlpha = Math.max(0, cur.life * t * opacity);
            ctx.strokeStyle = color;
            ctx.lineWidth = Math.max(1, (size / 10) * t * t);
            ctx.lineCap = "round";
            ctx.shadowBlur = 14 * t;
            ctx.shadowColor = color;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(cur.x, cur.y);
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.shadowBlur = Math.max(10, size * 0.7);
        ctx.shadowColor = color;
        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.arc(head.x, head.y, Math.max(1.5, size * 0.09), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Sparks / Snow trail
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= s.snow ? 0.018 : 0.032;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = s.life * opacity;
        ctx.fillStyle = i % 2 === 0 ? color : secondary;
        ctx.beginPath();
        ctx.arc(s.x, s.y, Math.max(0.5, s.r * s.life), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Click Ripple shockwaves
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += (rp.maxR - rp.r) * 0.14;
        rp.life -= 0.035;
        if (rp.life <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = rp.life * opacity;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("mousemove", onMove);
      host.removeEventListener("pointerdown", onClick, true);
      observer.disconnect();
    };
  }, [mode, needsCanvas, clickRipple, size, opacity, contained]);

  if (mode === "none" && !clickRipple) return null;

  const posClass = contained ? "absolute inset-0" : "fixed inset-0";

  return (
    <div ref={wrapRef} className={`${posClass} pointer-events-none z-20 overflow-hidden`}>
      {mode === "spotlight" && (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: spot.visible ? opacity : 0,
            background: `radial-gradient(${size * 7}px circle at ${spot.x}px ${spot.y}px, ${color}33, ${secondaryColor}22 42%, transparent 74%)`,
          }}
        />
      )}

      {mode === "grid" && spot.visible && (
        <div aria-hidden="true" className="absolute inset-0" style={{
          opacity,
          backgroundImage: `linear-gradient(${color}aa 1px, transparent 1px), linear-gradient(90deg, ${secondaryColor}aa 1px, transparent 1px)`,
          backgroundSize: `${Math.max(8, size / 2)}px ${Math.max(8, size / 2)}px`,
          backgroundPosition: `${spot.x}px ${spot.y}px`,
          maskImage: `radial-gradient(circle ${size * 3}px at ${spot.x}px ${spot.y}px, black, transparent)`,
        }} />
      )}

      {mode === "ring" && (
        <div
          ref={followerRef}
          className="absolute left-0 top-0 rounded-full border transition-opacity duration-200"
          style={{
            width: `${size}px`,
            height: `${size}px`,
            opacity: 0,
            borderColor: `${color}cc`,
            backgroundColor: `${secondaryColor}24`,
            boxShadow: `0 0 20px -2px ${color}66`,
          }}
        />
      )}

      {mode === "lens" && (
        <div
          ref={followerRef}
          className="absolute left-0 top-0 rounded-full border transition-opacity duration-200"
          style={{
            width: `${size * 1.35}px`,
            height: `${size * 1.35}px`,
            opacity: 0,
            borderColor: `${color}aa`,
            background: `radial-gradient(circle at 34% 28%, ${secondaryColor}52, ${secondaryColor}0a 46%, ${color}22 100%)`,
            backdropFilter: "blur(3px) saturate(135%) brightness(1.12)",
            WebkitBackdropFilter: "blur(3px) saturate(135%) brightness(1.12)",
            boxShadow: `0 10px 28px -8px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.35), 0 0 18px -4px ${color}66`,
          }}
        />
      )}

      {mode === "aura" && (
        <div
          ref={followerRef}
          className="absolute left-0 top-0 rounded-full blur-2xl transition-opacity duration-300"
          style={{
            width: `${size * 3.5}px`,
            height: `${size * 3.5}px`,
            opacity: 0,
            background: `radial-gradient(circle, ${color}88 0%, ${secondaryColor}33 40%, transparent 70%)`,
          }}
        />
      )}

      {mode === "crosshair" && (
        <div
          ref={followerRef}
          className="absolute left-0 top-0 flex items-center justify-center transition-opacity duration-150"
          style={{ width: `${size}px`, height: `${size}px`, opacity: 0 }}
        >
          <span
            className="absolute w-full h-[1px]"
            style={{ backgroundColor: `${color}99` }}
          />
          <span
            className="absolute h-full w-[1px]"
            style={{ backgroundColor: `${color}99` }}
          />
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: secondaryColor }}
          />
          <span
            className="absolute left-full top-full ml-1 mt-0.5 font-mono text-[9px] whitespace-nowrap"
            style={{ color: `${color}cc` }}
          >
            {coords.x},{coords.y}
          </span>
        </div>
      )}

      {needsCanvas && <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />}
    </div>
  );
}
