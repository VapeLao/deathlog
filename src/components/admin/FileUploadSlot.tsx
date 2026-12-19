"use client";

import React, { useRef, useState } from "react";
import { Film, Music, Trash2, Upload, Image as ImageIcon } from "lucide-react";
import { MediaAsset } from "@/lib/types";

interface Props {
  label: string;
  category: string;
  accept: string;
  value: string;
  onChange: (url: string, asset?: MediaAsset) => void;
  onUploaded?: (asset: MediaAsset) => void;
  compact?: boolean;
  hideUrlInput?: boolean;
  apiBase?: string;
}

export async function uploadStudioFile({
  file,
  category,
  apiBase = "/admin/api",
  onProgress,
}: {
  file: File;
  category: string;
  apiBase?: string;
  onProgress?: (pct: number | null) => void;
}): Promise<{ asset?: MediaAsset; error?: string }> {
  try {
    const CHUNK_THRESHOLD = 2.5 * 1024 * 1024; // 2.5 MB -> use chunked upload to bypass Vercel's 4.5 MB limit
    const CHUNK_SIZE = 1.8 * 1024 * 1024; // 1.8 MB per chunk

    if (file.size > CHUNK_THRESHOLD && apiBase === "/studio/api") {
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
      const uploadId = `up_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      let finalAsset: MediaAsset | null = null;

      for (let idx = 0; idx < totalChunks; idx++) {
        const start = idx * CHUNK_SIZE;
        const end = Math.min(file.size, start + CHUNK_SIZE);
        const blob = file.slice(start, end);
        const fd = new FormData();
        fd.append("chunk", new File([blob], file.name, { type: file.type || "application/octet-stream" }));
        fd.append("uploadId", uploadId);
        fd.append("chunkIndex", String(idx));
        fd.append("totalChunks", String(totalChunks));
        fd.append("filename", file.name);
        fd.append("mimeType", file.type || "");
        fd.append("category", category);

        const res = await fetch(`${apiBase}/upload/chunk`, { method: "POST", body: fd });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          return { error: data?.error || `Upload failed (HTTP ${res.status})` };
        }
        onProgress?.(Math.round(((idx + 1) / totalChunks) * 100));
        if (data?.asset) {
          finalAsset = data.asset as MediaAsset;
        }
      }

      if (finalAsset) {
        return { asset: finalAsset };
      }
      return { error: "Upload finished without returning asset." };
    }

    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", category);
    const res = await fetch(`${apiBase}/upload`, { method: "POST", body: fd });
    if (res.status === 413) {
      return { error: "File too large for direct upload. Try a smaller file." };
    }
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { error: data?.error || "Upload failed" };
    }
    if (data?.asset) {
      return { asset: data.asset as MediaAsset };
    }
    return { error: "Upload failed" };
  } catch {
    return { error: "Network error while uploading" };
  }
}

export function FileUploadSlot({
  label,
  category,
  accept,
  value,
  onChange,
  onUploaded,
  compact = false,
  hideUrlInput = false,
  apiBase = "/admin/api",
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [error, setError] = useState("");

  const isVideo = /\.(mp4|webm|mov|ogv|m4v|mkv)(\?|$)/i.test(value);
  const isAudio = /\.(mp3|wav|ogg|m4a|flac|aac|opus|weba)(\?|$)/i.test(value);

  const handleFile = async (file: File) => {
    setError("");
    setUploading(true);
    setUploadPct(null);
    try {
      const result = await uploadStudioFile({
        file,
        category,
        apiBase,
        onProgress: setUploadPct,
      });
      if (result.error) {
        setError(result.error);
      } else if (result.asset) {
        onChange(result.asset.url, result.asset);
        onUploaded?.(result.asset);
      }
    } finally {
      setUploading(false);
      setUploadPct(null);
    }
  };

  return (
    <div className="dl-upload space-y-1.5">
      <div className="dl-upload-head flex items-center justify-between">
        <span className="dl-upload-label text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          {label}
        </span>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-[11px] text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            Clear
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />

      {!compact ? (
        <div
          onClick={() => !uploading && inputRef.current?.click()}
          className="relative group h-28 rounded-2xl border border-dashed border-white/[0.14] bg-white/[0.02] hover:border-white/35 overflow-hidden flex items-center justify-center cursor-pointer transition"
        >
          {value ? (
            isVideo ? (
              <div className="flex flex-col items-center gap-1.5 text-zinc-200">
                <Film className="w-6 h-6" />
                <span className="font-mono text-[11px] text-zinc-300 px-3 truncate max-w-full">
                  Video uploaded · click to replace
                </span>
              </div>
            ) : isAudio ? (
              <div className="flex flex-col items-center gap-1.5 text-zinc-200">
                <Music className="w-6 h-6" />
                <span className="font-mono text-[11px] text-zinc-300 px-3 truncate max-w-full">
                  Audio uploaded · click to replace
                </span>
              </div>
            ) : category === "avatar" || category === "favicon" || category === "badge" ? (
              <>
                <img
                  src={value}
                  alt={label}
                  className="w-20 h-20 rounded-2xl object-cover border border-white/15 shadow-lg"
                />
                <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center text-xs font-medium text-white transition">
                  Click to replace
                </div>
              </>
            ) : (
              <>
                <img src={value} alt={label} className="w-full h-full object-cover object-center" />
                <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center text-xs font-medium text-white transition">
                  Click to replace
                </div>
              </>
            )
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-zinc-400 group-hover:text-zinc-200 transition">
              {accept.includes("audio") ? (
                <Music className="w-5 h-5" />
              ) : accept.includes("video") ? (
                <Film className="w-5 h-5" />
              ) : (
                <ImageIcon className="w-5 h-5" />
              )}
              <span className="text-xs">
                {uploading
                  ? uploadPct !== null
                    ? `Uploading ${uploadPct}%...`
                    : "Uploading..."
                  : "Click to upload file"}
              </span>
            </div>
          )}
        </div>
      ) : hideUrlInput ? (
        <div className="dl-upload-row flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            {accept.includes("audio") ? (
              <Music className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            ) : accept.includes("video") ? (
              <Film className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            ) : (
              <ImageIcon className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            )}
            <span className="font-mono text-xs text-zinc-300 truncate">
              {value
                ? decodeURIComponent(value.split("?")[0].split("/").pop() || "Uploaded file")
                : accept.includes("audio")
                  ? "No audio file uploaded"
                  : "No file uploaded"}
            </span>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/[0.07] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06] text-xs font-medium text-zinc-100 transition cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? "..." : value ? "Replace" : "Upload"}</span>
          </button>
        </div>
      ) : (
        <div className="dl-upload-row flex items-center gap-2">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Paste URL or upload file"
            className="dl-input flex-1 font-mono text-xs"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/[0.07] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06] text-xs font-medium text-zinc-100 transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? "..." : "Upload"}</span>
          </button>
        </div>
      )}

      {error && <p className="text-[11px] text-rose-400">{error}</p>}
    </div>
  );
}
