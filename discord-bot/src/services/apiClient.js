import { logger } from "../utils/logger.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function createApiClient({ apiUrl, apiSecret, fetchImpl = fetch, maxRetries = 4 }) {
  async function requestJson(method, path, body) {
    const endpoint = `${apiUrl}${path}`;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const res = await fetchImpl(endpoint, {
          method,
          signal: AbortSignal.timeout(15_000),
          headers: {
            ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
            Authorization: `Bearer ${apiSecret}`,
          },
          ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        });

        if (res.status === 429 && attempt < maxRetries) {
          const retryAfter = Number(res.headers.get("retry-after") || 2);
          const waitMs = Math.min(10_000, Math.max(500, retryAfter * 1000));
          logger.warn("API rate limited, retrying", { path, attempt, waitMs });
          await sleep(waitMs);
          continue;
        }

        if (res.status >= 500 && attempt < maxRetries) {
          const waitMs = Math.min(8000, attempt * 1000);
          logger.warn("API server error, retrying", { path, status: res.status, attempt, waitMs });
          await sleep(waitMs);
          continue;
        }

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, status: res.status, error: data.error || `HTTP ${res.status}`, data };
        }
        return { ok: true, status: res.status, data };
      } catch (err) {
        if (attempt < maxRetries) {
          const waitMs = Math.min(8000, attempt * 1000);
          logger.warn("Network error calling DEATHLOG API, retrying", {
            path,
            attempt,
            waitMs,
            error: err instanceof Error ? err.message : String(err),
          });
          await sleep(waitMs);
          continue;
        }
        return {
          ok: false,
          status: 0,
          error: err instanceof Error ? err.message : "Network error",
        };
      }
    }

    return { ok: false, status: 500, error: "Exhausted API retries" };
  }

  return {
    syncPresences: (items) => requestJson("POST", "/api/bot/presence-sync", { items }),
    verifyCode: (code, discordUserId) =>
      requestJson("POST", "/api/bot/verify-discord", { code, discordUserId }),
    fetchUnannouncedProfiles: () => requestJson("GET", "/api/bot/new-profiles"),
    markProfilesAnnounced: (items) =>
      requestJson("POST", "/api/bot/new-profiles", { items }),
    resetProfilesForV2: () =>
      requestJson("POST", "/api/bot/new-profiles", { resetForV2: true }),
  };
}
