import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  INTERNAL_GATE_HEADER_NONCE,
  INTERNAL_GATE_HEADER_SIG,
  INTERNAL_GATE_HEADER_TS,
  normalizeGateSlug,
  verifyInternalGateProof,
} from "@/lib/gate-crypto";
import { GateUnlockForm } from "@/components/admin/GateUnlockForm";
import { getOwnerTotpStatus } from "@/lib/totp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Access",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default async function GateEntryPage() {
  const isLocked = process.env.ADMIN_LOCKED?.trim().toLowerCase() === "true";
  const accessKey = process.env.ADMIN_ACCESS_KEY?.trim() || "";
  const gateSlug = normalizeGateSlug(process.env.ADMIN_GATE_SLUG);

  if (isLocked || !gateSlug || accessKey.length < 8) {
    notFound();
  }

  const hdrs = await headers();
  const verified = await verifyInternalGateProof({
    secretKey: accessKey,
    method: "GET",
    slug: gateSlug,
    ts: hdrs.get(INTERNAL_GATE_HEADER_TS),
    nonce: hdrs.get(INTERNAL_GATE_HEADER_NONCE),
    sig: hdrs.get(INTERNAL_GATE_HEADER_SIG),
  });

  if (!verified.ok) {
    notFound();
  }

  const totpStatus = await getOwnerTotpStatus();

  return <GateUnlockForm totpEnabled={totpStatus.enabled} />;
}
