import type { Metadata } from "next";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { getMemberBootstrap } from "@/lib/member-store";
import { getMemberStaffRole } from "@/lib/control-store";
import { MemberAuthView } from "@/components/admin/MemberAuthView";
import { AdminWorkspace, type MemberSectionTabId } from "@/components/admin/AdminWorkspace";

export function accountPageMetadata(section: string): Metadata {
  return {
    title: `deathlog ┃ ${section}`,
    robots: { index: false, follow: false },
    icons: {
      icon: [{ url: "/favicon.png?v=6", type: "image/png" }],
      shortcut: "/favicon.png?v=6",
      apple: "/apple-touch-icon.png?v=6",
    },
  };
}

export async function renderAccountPage(initialTab: MemberSectionTabId) {
  const member = await getAuthenticatedMember();
  if (!member) {
    return <MemberAuthView />;
  }

  const [bootstrap, staffRole] = await Promise.all([
    getMemberBootstrap(member.id),
    getMemberStaffRole(member.id),
  ]);
  if (!bootstrap) {
    return <MemberAuthView />;
  }

  return (
    <AdminWorkspace
      mode="member"
      apiBase="/studio/api"
      initialTab={initialTab}
      owner={member.username}
      memberStaffRole={staffRole}
      memberUid={bootstrap.uid}
      memberEmail={bootstrap.email}
      memberOauthProvider={bootstrap.oauthProvider}
      memberDiscordVerified={bootstrap.discordVerified}
      memberDiscordVerifiedId={bootstrap.discordVerifiedId}
      memberDiscordUsername={bootstrap.discordUsername}
      memberDiscordAvatarUrl={bootstrap.discordAvatarUrl}
      memberDiscordInGuild={bootstrap.discordInGuild}
      memberActiveLinkCode={bootstrap.activeLinkCode}
      memberActiveSessions={bootstrap.activeSessions}
      memberOfficialBadges={bootstrap.officialBadges}
      memberHiddenBadges={bootstrap.hiddenBadges}
      memberReferrals={bootstrap.referrals}
      lockedSlug={member.profileSlug}
      memberPlan={bootstrap.plan}
      maxStorageMb={member.maxStorageMb}
      draft={bootstrap.draft}
      publishedVersion={bootstrap.publishedVersion}
      hasUnpublishedChanges={bootstrap.hasUnpublishedChanges}
      storageEngine="isolated"
      assets={bootstrap.assets}
      versions={bootstrap.versions}
      analytics={bootstrap.analytics}
    />
  );
}
