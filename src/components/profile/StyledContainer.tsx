"use client";

import React, { useEffect, useState } from "react";
import type { ContainerStyle, ProfileConfig } from "@/lib/types";
import { resolveContainerStyle } from "@/lib/container-style";
import { ProfileFontLoader } from "@/components/studio/FontPicker";
import { SocialSurfaceBeam, SocialSurfaceMedia } from "./SocialSurfaceMedia";
import { CardSurfaceFx } from "./CardSurfaceFx";

type Appearance = ProfileConfig["appearance"];

export function useContainerTilt(enabled: boolean, strength: number) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const active = enabled && strength > 0;

  // Drop any stored tilt as soon as the container is moved/dragged so it
  // snaps upright immediately and doesn't lean again until hover resumes.
  useEffect(() => {
    if (!active) {
      setTilt((prev) => (prev.x === 0 && prev.y === 0 ? prev : { x: 0, y: 0 }));
    }
  }, [active]);

  const handlers = active
    ? {
        onMouseMove: (e: React.MouseEvent<HTMLElement>) => {
          if (typeof window !== "undefined" && !window.matchMedia("(hover: hover)").matches) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
          const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
          setTilt({ x: -py * strength * 1.4, y: px * strength * 1.4 });
        },
        onMouseLeave: () => setTilt({ x: 0, y: 0 }),
      }
    : {};

  const transform =
    active && (tilt.x !== 0 || tilt.y !== 0)
      ? `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`
      : undefined;

  return { handlers, transform, active };
}

/**
 * Wraps a profile widget with a custom (or main-card-matched) surface, custom font & optional 3D Card.
 * When no style is defined, children render untouched (legacy look).
 */
export function StyledContainer({
  style,
  appearance,
  accent,
  className = "",
  tiltDisabled = false,
  children,
}: {
  style?: ContainerStyle;
  appearance: Appearance;
  accent: string;
  className?: string;
  /** Pause 3D tilt while this container is being dragged/moved. */
  tiltDisabled?: boolean;
  children: React.ReactNode;
}) {
  const resolved = style ? resolveContainerStyle(style, appearance, accent) : null;
  const tilt = useContainerTilt(
    (resolved?.tiltEnabled ?? false) && !tiltDisabled,
    resolved?.tiltStrength ?? 0
  );

  if (!style || !resolved) {
    return <div className={className}>{children}</div>;
  }

  const hasLayer = Boolean(resolved.media || resolved.surfaceFx);

  return (
    <div
      {...tilt.handlers}
      data-has-text="true"
      data-dl-glow={resolved.glowShadow ? "true" : undefined}
      data-dl-enter={resolved.entryAnimation}
      className={`dl-styled-container ${className}`}
      style={
        {
          ...resolved.surface,
          ...(hasLayer || resolved.borderStyle === "beam"
            ? { position: "relative" as const }
            : {}),
          ...(hasLayer ? { isolation: "isolate" as const } : {}),
          ...(resolved.borderStyle === "beam" ? { border: "none" } : {}),
          transform: tilt.transform,
          transition:
            "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), border-color 400ms ease, box-shadow 400ms ease",
          "--dl-c-text": resolved.textColor,
          "--dl-c-accent": resolved.accentColor,
          overflow: "hidden",
        } as React.CSSProperties
      }
    >
      {resolved.fontId ? <ProfileFontLoader fontId={resolved.fontId} /> : null}
      {resolved.media ? (
        <SocialSurfaceMedia
          surface={resolved.media}
          className="dl-container-media-layer"
          style={{ zIndex: -2 }}
        />
      ) : null}
      {resolved.surfaceFx ? (
        <CardSurfaceFx
          effect={resolved.surfaceFx.effect}
          opacity={resolved.surfaceFx.opacity}
          sparkles={resolved.surfaceFx.sparkles}
          style={{ zIndex: -1 }}
        />
      ) : null}
      {children}
      {resolved.borderStyle === "beam" && (
        <SocialSurfaceBeam accent={resolved.accentColor ?? accent} secondary={appearance.secondaryAccent} />
      )}
    </div>
  );
}
