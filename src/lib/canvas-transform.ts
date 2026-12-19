import type { CSSProperties } from "react";

export function canvasTransformStyle(style?: { scale?: number; rotation?: number }): CSSProperties {
  return {
    ...(style?.rotation ? { rotate: `${style.rotation}deg`, "--dl-canvas-rotation": `${style.rotation}deg` } : {}),
    ...(style?.scale !== undefined && style.scale !== 1 ? { scale: style.scale, "--dl-canvas-scale": style.scale } : {}),
  } as CSSProperties;
}
