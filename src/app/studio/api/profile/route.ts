import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, verifySameOrigin } from "@/lib/auth";
import { getAuthenticatedMember } from "@/lib/member-auth";
import {
  autosaveMemberProfile,
  getMemberBootstrap,
  publishMemberProfile,
  restoreMemberVersion,
  saveMemberDraft,
} from "@/lib/member-store";
import { profileConfigSchema } from "@/lib/types";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }
  const data = await getMemberBootstrap(member.id);
  if (!data) {
    return NextResponse.json({ error: "Account unavailable" }, { status: 403, headers: NO_STORE });
  }
  return NextResponse.json({ owner: member.username, ...data }, { headers: NO_STORE });
}

export async function PUT(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403, headers: NO_STORE });
  }
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }
  if (!checkRateLimit(`profile-save:${member.id}`, 60, 60_000)) {
    return NextResponse.json({ error: "Too many save requests. Slow down." }, { status: 429, headers: NO_STORE });
  }

  const body = await req.json().catch(() => null);
  const parsed = profileConfigSchema.safeParse(body?.config ?? body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile configuration." },
      { status: 400, headers: NO_STORE }
    );
  }

  const saved = await saveMemberDraft(member.id, parsed.data);
  return NextResponse.json({ ok: true, ...saved }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403, headers: NO_STORE });
  }
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  const body = await req.json().catch(() => ({}));
  const action = body?.action;

  if (action === "autosave") {
    if (!checkRateLimit(`profile-autosave:${member.id}`, 120, 60_000)) {
      return NextResponse.json(
        { error: "Too many auto-save requests. Slow down." },
        { status: 429, headers: NO_STORE }
      );
    }
    const parsed = profileConfigSchema.safeParse(body?.config);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile configuration." },
        { status: 400, headers: NO_STORE }
      );
    }
    const result = await autosaveMemberProfile(member.id, parsed.data);
    return NextResponse.json({ ok: true, ...result }, { headers: NO_STORE });
  }

  if (!checkRateLimit(`profile-publish:${member.id}`, 30, 60_000)) {
    return NextResponse.json({ error: "Too many requests. Slow down." }, { status: 429, headers: NO_STORE });
  }

  if (action === "publish") {
    let config = undefined;
    if (body.config) {
      const parsed = profileConfigSchema.safeParse(body.config);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid profile configuration." },
          { status: 400 }
        );
      }
      config = parsed.data;
    }
    const result = await publishMemberProfile(
      member.id,
      config,
      typeof body.note === "string" ? body.note : ""
    );
    const fresh = await getMemberBootstrap(member.id);
    return NextResponse.json({ ok: true, ...result, versions: fresh?.versions ?? [] });
  }

  if (action === "restore" && typeof body.versionId === "string") {
    const restored = await restoreMemberVersion(member.id, body.versionId);
    if (!restored) {
      return NextResponse.json({ error: "Version not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, config: restored });
  }

  if (action === "discard") {
    const boot = await getMemberBootstrap(member.id);
    if (!boot) return NextResponse.json({ error: "Account unavailable." }, { status: 403 });
    await saveMemberDraft(member.id, boot.published);
    return NextResponse.json({ ok: true, config: boot.published });
  }

  return NextResponse.json({ error: "Invalid action." }, { status: 400 });
}
