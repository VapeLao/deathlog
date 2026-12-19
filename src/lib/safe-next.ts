const SAFE_NEXT_BASE = "https://deathlog.lol";
const MAX_NEXT_LENGTH = 512;

/**
 * Sanitizes a post-auth redirect destination.
 * Accepts only same-site absolute paths (e.g. "/2d?tab=links") and rejects
 * absolute URLs, protocol-relative URLs, backslashes, control characters and
 * auth loops. Returns "" when the value is not safe.
 */
export function sanitizeNextPath(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const value = raw.trim();
  if (!value || value.length > MAX_NEXT_LENGTH) return "";
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "";
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return "";

  let url: URL;
  try {
    url = new URL(value, SAFE_NEXT_BASE);
  } catch {
    return "";
  }
  if (url.origin !== SAFE_NEXT_BASE) return "";

  const pathname = url.pathname;
  if (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/api/auth/oauth" ||
    pathname.startsWith("/api/auth/oauth/")
  ) {
    return "";
  }

  return `${pathname}${url.search}${url.hash}`;
}
