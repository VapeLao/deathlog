import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedOwner, verifySameOrigin } from "@/lib/auth";
import {
  createMemberAccount,
  deleteMemberAccount,
  getPlatformSettings,
  listAllVerificationRequests,
  listMemberAccounts,
  OFFICIAL_BADGE_IDS,
  reviewVerificationRequest,
  setPlatformSettings,
  updateMemberAccountAdmin,
} from "@/lib/member-store";

const createSchema = z.object({
  username: z.string().trim().min(2).max(32),
  profileSlug: z.string().trim().min(2).max(32),
  displayName: z.string().trim().max(60).optional(),
  password: z.string().min(10, "Password must be at least 10 characters.").max(128),
  maxStorageMb: z.number().int().min(10).max(250).optional(),
});

const patchSchema = z.object({
  memberId: z.string().min(4).max(64),
  isActive: z.boolean().optional(),
  maxStorageMb: z.number().int().min(10).max(250).optional(),
  newPassword: z.string().min(10, "New password must be at least 10 characters.").max(128).optional(),
  newProfileSlug: z.string().trim().min(2).max(32).optional(),
  revokeSessions: z.boolean().optional(),
  plan: z.enum(["free", "premium"]).optional(),
  officialBadges: z.array(z.enum(OFFICIAL_BADGE_IDS)).max(6).optional(),
});

export async function GET() {
  const owner = await getAuthenticatedOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [members, platform, verificationRequests] = await Promise.all([
    listMemberAccounts(),
    getPlatformSettings(),
    listAllVerificationRequests(),
  ]);
  return NextResponse.json({ members, platform, verificationRequests });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const owner = await getAuthenticatedOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid friend account fields." },
      { status: 400 }
    );
  }

  try {
    const member = await createMemberAccount(parsed.data);
    return NextResponse.json({ ok: true, member });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create friend account." },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const owner = await getAuthenticatedOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);

  if (body && body.action === "set-platform-settings") {
    const platform = await setPlatformSettings({
      registrationOpen:
        typeof body.registrationOpen === "boolean" ? body.registrationOpen : undefined,
    });
    return NextResponse.json({ ok: true, platform });
  }

  if (body && body.action === "review-verification") {
    const requestId = typeof body.requestId === "string" ? body.requestId.trim() : "";
    const decision = body.decision === "approved" || body.decision === "rejected" ? body.decision : null;
    const reviewerNote = typeof body.reviewerNote === "string" ? body.reviewerNote : "";
    if (!requestId || !decision) {
      return NextResponse.json({ error: "Invalid verification review request." }, { status: 400 });
    }
    const review = await reviewVerificationRequest(requestId, decision, reviewerNote);
    if (!review.ok) {
      return NextResponse.json({ error: review.error || "Review failed." }, { status: 400 });
    }
    const [members, verificationRequests] = await Promise.all([
      listMemberAccounts(),
      listAllVerificationRequests(),
    ]);
    return NextResponse.json({ ok: true, members, verificationRequests });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update fields." },
      { status: 400 }
    );
  }

  const result = await updateMemberAccountAdmin(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error || "Update failed." }, { status: 400 });
  }
  const members = await listMemberAccounts();
  return NextResponse.json({ ok: true, members });
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const owner = await getAuthenticatedOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Missing member id." }, { status: 400 });
  }

  const deleted = await deleteMemberAccount(id);
  if (!deleted) {
    return NextResponse.json({ error: "Friend account not found." }, { status: 404 });
  }
  const members = await listMemberAccounts();
  return NextResponse.json({ ok: true, members });
}
