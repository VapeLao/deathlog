import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { sanitizeNextPath } from "@/lib/safe-next";
import { MemberAuthView } from "@/components/admin/MemberAuthView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "deathlog ┃ login",
  description: "Sign in to your deathlog.lol account.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [params, member] = await Promise.all([searchParams, getAuthenticatedMember()]);
  const nextPath = sanitizeNextPath(params.next);

  if (member) {
    redirect(nextPath || "/overview");
  }

  return <MemberAuthView nextPath={nextPath} />;
}
