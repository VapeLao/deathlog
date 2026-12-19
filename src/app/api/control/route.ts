import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getAuthenticatedOwner, verifySameOrigin } from "@/lib/auth";
import { getAuthenticatedMember } from "@/lib/member-auth";
import {
  controlCreatePromoCode,
  controlCreateUser,
  controlDeleteMediaFile,
  controlDeletePromoCode,
  controlDeleteUser,
  controlFulfillOrder,
  controlGrantEarlyToAll,
  controlKickAllNonStaffSessions,
  controlKickUserSessions,
  controlOverrideDiscordStatus,
  controlPushDiscordRole,
  controlResetAllUids,
  controlResetUserPassword,
  controlResetUserProfileConfig,
  controlSetUserActive,
  controlSetUserBadges,
  controlSetUserBan,
  controlSetUserEmail,
  controlSetUserStorageQuota,
  controlSetUserUid,
  controlSetUserViews,
  controlUpdatePlatformSettings,
  controlUpdateUsername,
  controlUpdateUserPlan,
  controlUpdateUserRole,
  controlWipeUserViews,
  getControlSnapshot,
  getMemberStaffRole,
  logControlAudit,
  type StaffRole,
} from "@/lib/control-store";
import { OFFICIAL_BADGE_IDS, type OfficialBadgeId } from "@/lib/badges";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function resolveViewer(): Promise<{
  role: "founder" | "moderator";
  name: string;
} | null> {
  const owner = await getAuthenticatedOwner();
  if (owner) return { role: "founder", name: owner.username };
  const member = await getAuthenticatedMember();
  if (!member) return null;
  const role = await getMemberStaffRole(member.id);
  if (role === "founder") {
    return { role: "founder", name: member.username };
  }
  return null;
}

export async function GET() {
  const viewer = await resolveViewer();
  if (!viewer) {
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }
  if (!checkRateLimit(`control:${viewer.name}`, 60, 60_000)) {
    return NextResponse.json({ error: "Too many control requests." }, { status: 429, headers: { "Cache-Control": "no-store" } });
  }
  const snapshot = await getControlSnapshot(viewer.role, viewer.name);
  return NextResponse.json(snapshot, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const viewer = await resolveViewer();
  if (!viewer) {
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }
  if (!checkRateLimit(`control:${viewer.name}`, 60, 60_000)) {
    return NextResponse.json({ error: "Too many control requests." }, { status: 429, headers: { "Cache-Control": "no-store" } });
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const action = typeof body?.action === "string" ? body.action : "";
  const memberId = typeof body?.memberId === "string" ? body.memberId : "";
  const targetLabel = typeof body?.targetLabel === "string" ? body.targetLabel : memberId;

  const requireFounder = () => {
    if (viewer.role !== "founder") {
      throw new Error("Founder permission required.");
    }
  };

  try {
    let message = "Done";

    switch (action) {
      case "create-user": {
        requireFounder();
        const created = await controlCreateUser({
          username: String(body?.username || ""),
          password: String(body?.password || ""),
          plan: body?.plan === "premium" ? "premium" : "free",
          staffRole: (body?.staffRole as StaffRole) || "none",
        });
        await logControlAudit(viewer.name, viewer.role, "create-user", `@${created.username}`, `UID #${created.uid}`);
        message = `Created @${created.username} (UID #${created.uid})`;
        break;
      }
      case "set-plan": {
        requireFounder();
        const plan = body?.plan === "premium" ? "premium" : "free";
        await controlUpdateUserPlan(memberId, plan);
        await logControlAudit(viewer.name, viewer.role, "set-plan", targetLabel, plan);
        break;
      }
      case "set-role": {
        requireFounder();
        const nextRole: StaffRole =
          body?.role === "founder" || body?.role === "moderator" ? body.role : "none";
        await controlUpdateUserRole(memberId, nextRole);
        await logControlAudit(viewer.name, viewer.role, "set-role", targetLabel, nextRole);
        break;
      }
      case "set-username": {
        requireFounder();
        const nextName = String(body?.username || "");
        await controlUpdateUsername(memberId, nextName);
        await logControlAudit(viewer.name, viewer.role, "set-username", targetLabel, nextName);
        break;
      }
      case "set-uid": {
        requireFounder();
        const uid = Number(body?.uid || 1);
        await controlSetUserUid(memberId, uid);
        await logControlAudit(viewer.name, viewer.role, "set-uid", targetLabel, `UID #${uid}`);
        break;
      }
      case "reset-password": {
        requireFounder();
        await controlResetUserPassword(memberId, String(body?.password || ""));
        await logControlAudit(viewer.name, viewer.role, "reset-password", targetLabel, "Password rotated");
        break;
      }
      case "set-email": {
        requireFounder();
        await controlSetUserEmail(memberId, String(body?.email || ""));
        await logControlAudit(viewer.name, viewer.role, "set-email", targetLabel, "Updated email");
        break;
      }
      case "override-discord": {
        requireFounder();
        const verified = Boolean(body?.verified);
        const inGuild = Boolean(body?.inGuild);
        await controlOverrideDiscordStatus(memberId, verified, inGuild);
        await logControlAudit(
          viewer.name,
          viewer.role,
          "override-discord",
          targetLabel,
          `verified=${verified}, inGuild=${inGuild}`
        );
        break;
      }
      case "kick-sessions": {
        if (viewer.role === "moderator" && (await getMemberStaffRole(memberId)) !== "none") {
          return NextResponse.json({ error: "Cannot moderate staff accounts." }, { status: 403 });
        }
        await controlKickUserSessions(memberId);
        await logControlAudit(viewer.name, viewer.role, "kick-sessions", targetLabel, "Sessions revoked");
        break;
      }
      case "kick-all-sessions": {
        requireFounder();
        await controlKickAllNonStaffSessions();
        await logControlAudit(viewer.name, viewer.role, "kick-all-sessions", "ALL", "Non-staff sessions cleared");
        break;
      }
      case "reset-profile": {
        requireFounder();
        await controlResetUserProfileConfig(memberId);
        await logControlAudit(viewer.name, viewer.role, "reset-profile", targetLabel, "Config wiped to blank");
        break;
      }
      case "wipe-views": {
        requireFounder();
        await controlWipeUserViews(memberId);
        await logControlAudit(viewer.name, viewer.role, "wipe-views", targetLabel, "Views cleared");
        break;
      }
      case "set-views": {
        requireFounder();
        const rawViews = Number(body?.views ?? 0);
        if (!Number.isFinite(rawViews) || rawViews < 0) {
          throw new Error("Enter a valid non-negative view count.");
        }
        const applied = await controlSetUserViews(memberId, rawViews);
        await logControlAudit(viewer.name, viewer.role, "set-views", targetLabel, `${applied} views`);
        message = `Views set to ${applied.toLocaleString()}`;
        break;
      }
      case "set-ban": {
        if (viewer.role === "moderator" && (await getMemberStaffRole(memberId)) !== "none") {
          return NextResponse.json({ error: "Cannot moderate staff accounts." }, { status: 403 });
        }
        const banned = Boolean(body?.banned);
        const reason = typeof body?.reason === "string" ? body.reason : "";
        await controlSetUserBan(memberId, banned, reason);
        await logControlAudit(viewer.name, viewer.role, banned ? "ban" : "unban", targetLabel, reason);
        break;
      }
      case "set-active": {
        if (viewer.role === "moderator" && (await getMemberStaffRole(memberId)) !== "none") {
          return NextResponse.json({ error: "Cannot moderate staff accounts." }, { status: 403 });
        }
        const active = Boolean(body?.active);
        await controlSetUserActive(memberId, active);
        await logControlAudit(viewer.name, viewer.role, active ? "enable" : "disable", targetLabel);
        break;
      }
      case "set-badges": {
        if (viewer.role === "moderator" && (await getMemberStaffRole(memberId)) !== "none") {
          return NextResponse.json({ error: "Cannot moderate staff accounts." }, { status: 403 });
        }
        const validSet = new Set<string>(OFFICIAL_BADGE_IDS);
        const rawBadges = Array.isArray(body?.badges)
          ? (body.badges as unknown[]).filter(
              (b): b is OfficialBadgeId => typeof b === "string" && validSet.has(b)
            )
          : [];
        const allowedForMod: OfficialBadgeId[] = ["verified", "early", "donor"];
        let badges: OfficialBadgeId[];
        if (viewer.role === "founder") {
          badges = Array.from(new Set(rawBadges));
        } else {
          // Preserve protected badges (staff, developer, booster, recruiter) when a moderator updates badges
          const db = await getDb();
          const curRes = await db.query<{ official_badges: unknown }>(
            "SELECT official_badges FROM member_accounts WHERE id = $1 LIMIT 1",
            [memberId]
          );
          const curRaw = curRes.rows[0]?.official_badges;
          const curArr: OfficialBadgeId[] = Array.isArray(curRaw)
            ? curRaw.filter((b): b is OfficialBadgeId => typeof b === "string" && validSet.has(b))
            : [];
          const preserved = curArr.filter((b) => !allowedForMod.includes(b));
          const modUpdated = rawBadges.filter((b) => allowedForMod.includes(b));
          badges = Array.from(new Set([...preserved, ...modUpdated]));
        }
        await controlSetUserBadges(memberId, badges);
        await logControlAudit(viewer.name, viewer.role, "set-badges", targetLabel, badges.join(","));
        break;
      }
      case "set-storage": {
        requireFounder();
        const mb = Number(body?.maxStorageMb || 150);
        await controlSetUserStorageQuota(memberId, mb);
        await logControlAudit(viewer.name, viewer.role, "set-storage", targetLabel, `${mb} MB`);
        break;
      }
      case "delete-user": {
        requireFounder();
        await controlDeleteUser(memberId);
        await logControlAudit(viewer.name, viewer.role, "delete-user", targetLabel, "Deleted permanently");
        break;
      }
      case "reset-uids": {
        requireFounder();
        const count = await controlResetAllUids();
        await logControlAudit(viewer.name, viewer.role, "reset-uids", "ALL", `Re-numbered ${count} accounts`);
        break;
      }
      case "grant-early-all": {
        requireFounder();
        const count = await controlGrantEarlyToAll();
        await logControlAudit(viewer.name, viewer.role, "grant-early-all", "ALL", `Added Early to ${count} users`);
        message = `Granted Early badge to ${count} users`;
        break;
      }
      case "update-platform": {
        requireFounder();
        await controlUpdatePlatformSettings({
          maintenanceMode:
            typeof body?.maintenanceMode === "boolean" ? body.maintenanceMode : undefined,
          registrationsLocked:
            typeof body?.registrationsLocked === "boolean" ? body.registrationsLocked : undefined,
          announcementEnabled:
            typeof body?.announcementEnabled === "boolean" ? body.announcementEnabled : undefined,
          announcementText:
            typeof body?.announcementText === "string" ? body.announcementText : undefined,
        });
        await logControlAudit(viewer.name, viewer.role, "update-platform", "GLOBAL", "Platform settings updated");
        break;
      }
      case "create-promo": {
        requireFounder();
        const reward =
          body?.reward === "verified" || body?.reward === "donor" ? body.reward : "premium";
        const code = await controlCreatePromoCode(
          reward,
          Number(body?.maxUses || 1),
          typeof body?.code === "string" ? body.code : undefined
        );
        await logControlAudit(viewer.name, viewer.role, "create-promo", code, `${reward} (${body?.maxUses || 1} uses)`);
        message = `Created promo code ${code}`;
        break;
      }
      case "delete-promo": {
        requireFounder();
        const code = String(body?.code || "");
        await controlDeletePromoCode(code);
        await logControlAudit(viewer.name, viewer.role, "delete-promo", code);
        break;
      }
      case "delete-media": {
        requireFounder();
        const assetId = String(body?.assetId || "");
        await controlDeleteMediaFile(assetId);
        await logControlAudit(viewer.name, viewer.role, "delete-media", assetId);
        break;
      }
      case "push-discord-role": {
        requireFounder();
        const productId = String(body?.productId || "premium");
        const r = await controlPushDiscordRole(memberId, productId);
        await logControlAudit(
          viewer.name,
          viewer.role,
          "push-discord-role",
          targetLabel,
          r.assigned ? `Assigned ${productId}` : r.reason || "Failed"
        );
        if (!r.assigned) {
          return NextResponse.json({ error: r.reason || "Could not assign role" }, { status: 400 });
        }
        message = `Pushed ${productId} Discord role to ${targetLabel}`;
        break;
      }
      case "mark-order-paid": {
        requireFounder();
        const orderId = typeof body?.orderId === "string" ? body.orderId : "";
        if (!orderId) return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
        await controlFulfillOrder(orderId);
        await logControlAudit(viewer.name, viewer.role, "mark-order-paid", orderId, "Fulfilled + Discord role");
        break;
      }
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }

    const snapshot = await getControlSnapshot(viewer.role, viewer.name);
    return NextResponse.json({ ok: true, message, ...snapshot }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Action failed";
    return NextResponse.json({ error: msg }, { status: msg.includes("Founder") ? 403 : 400 });
  }
}
