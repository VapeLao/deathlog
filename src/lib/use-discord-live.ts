"use client";

import { useEffect, useState } from "react";
import { DiscordPresenceData } from "./types";

// Powered 100% by the official DEATHLOG Discord Bot & Server (discord_presence_cache).
// Zero third-party Lanyard servers or external WebSockets.
export function useDiscordLive(
  enabled: boolean,
  userId: string,
  previewMode = false,
  apiBase = "/admin/api",
  profileSlug?: string
): DiscordPresenceData | null {
  const [presence, setPresence] = useState<DiscordPresenceData | null>(null);

  useEffect(() => {
    const cleanId = userId?.trim() || "";
    if (!enabled || !/^\d{17,20}$/.test(cleanId)) {
      setPresence(null);
      return;
    }

    let alive = true;
    const endpoint = previewMode
      ? `${apiBase}/discord?userId=${encodeURIComponent(cleanId)}`
      : profileSlug
        ? `/api/public/discord?profile=${encodeURIComponent(profileSlug)}`
        : "/api/public/discord";

    const fetchPresence = () => {
      if (!alive) return;
      if (typeof document !== "undefined" && document.hidden) return;
      fetch(endpoint, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (alive && data && typeof data.ok === "boolean") {
            setPresence(data.ok ? data : null);
          }
        })
        .catch(() => {});
    };

    fetchPresence();
    const timer = window.setInterval(fetchPresence, 6000);

    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [enabled, userId, previewMode, apiBase, profileSlug]);

  return presence;
}
