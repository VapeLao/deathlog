"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2, X } from "lucide-react";

interface PendingProfile {
  provider: "google" | "discord";
  displayName: string;
  avatarUrl: string;
  suggestedName: string;
}

export default function ChooseUsernamePage() {
  const router = useRouter();
  const [pending, setPending] = useState<PendingProfile | null>(null);
  const [loadingPending, setLoadingPending] = useState(true);
  const [username, setUsername] = useState("");
  const [availState, setAvailState] = useState<"idle" | "checking" | "ok" | "taken">("idle");
  const [availMsg, setAvailMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/oauth/complete", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.ok) {
          router.replace("/login");
          return;
        }
        setPending(data);
        const clean = (data.suggestedName || "")
          .toLowerCase()
          .replace(/[^a-z0-9._-]/g, "")
          .slice(0, 32);
        setUsername(clean);
      })
      .catch(() => router.replace("/login"))
      .finally(() => setLoadingPending(false));
  }, [router]);

  useEffect(() => {
    const clean = username.trim().toLowerCase();
    if (clean.length < 2) {
      setAvailState("idle");
      setAvailMsg("");
      return;
    }
    setAvailState("checking");
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/public/username-check?u=${encodeURIComponent(clean)}`);
        const data = await res.json().catch(() => ({}));
        if (data.available) {
          setAvailState("ok");
          setAvailMsg(`deathlog.lol/${clean} is available`);
        } else {
          setAvailState("taken");
          setAvailMsg(data.reason || "That username is already taken");
        }
      } catch {
        setAvailState("idle");
      }
    }, 280);
    return () => window.clearTimeout(t);
  }, [username]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || username.trim().length < 2) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/auth/oauth/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim().toLowerCase() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not claim that username.");
        return;
      }
      router.replace(data.redirectTo || "/overview");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingPending) {
    return (
      <main className="min-h-screen bg-[#050507] text-zinc-400 flex items-center justify-center text-xs">
        <Loader2 className="w-4 h-4 animate-spin" />
      </main>
    );
  }

  if (!pending) return null;

  return (
    <main className="min-h-screen bg-[#050507] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] rounded-2xl border border-white/[0.1] bg-[#0B0B0F] p-7 space-y-6 shadow-[0_32px_90px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png?v=6" alt="deathlog.lol" className="w-7 h-7 object-contain" />
            <span className="font-brand text-sm font-semibold text-white">deathlog.lol</span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
            {pending.provider}
          </span>
        </div>

        <div className="flex items-center gap-3.5">
          {pending.avatarUrl && (
            <img
              src={pending.avatarUrl}
              alt=""
              className="w-11 h-11 rounded-xl object-cover border border-white/15 shrink-0"
            />
          )}
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-white">
              Choose your username
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Pick the handle for your public deathlog.lol page.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1.5">Your Link</label>
            <div className="flex items-center rounded-xl border border-white/[0.12] bg-black/70 px-3.5 focus-within:border-white/40 transition">
              <span className="text-xs font-mono text-zinc-500 select-none">deathlog.lol/</span>
              <input
                type="text"
                required
                autoFocus
                minLength={2}
                maxLength={32}
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""));
                  setError("");
                }}
                placeholder="yourname"
                className="w-full bg-transparent py-2.5 px-0.5 text-sm font-mono text-white outline-none placeholder:text-zinc-600"
              />
              {availState === "checking" && (
                <Loader2 className="w-3.5 h-3.5 text-zinc-500 animate-spin shrink-0" />
              )}
              {availState === "ok" && <Check className="w-4 h-4 text-white shrink-0" />}
              {availState === "taken" && <X className="w-4 h-4 text-zinc-400 shrink-0" />}
            </div>
            {availMsg && (
              <p
                className={`mt-1.5 text-[11px] font-mono ${
                  availState === "ok" ? "text-zinc-300" : "text-zinc-500"
                }`}
              >
                {availMsg}
              </p>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 text-xs text-zinc-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || username.trim().length < 2 || availState === "taken"}
            className="w-full h-10 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition disabled:opacity-40 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              <>
                <span>Claim Handle &amp; Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </form>

        <div className="text-center">
          <Link href="/login" className="text-[11px] text-zinc-500 hover:text-white transition">
            Cancel and return to login
          </Link>
        </div>
      </div>
    </main>
  );
}
