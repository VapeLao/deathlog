import { notFound } from "next/navigation";
import { getAuthenticatedOwner } from "@/lib/auth";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { getControlSnapshot, getMemberStaffRole } from "@/lib/control-store";
import { FounderControlPanel } from "@/components/control/FounderControlPanel";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "deathlog ┃ control",
  robots: { index: false, follow: false },
};

export default async function ControlPage() {
  const owner = await getAuthenticatedOwner();
  let viewerRole: "founder" | "moderator" | null = owner ? "founder" : null;
  let viewerName = owner?.username || "founder";

  if (!viewerRole) {
    const member = await getAuthenticatedMember();
    if (member) {
      const role = await getMemberStaffRole(member.id);
      if (role === "founder") {
        viewerRole = "founder";
        viewerName = member.username;
      }
    }
  }

  if (!viewerRole) {
    notFound();
  }

  const initial = await getControlSnapshot(viewerRole, viewerName);
  return <FounderControlPanel initial={initial} />;
}
