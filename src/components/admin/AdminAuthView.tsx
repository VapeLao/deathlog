"use client";

import React, { useState } from "react";

interface Props {
  initialized: boolean;
  requiresSetupKey: boolean;
}

export function AdminAuthView({ initialized, requiresSetupKey }: Props) {
  const [username, setUsername] = useState("owner");
  const [password, setPassword] = useState("");
  const [setupKey, setSetupKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/admin/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: initialized ? "login" : "setup",
          username,
          password,
          setupKey: setupKey || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        setLoading(false);
        return;
      }
      window.location.reload();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#08080A] text-[#f5f5f7] flex items-center justify-center p-5">
      <div className="w-full max-w-[340px] space-y-5">
        <div className="space-y-1">
          <h1 className="text-lg font-semibold tracking-tight text-white">DEATHLOG</h1>
          <p className="text-xs text-zinc-500">
            {initialized ? "Admin sign in" : "Create owner account"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="ios-card p-5 space-y-3.5">
          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1">Username</label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="dl-input"
              placeholder="owner"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={initialized ? 1 : 10}
              autoComplete={initialized ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="dl-input"
              placeholder={initialized ? "Password" : "Min 10 characters"}
            />
          </div>

          {!initialized && requiresSetupKey && (
            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">Setup Key</label>
              <input
                type="password"
                required
                value={setupKey}
                onChange={(e) => setSetupKey(e.target.value)}
                className="dl-input"
                placeholder="ADMIN_SETUP_KEY"
              />
            </div>
          )}

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-50 text-black font-semibold text-sm py-2.5 transition cursor-pointer"
          >
            {loading ? "..." : initialized ? "Sign In" : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
