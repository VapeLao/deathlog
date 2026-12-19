"use client";

import { useEffect, useState } from "react";

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

// Extracts the dominant vibrant accent color from a live Spotify album cover (i.scdn.co supports CORS)
export function useSpotifyColor(
  albumArtUrl: string | undefined,
  enabled: boolean,
  fallbackColor: string
): string {
  const [syncedColor, setSyncedColor] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !albumArtUrl || !/^https?:\/\//i.test(albumArtUrl)) {
      setSyncedColor(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      if (cancelled) return;
      try {
        const size = 24;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let sumW = 0;

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 180) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const lum = (max + min) / 510; // 0..1
          const sat = max === 0 ? 0 : (max - min) / max;

          // Skip pitch-black shadows and pure white highlights
          if (lum < 0.14 || lum > 0.88) continue;

          // Strongly weight saturated mid-luminance album tones
          const midWeight = 1 - Math.abs(lum - 0.52) * 1.4;
          const w = Math.max(0.05, sat * sat * 2.4 + 0.12) * Math.max(0.2, midWeight);

          sumR += r * w;
          sumG += g * w;
          sumB += b * w;
          sumW += w;
        }

        if (sumW > 0) {
          let r = sumR / sumW;
          let g = sumG / sumW;
          let b = sumB / sumW;

          // Ensure crisp visibility on dark obsidian backgrounds
          const maxC = Math.max(r, g, b);
          if (maxC < 150 && maxC > 1) {
            const lift = 168 / maxC;
            r *= lift;
            g *= lift;
            b *= lift;
          }
          setSyncedColor(rgbToHex(r, g, b));
        } else {
          setSyncedColor(null);
        }
      } catch {
        setSyncedColor(null);
      }
    };

    img.onerror = () => {
      if (!cancelled) setSyncedColor(null);
    };

    img.src = albumArtUrl;
    return () => {
      cancelled = true;
    };
  }, [albumArtUrl, enabled]);

  return enabled && syncedColor ? syncedColor : fallbackColor;
}
