"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, KeyRound, Loader2 } from "lucide-react";

function ResetPasswordInner() {
  const params = useSearchParams();
  const token = params.get("token") || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const handleRequestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not send reset email.");
      } else {
        setDoneMsg(
          data.message || "If an account matches that email, a reset link has been sent."
        );
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Reset failed.");
      } else {
        setDoneMsg(data.message || "Password updated.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#0B0B0F] p-6 sm:p-7 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Login</span>
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
            deathlog.lol
          </span>
        </div>

        <div className="space-y-1">
          <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.1] flex items-center justify-center mb-3">
            <KeyRound className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight">
            {token ? "Choose a new password" : "Reset your password"}
          </h1>
          <p className="text-xs text-zinc-400">
            {token
              ? "Enter a strong new password (at least 8 characters). All existing sessions will be signed out."
              : "Enter the recovery email linked to your deathlog.lol account."}
          </p>
        </div>

        {doneMsg ? (
          <div className="rounded-xl border border-white/[0.12] bg-white/[0.04] p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-white shrink-0 mt-0.5" />
              <p className="text-xs text-zinc-200 leading-relaxed">{doneMsg}</p>
            </div>
            <Link
              href="/login"
              className="block w-full text-center py-2 rounded-xl bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition"
            >
              Return to Sign In
            </Link>
          </div>
        ) : token ? (
          <form onSubmit={handleConfirmReset} className="space-y-3.5">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                className="dl-input text-xs"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Confirm Password</label>
              <input
                type="password"
                required
                minLength={8}
                className="dl-input text-xs"
                placeholder="••••••••"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            {error && (
              <div className="text-xs text-zinc-200 bg-white/[0.06] border border-white/[0.15] rounded-lg px-3 py-2">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Update Password</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleRequestLink} className="space-y-3.5">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Recovery Email</label>
              <input
                type="email"
                required
                className="dl-input text-xs"
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {error && (
              <div className="text-xs text-zinc-200 bg-white/[0.06] border border-white/[0.15] rounded-lg px-3 py-2">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Send Reset Link</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050507] text-zinc-400 flex items-center justify-center text-xs">
          Loading...
        </div>
      }
    >
      <ResetPasswordInner />
    </Suspense>
  );
}
