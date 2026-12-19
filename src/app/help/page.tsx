import type { Metadata } from "next";
import { HelpCenterView } from "@/components/help/HelpCenterView";

export const metadata: Metadata = {
  title: "Help Center — deathlog.lol",
  description:
    "Full documentation and troubleshooting for deathlog.lol — signup & email verification, card presets, 71+ fonts, playlist auto-import, Discord Live Presence, badges, Premium payments, and account security.",
  icons: {
    icon: [{ url: "/favicon.png?v=6", type: "image/png" }],
    shortcut: "/favicon.png?v=6",
    apple: "/apple-touch-icon.png?v=6",
  },
};

export default function HelpPage() {
  return <HelpCenterView />;
}
