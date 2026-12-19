import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedMemberBySlug } from "@/lib/member-store";
import { getPublishedProfile } from "@/lib/profile-store";
import { ProfileExperience } from "@/components/profile/ProfileExperience";

export const dynamic = "force-dynamic";

async function resolveProfileByUsername(username: string) {
  const ownerData = await getPublishedProfile();
  if (ownerData.config.profile.username.toLowerCase() === username.toLowerCase()) {
    return {
      isMember: false as const,
      uid: 1,
      profileSlug: undefined,
      config: ownerData.config,
      totalViews: ownerData.totalViews,
      discordVerified: true,
      discordServerPaused: false,
    };
  }

  const memberData = await getPublishedMemberBySlug(username);
  if (memberData) {
    return {
      isMember: true as const,
      uid: memberData.uid,
      profileSlug: memberData.profileSlug,
      config: memberData.config,
      totalViews: memberData.totalViews,
      discordVerified: memberData.discordVerified,
      discordServerPaused: memberData.discordServerPaused,
    };
  }

  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const resolved = await resolveProfileByUsername(username);
  if (!resolved || (resolved.isMember && resolved.discordServerPaused)) {
    return {
      title: "Not Found — DEATHLOG",
      robots: { index: false, follow: false },
    };
  }

  const { config } = resolved;
  const title =
    config.seo.title || `@${config.profile.username} | deathlog.lol`;
  const description =
    config.seo.description || config.profile.bio || `deathlog.lol/${config.profile.username}`;
  const favUrl = config.seo.faviconUrl?.trim() || "/favicon.png?v=6";
  const ogImage = config.seo.ogImageUrl?.trim() || config.profile.avatarUrl || "/favicon.png?v=6";
  return {
    title,
    description,
    icons: {
      icon: [{ url: favUrl }],
      shortcut: favUrl,
      apple: config.seo.faviconUrl?.trim() || "/apple-touch-icon.png?v=6",
    },
    openGraph: {
      title,
      description,
      siteName: config.seo.siteName?.trim() || "DEATHLOG",
      type: "profile",
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: config.seo.ogImageSize === "compact" ? "summary" : "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const resolved = await resolveProfileByUsername(username);

  if (!resolved || (resolved.isMember && resolved.discordServerPaused)) {
    notFound();
  }

  const publicConfig = { ...resolved.config, designBaseline: undefined, designPresentations: undefined };
  return (
    <ProfileExperience
      config={publicConfig}
      totalViews={resolved.totalViews}
      profileSlug={resolved.profileSlug}
      uid={resolved.uid}
      discordVerified={resolved.discordVerified}
      allowManualStatusDot={!resolved.isMember}
    />
  );
}
