"use client";

import React, { useEffect, useRef } from "react";
import { ProfileConfig } from "@/lib/types";

interface Props {
  background: ProfileConfig["background"];
  accentColor: string;
  secondaryAccent: string;
  contained?: boolean;
  videoUnmuted?: boolean;
  videoVolume?: number;
  unmuteSignal?: number;
}

export function BackgroundCanvas({
  background,
  accentColor,
  secondaryAccent,
  contained = false,
  videoUnmuted = false,
  videoVolume = 0.7,
  unmuteSignal = 0,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const colors = useRef({ primary: accentColor, secondary: "#FFFFFF" });
  colors.current = {
    primary: background.effectColor?.trim() || accentColor,
    secondary: background.effectSecondaryColor?.trim() || (background.effect === "embers" ? "#FB923C" : "#FFFFFF"),
  };

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || background.type !== "video") return;
    vid.volume = Math.max(0, Math.min(1, videoVolume));
    vid.muted = !videoUnmuted;
    if (videoUnmuted && !contained) {
      vid.play().catch(() => {});
    }
  }, [background.type, background.mediaUrl, videoUnmuted, videoVolume, unmuteSignal, contained]);

  useEffect(() => {
    if (background.effect === "none") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    // Matrix columns if matrix mode
    const colSize = 18;
    const matrixCols = Array.from({ length: Math.ceil((width || 1400) / colSize) }, () =>
      Math.floor(Math.random() * 40)
    );
    const glyphs = "01DEATHLOG$#/<>+";

    const count = contained ? 34 : 64;
    const items = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * (width || 1200),
      y: Math.random() * (height || 800),
      vx: (Math.random() - 0.5) * 0.4,
      vy:
        background.effect === "rain"
          ? 7 + Math.random() * 6
          : background.effect === "snow"
            ? 0.5 + Math.random() * 1.1
            : background.effect === "embers"
              ? -(0.65 + Math.random() * 1.15)
              : -(0.15 + Math.random() * 0.38),
      size:
        background.effect === "snow"
          ? 1.4 + Math.random() * 2.2
          : background.effect === "embers"
            ? 1.2 + Math.random() * 2.2
            : 0.9 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      tinted: i % 3 === 0,
    }));

    let lastMatrixTick = 0;

    const render = (t: number) => {
      const { primary: fxTint, secondary } = colors.current;
      if (background.effect === "matrix") {
        if (t - lastMatrixTick > 55) {
          lastMatrixTick = t;
          ctx.globalCompositeOperation = "destination-out";
          ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
          ctx.fillRect(0, 0, width, height);
          ctx.globalCompositeOperation = "source-over";
          ctx.font = "12px monospace";
          for (let i = 0; i < matrixCols.length; i++) {
            ctx.fillStyle = `${i % 3 === 0 ? secondary : fxTint}aa`;
            const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
            ctx.fillText(ch, i * colSize, matrixCols[i] * colSize);
            if (matrixCols[i] * colSize > height && Math.random() > 0.96) {
              matrixCols[i] = 0;
            }
            matrixCols[i]++;
          }
        }
        rafId = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      const sec = t * 0.001;

      for (const p of items) {
        if (background.effect === "rain") {
          p.y += p.vy;
          p.x -= 1.2;
          if (p.y > height + 20) {
            p.y = -20;
            p.x = Math.random() * (width + 100);
          }
          ctx.strokeStyle = `${p.tinted ? secondary : fxTint}55`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 3, p.y + 14);
          ctx.stroke();
        } else if (background.effect === "snow") {
          p.y += p.vy;
          p.x += Math.sin(sec + p.phase) * 0.45;
          if (p.y > height + 10) {
            p.y = -10;
            p.x = Math.random() * width;
          }
          ctx.fillStyle = `${p.tinted ? secondary : fxTint}88`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (background.effect === "embers") {
          p.y += p.vy;
          p.x += Math.sin(sec * 1.4 + p.phase) * 0.65;
          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(sec * 3.5 + p.phase));
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.tinted ? fxTint : secondary;
          ctx.shadowBlur = 8;
          ctx.shadowColor = p.tinted ? fxTint : secondary;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (background.effect === "stars") {
          const alpha = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(sec * 1.8 + p.phase));
          ctx.fillStyle = p.tinted
            ? `${fxTint}aa`
            : `${secondary}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (background.effect === "sparkles") {
          p.y += p.vy * 0.7;
          p.x += Math.cos(sec + p.phase) * 0.28;
          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(sec * 3 + p.phase));
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.tinted ? fxTint : secondary;
          const s = p.size * 2.1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - s);
          ctx.lineTo(p.x + s * 0.28, p.y - s * 0.28);
          ctx.lineTo(p.x + s, p.y);
          ctx.lineTo(p.x + s * 0.28, p.y + s * 0.28);
          ctx.lineTo(p.x, p.y + s);
          ctx.lineTo(p.x - s * 0.28, p.y + s * 0.28);
          ctx.lineTo(p.x - s, p.y);
          ctx.lineTo(p.x - s * 0.28, p.y - s * 0.28);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          p.x += p.vx + Math.sin(sec * 0.7 + p.phase) * 0.14;
          p.y += p.vy;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          ctx.fillStyle = p.tinted ? `${fxTint}66` : `${secondary}42`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [background.effect, contained]);

  const posClass = contained ? "absolute inset-0" : "fixed inset-0";
  const mediaFilter = [
    background.blur > 0 ? `blur(${background.blur}px)` : "",
    (background.saturation ?? 100) !== 100 ? `saturate(${background.saturation ?? 100}%)` : "",
    (background.brightness ?? 100) !== 100
      ? `brightness(${background.brightness ?? 100}%)`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const dimAlpha = Math.min(0.98, Math.max(0, background.dim ?? 0.45));

  return (
    <div className={`${posClass} overflow-hidden pointer-events-none select-none z-0`}>
      <div
        className="absolute inset-0"
        style={{
          background:
            background.type === "gradient"
              ? `radial-gradient(ellipse at 20% 10%, ${accentColor}22 0%, transparent 50%), radial-gradient(ellipse at 85% 90%, ${secondaryAccent}1a 0%, transparent 50%), linear-gradient(155deg, ${background.color} 0%, ${background.gradientEnd} 100%)`
              : background.color,
        }}
      />

      {background.type === "image" && background.mediaUrl && (
        <img
          src={background.mediaUrl}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          style={{
            transform: `scale(${(background.scale ?? 105) / 100})`,
            filter: mediaFilter || undefined,
          }}
        />
      )}

      {background.type === "video" && background.mediaUrl && (
        <video
          ref={videoRef}
          key={background.mediaUrl}
          src={background.mediaUrl}
          autoPlay
          loop
          muted={!videoUnmuted}
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
          style={{
            transform: `scale(${(background.scale ?? 105) / 100})`,
            filter: mediaFilter || undefined,
          }}
        />
      )}

      {/* Backdrop dimming */}
      <div
        className="absolute inset-0"
        style={{ background: `rgba(4,4,8,${dimAlpha})` }}
      />

      {background.effect !== "none" && (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" style={{ opacity: background.effectOpacity ?? 1 }} />
      )}
    </div>
  );
}
