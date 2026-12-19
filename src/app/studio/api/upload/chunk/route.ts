import fsp from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp, verifySameOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { isLocalDevMode, localUploadsRoot, saveMemberUploadedBuffer } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CHUNK_BYTES = 3 * 1024 * 1024; // 3 MB per chunk (safely under Vercel's 4.5 MB limit)
const MAX_CHUNKS = 60;

let chunksTableReady = false;
async function ensureChunksTable() {
  if (chunksTableReady) return;
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS media_upload_chunks (
      upload_id TEXT NOT NULL,
      member_id TEXT NOT NULL,
      chunk_index INTEGER NOT NULL,
      data_base64 TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (upload_id, chunk_index)
    )
  `);
  chunksTableReady = true;
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const localDev = isLocalDevMode();
  const ip = getClientIp(req);
  if (!(await checkDistributedRateLimit(`studio-chunk:${member.id}:${ip}`, localDev ? 600 : 120, 10 * 60_000))) {
    return NextResponse.json({ error: "Too many upload requests. Try again shortly." }, { status: 429 });
  }

  try {
    const form = await req.formData();
    const chunkFile = form.get("chunk");
    const uploadId = String(form.get("uploadId") ?? "").trim();
    const chunkIndex = Number(form.get("chunkIndex"));
    const totalChunks = Number(form.get("totalChunks"));
    const filename = String(form.get("filename") ?? "video.mp4").trim();
    const mimeType = String(form.get("mimeType") ?? "").trim();
    const category = String(form.get("category") ?? "background").trim();

    if (!(chunkFile instanceof File)) {
      return NextResponse.json({ error: "Missing file chunk." }, { status: 400 });
    }
    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(uploadId)) {
      return NextResponse.json({ error: "Invalid uploadId." }, { status: 400 });
    }
    if (
      !Number.isInteger(chunkIndex) ||
      !Number.isInteger(totalChunks) ||
      totalChunks < 1 ||
      totalChunks > MAX_CHUNKS ||
      chunkIndex < 0 ||
      chunkIndex >= totalChunks
    ) {
      return NextResponse.json({ error: "Invalid chunk index." }, { status: 400 });
    }

    const chunkBuf = Buffer.from(await chunkFile.arrayBuffer());
    if (chunkBuf.length === 0 || chunkBuf.length > MAX_CHUNK_BYTES) {
      return NextResponse.json({ error: "Chunk size out of bounds." }, { status: 400 });
    }

    const quotaMb = localDev
      ? 2048
      : Math.max(1, member.maxStorageMb || (member.plan === "premium" ? 25 : 10));

    // Fast local disk chunk staging when not on Vercel serverless
    if (process.env.VERCEL !== "1") {
      const chunkDir = path.join(localUploadsRoot(), ".chunks", `${member.id}_${uploadId}`);
      await fsp.mkdir(chunkDir, { recursive: true });
      await fsp.writeFile(path.join(chunkDir, `${chunkIndex}.part`), chunkBuf);

      if (chunkIndex < totalChunks - 1) {
        return NextResponse.json({ ok: true, received: chunkIndex + 1, totalChunks });
      }

      const buffers: Buffer[] = [];
      try {
        for (let i = 0; i < totalChunks; i++) {
          buffers.push(await fsp.readFile(path.join(chunkDir, `${i}.part`)));
        }
      } catch {
        await fsp.rm(chunkDir, { recursive: true, force: true }).catch(() => {});
        return NextResponse.json(
          { error: "Incomplete upload chunks. Please try uploading again." },
          { status: 400 }
        );
      }
      await fsp.rm(chunkDir, { recursive: true, force: true }).catch(() => {});

      const combined = Buffer.concat(buffers);
      const asset = await saveMemberUploadedBuffer(
        member.id,
        combined,
        filename,
        mimeType,
        category,
        quotaMb
      );
      return NextResponse.json({ ok: true, asset });
    }

    await ensureChunksTable();
    const db = await getDb();
    // Clean up abandoned upload chunks older than 30 minutes
    await db
      .query("DELETE FROM media_upload_chunks WHERE created_at < NOW() - INTERVAL '30 minutes'")
      .catch(() => {});

    await db.query(
      `INSERT INTO media_upload_chunks (upload_id, member_id, chunk_index, data_base64)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (upload_id, chunk_index) DO UPDATE
       SET data_base64 = EXCLUDED.data_base64, created_at = NOW()`,
      [uploadId, member.id, chunkIndex, chunkBuf.toString("base64")]
    );

    // If not the final chunk yet, acknowledge receipt
    if (chunkIndex < totalChunks - 1) {
      return NextResponse.json({ ok: true, received: chunkIndex + 1, totalChunks });
    }

    // Final chunk received -> stitch all chunks together and save
    const chunksRes = await db.query<{ chunk_index: number; data_base64: string }>(
      `SELECT chunk_index, data_base64
       FROM media_upload_chunks
       WHERE upload_id = $1 AND member_id = $2
       ORDER BY chunk_index ASC`,
      [uploadId, member.id]
    );

    await db
      .query("DELETE FROM media_upload_chunks WHERE upload_id = $1 AND member_id = $2", [
        uploadId,
        member.id,
      ])
      .catch(() => {});

    if (chunksRes.rows.length !== totalChunks) {
      return NextResponse.json(
        { error: "Incomplete upload chunks. Please try uploading again." },
        { status: 400 }
      );
    }

    const combined = Buffer.concat(
      chunksRes.rows.map((r) => Buffer.from(r.data_base64, "base64"))
    );
    const asset = await saveMemberUploadedBuffer(
      member.id,
      combined,
      filename,
      mimeType,
      category,
      quotaMb
    );
    return NextResponse.json({ ok: true, asset });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
