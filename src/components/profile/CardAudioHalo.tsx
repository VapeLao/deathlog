import { normalizeGlowColor } from "@/lib/glow-color";

/** Halo controlled by the player's --dl-beat value without intercepting input. */
export function CardAudioHalo({ enabled, accent, strength = 1 }: { enabled: boolean; accent: string; strength?: number }) {
  if (!enabled) return null;
  const color = normalizeGlowColor(accent);
  return <div aria-hidden="true" className="pointer-events-none absolute -inset-4 -z-10 rounded-[32px] blur-2xl" style={{ background: `radial-gradient(circle, ${color} 0%, transparent 72%)`, opacity: `calc(0.14 + var(--dl-beat, 0) * ${(0.48 * strength).toFixed(2)})`, transform: `scale(calc(0.97 + var(--dl-beat, 0) * ${(0.07 * strength).toFixed(3)}))` }} />;
}
