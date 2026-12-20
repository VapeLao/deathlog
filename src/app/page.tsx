import type { Metadata } from "next";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { getPublicPlatformStats, getShowcaseProfiles } from "@/lib/member-store";
import { LandingExperience } from "@/components/landing/LandingExperience";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "deathlog.lol",
  description:
    "Custom dark bio pages on deathlog.lol with live Discord & Spotify presence, background audio, and full visual control.",
  icons: {
    icon: [{ url: "/favicon.png?v=6", type: "image/png" }],
    shortcut: "/favicon.png?v=6",
    apple: "/apple-touch-icon.png?v=6",
  },
  openGraph: {
    title: "deathlog.lol",
    description:
      "Claim your deathlog.lol link. Custom dark bio pages with live Discord, Spotify, and background audio.",
    siteName: "DEATHLOG",
    type: "website",
  },
};

export default async function HomePage() {
  const [stats, member, showcaseProfiles] = await Promise.all([
    getPublicPlatformStats(),
    getAuthenticatedMember(),
    getShowcaseProfiles(12),
  ]);
  return (
    <LandingExperience
      ownerUsername={stats.ownerUsername}
      isSignedIn={Boolean(member)}
      showcaseProfiles={showcaseProfiles}
      totalUsers={stats.totalUsers}
      totalViews={stats.totalViews}
    />
  );
}
