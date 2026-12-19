import type { Metadata } from "next";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { SiteFooter, SiteHeader } from "@/components/layout/SiteChrome";
import { UpgradesShowcase } from "@/components/upgrades/UpgradesShowcase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "deathlog ┃ upgrades",
  description:
    "Lifetime Premium promo ($3.99, down from $6.99), full Free vs Premium comparison, and DEATHLOG profile add-ons.",
};

export default async function UpgradesPage() {
  const member = await getAuthenticatedMember();

  return (
    <div className="min-h-[100dvh] bg-black text-[#f4f4f6] relative overflow-x-hidden selection:bg-white/25 selection:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 65% 40% at 50% -10%, rgba(255,255,255,0.085), transparent 65%), #000000",
        }}
      />

      <SiteHeader isSignedIn={Boolean(member)} />
      <UpgradesShowcase
        isSignedIn={Boolean(member)}
        signedInHandle={member?.username || ""}
      />
      <SiteFooter />
    </div>
  );
}
