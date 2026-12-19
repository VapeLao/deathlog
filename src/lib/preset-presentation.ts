import type { PresetGeometry } from "./types";

type PresetStyle = NonNullable<PresetGeometry["style"]>;
type PresetEntries = Record<string, PresetGeometry>;

/** Inherit presentation on mobile without inheriting desktop position or dimensions. */
export function mergeMobilePresetEntries(desktop?: PresetEntries, mobile?: PresetEntries): PresetEntries | undefined {
  if (!desktop && !mobile) return undefined;
  const result: PresetEntries = {};
  for (const [id, entry] of Object.entries(desktop ?? {})) {
    if (entry.style) result[id] = { x: 0, y: 0, style: { ...entry.style } };
  }
  for (const [id, entry] of Object.entries(mobile ?? {})) {
    const inherited = desktop?.[id]?.style;
    result[id] = { ...entry, style: inherited || entry.style ? { ...inherited, ...entry.style } : undefined };
  }
  return result;
}

/** Keep only changed mobile properties so unrelated desktop edits continue to propagate. */
export function updateMobileStyleOverrides(desktop: PresetStyle | undefined, mobile: PresetStyle | undefined, changed: PresetStyle | undefined): PresetStyle | undefined {
  const effective = { ...desktop, ...mobile } as Record<string, unknown>;
  const next = { ...mobile } as Record<string, unknown>;
  const values = (changed ?? {}) as Record<string, unknown>;
  const base = (desktop ?? {}) as Record<string, unknown>;
  for (const key of new Set([...Object.keys(effective), ...Object.keys(values)])) {
    if (Object.is(effective[key], values[key])) continue;
    if (values[key] === undefined || Object.is(values[key], base[key])) delete next[key];
    else next[key] = values[key];
  }
  return Object.keys(next).length ? next as PresetStyle : undefined;
}
