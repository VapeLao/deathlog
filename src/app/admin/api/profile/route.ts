import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedOwner, verifySameOrigin } from "@/lib/auth";
import {
  getAdminBootstrap,
  publishProfile,
  restoreProfileVersion,
  saveProfileDraft,
} from "@/lib/profile-store";
import { profileConfigSchema } from "@/lib/types";

export async function GET() {
  const owner = await getAuthenticatedOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await getAdminBootstrap();
  return NextResponse.json({ owner: owner.username, ...data });
}

export async function PUT(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const owner = await getAuthenticatedOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = profileConfigSchema.safeParse(body?.config ?? body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile configuration." },
      { status: 400 }
    );
  }

  const saved = await saveProfileDraft(parsed.data);
  return NextResponse.json({ ok: true, config: parsed.data, ...saved });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const owner = await getAuthenticatedOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const action = body?.action;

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
    const result = await publishProfile(config, typeof body.note === "string" ? body.note : "");
    const fresh = await getAdminBootstrap();
    return NextResponse.json({ ok: true, ...result, versions: fresh.versions });
  }

  if (action === "restore" && typeof body.versionId === "string") {
    const restored = await restoreProfileVersion(body.versionId);
    if (!restored) {
      return NextResponse.json({ error: "Version not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, config: restored });
  }

  if (action === "discard") {
    const boot = await getAdminBootstrap();
    await saveProfileDraft(boot.published);
    return NextResponse.json({ ok: true, config: boot.published });
  }

  return NextResponse.json({ error: "Invalid action." }, { status: 400 });
}
