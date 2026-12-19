/** Normalize short hexadecimal colors before an alpha suffix is appended. */
export function normalizeGlowColor(value: string | undefined, fallback = "#ffffff"): string {
  const color = value?.trim() ?? "";
  if (/^#[0-9a-f]{6}$/i.test(color)) return color;
  if (/^#[0-9a-f]{3}$/i.test(color)) {
    return `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`;
  }
  return fallback;
}
