"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { isSafeMediaUrl } from "@/lib/types";

/** Structural media surface accepted from either cardSurface or a container style. */
export type SurfaceMediaSource = {
  backgroundType?: "solid" | "image" | "video";
  mediaUrl?: string;
  mediaOpacity?: number;
  mediaBlur?: number;
  mediaDim?: number;
};

/** Decorative media used by a social button or container surface. */
export function SocialSurfaceMedia({
  surface,
  className,
  style: layerStyle,
}: {
  surface?: SurfaceMediaSource;
  className?: string;
  style?: CSSProperties;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let visible = typeof IntersectionObserver === "undefined";
    const sync = () => {
      if (visible && !document.hidden) void video.play().catch(() => {});
      else video.pause();
    };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer?.observe(video);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => { observer?.disconnect(); document.removeEventListener("visibilitychange", sync); video.pause(); };
  }, [surface?.backgroundType, surface?.mediaUrl]);
  if (!surface || (surface.backgroundType !== "image" && surface.backgroundType !== "video") || !surface.mediaUrl || !isSafeMediaUrl(surface.mediaUrl)) return null;
  const opacity = surface.mediaOpacity ?? 1;
  const blur = surface.mediaBlur ?? 0;
  const dim = surface.mediaDim ?? 0.2;
  const mediaStyle = {
    opacity,
    filter: blur > 0 ? `blur(${blur}px)` : undefined,
    transform: blur > 0 ? "scale(1.08)" : undefined,
  };
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden${className ? ` ${className}` : ""}`} style={{ borderRadius: "inherit", ...layerStyle }}>
      {surface.backgroundType === "image" ? (
        <img src={surface.mediaUrl} alt="" loading="lazy" className="h-full w-full object-cover" style={mediaStyle} />
      ) : (
        <video ref={videoRef} src={surface.mediaUrl} autoPlay muted loop playsInline preload="metadata" className="h-full w-full object-cover" style={mediaStyle} />
      )}
      {dim > 0 && <span className="absolute inset-0" style={{ background: `rgba(0,0,0,${dim})` }} />}
    </span>
  );
}

/** Animated edge matching the main card. */
export function SocialSurfaceBeam({ accent, secondary }: { accent: string; secondary: string }) {
  return <span aria-hidden="true" className="dl-beam-border" style={{ background: `conic-gradient(from var(--dl-beam-angle, 0deg), transparent 0deg, transparent 40deg, ${accent} 125deg, ${secondary} 205deg, transparent 285deg, transparent 360deg)` }} />;
}
