import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { localUploadsRoot } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EXT_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".bmp": "image/bmp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".cur": "image/x-win-bitmap",
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".ogv": "video/ogg",
  ".mkv": "video/x-matroska",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".opus": "audio/opus",
  ".weba": "audio/webm",
  ".flac": "audio/flac",
};

const MAX_SERVERLESS_RANGE_BYTES = 2 * 1024 * 1024; // 2 MB max per HTTP 206 chunk (under Vercel's 4.5 MB response limit)

function serveBufferWithRange(
  req: NextRequest,
  buffer: Buffer,
  contentType: string,
  extraHeaders: Record<string, string>
): NextResponse {
  const fileSize = buffer.length;
  const range = req.headers.get("range");

  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match && (match[1] || match[2])) {
      let start = 0;
      let end = fileSize - 1;
      if (!match[1] && match[2]) {
        const suffixLen = Number(match[2]);
        start = Math.max(0, fileSize - suffixLen);
      } else {
        start = Number(match[1]);
        end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
      }
      if (start >= fileSize || start > end) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${fileSize}` },
        });
      }
      // Cap each 206 chunk to 2 MB so Vercel never rejects large videos with FUNCTION_PAYLOAD_TOO_LARGE
      end = Math.min(end, start + MAX_SERVERLESS_RANGE_BYTES - 1);
      const slice = buffer.subarray(start, end + 1);
      return new NextResponse(new Uint8Array(slice), {
        status: 206,
        headers: {
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(slice.length),
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
          ...extraHeaders,
        },
      });
    }
  }

  // If a non-Range request asks for a large media file (> 3.5 MB), return the first 2 MB as 206 Partial Content
  if (fileSize > 3.5 * 1024 * 1024) {
    const end = Math.min(fileSize - 1, MAX_SERVERLESS_RANGE_BYTES - 1);
    const slice = buffer.subarray(0, end + 1);
    return new NextResponse(new Uint8Array(slice), {
      status: 206,
      headers: {
        "Content-Range": `bytes 0-${end}/${fileSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": String(slice.length),
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
        ...extraHeaders,
      },
    });
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(fileSize),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      ...extraHeaders,
    },
  });
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (
    !segments ||
    segments.length === 0 ||
    segments.some((s) => !s || s === "." || s === ".." || /[\\/\0]/.test(s))
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const storageKey = segments.join("/");
  const ext = path.extname(storageKey).toLowerCase();
  const extraSecurityHeaders: Record<string, string> = {
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  };

  // 1. Try local disk first (local development)
  const root = path.resolve(localUploadsRoot());
  const target = path.resolve(root, ...segments);
  if (target.startsWith(root + path.sep)) {
    try {
      const stat = await fsp.stat(target);
      if (stat.isFile()) {
        const contentType = EXT_MIME[ext] ?? "application/octet-stream";
        const fileSize = stat.size;
        const range = req.headers.get("range");
        if (range) {
          const match = /^bytes=(\d*)-(\d*)$/.exec(range);
          if (match) {
            const start = match[1] ? Number(match[1]) : 0;
            const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
            if (start >= fileSize || start > end) {
              return new NextResponse(null, {
                status: 416,
                headers: { "Content-Range": `bytes */${fileSize}` },
              });
            }
            const chunkSize = end - start + 1;
            const stream = fs.createReadStream(target, { start, end });
            const webStream = new ReadableStream({
              start(controller) {
                stream.on("data", (chunk) => controller.enqueue(chunk));
                stream.on("end", () => controller.close());
                stream.on("error", (err) => controller.error(err));
              },
              cancel() {
                stream.destroy();
              },
            });
            return new NextResponse(webStream, {
              status: 206,
              headers: {
                "Content-Range": `bytes ${start}-${end}/${fileSize}`,
                "Accept-Ranges": "bytes",
                "Content-Length": String(chunkSize),
                "Content-Type": contentType,
                "Cache-Control": "public, max-age=31536000, immutable",
                ...extraSecurityHeaders,
              },
            });
          }
        }
        const data = await fsp.readFile(target);
        return new NextResponse(data, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Content-Length": String(fileSize),
            "Accept-Ranges": "bytes",
            "Cache-Control": "public, max-age=31536000, immutable",
            ...extraSecurityHeaders,
          },
        });
      }
    } catch {
      // Not on local disk — fall through to PostgreSQL media_blobs
    }
  }

  // 2. Serve persistent blob from PostgreSQL (Vercel serverless production)
  try {
    const db = await getDb();
    const res = await db.query<{ mime_type: string; data_base64: string }>(
      "SELECT mime_type, data_base64 FROM media_blobs WHERE storage_key = $1",
      [storageKey]
    );
    const row = res.rows[0];
    if (!row || !row.data_base64) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const buffer = Buffer.from(row.data_base64, "base64");
    const contentType = row.mime_type || EXT_MIME[ext] || "application/octet-stream";
    return serveBufferWithRange(req, buffer, contentType, extraSecurityHeaders);
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
