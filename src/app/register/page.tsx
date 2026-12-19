import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { getPublicPlatformStats } from "@/lib/member-store";
import { sanitizeNextPath } from "@/lib/safe-next";
import { RegisterView } from "@/components/auth/RegisterView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "deathlog ┃ register",
  description: "Claim your link on deathlog.lol.",
  icons: {
    icon: [{ url: "/favicon.png?v=6", type: "image/png" }],
    shortcut: "/favicon.png?v=6",
    apple: "/apple-touch-icon.png?v=6",
  },
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ u?: string; ref?: string; next?: string }>;
}) {
  const [params, stats, member] = await Promise.all([
    searchParams,
    getPublicPlatformStats(),
    getAuthenticatedMember(),
  ]);
  const nextPath = sanitizeNextPath(params.next);

  if (member) {
    redirect(nextPath || "/overview");
  }

  return (
    <RegisterView
      initialUsername={typeof params.u === "string" ? params.u : ""}
      initialRef={typeof params.ref === "string" ? params.ref : ""}
      initialNext={nextPath}
      registrationOpen={stats.registrationOpen}
    />
  );
}
