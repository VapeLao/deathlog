import type { Metadata } from "next";
import { SystemStatusView } from "@/components/status/SystemStatusView";

export const metadata: Metadata = {
  title: "System Status — deathlog.lol",
  description:
    "Live operational status and latency monitoring for deathlog.lol web, API, database, Discord bot presence, email delivery, and media storage.",
  icons: {
    icon: [{ url: "/favicon.png?v=6", type: "image/png" }],
    shortcut: "/favicon.png?v=6",
    apple: "/apple-touch-icon.png?v=6",
  },
};

export default function StatusPage() {
  return <SystemStatusView />;
}
