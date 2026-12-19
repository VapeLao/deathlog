"use client";

import React, { useEffect, useState } from "react";

interface Props {
  totpEnabled?: boolean;
}

export function GateUnlockForm({ totpEnabled = false }: Props) {
  const [value, setValue] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(30);

  useEffect(() => {
    if (!totpEnabled) return;
    const tick = () => setSecondsLeft(30 - (Math.floor(Date.now() / 1000) % 30));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [totpEnabled]);

  const submit = async (override?: string) => {
    const input = (override ?? value).trim();
    if (!input || loading) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch(window.location.pathname, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(totpEnabled ? { totpCode: input } : { key: input }),
      });
      setValue("");
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error || "Access denied.");
        setLoading(false);
        return;
      }
      window.location.replace("/admin");
    } catch {
      setValue("");
      setError("Request failed.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[100dvh] bg-[#08080A] text-[#f4f4f8] flex items-center justify-center p-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        method="post"
        autoComplete="off"
        className="w-full max-w-[320px] rounded-2xl border border-white/[0.08] bg-[#111114] p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <label htmlFor="gate-input" className="text-xs font-medium text-zinc-400">
            {totpEnabled ? (useRecovery ? "Recovery Code" : "Authenticator Code") : "Access Key"}
          </label>
          {totpEnabled && !useRecovery && (
            <span className="font-mono text-[11px] text-zinc-500">{secondsLeft}s</span>
          )}
        </div>

        {totpEnabled && !useRecovery ? (
          <>
            <input
              id="gate-input"
              name="totpCode"
              type="text"
              inputMode="numeric"
              pattern="[0-9\s]*"
              maxLength={7}
              required
              autoFocus
              autoComplete="one-time-code"
              spellCheck={false}
              value={value}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
                const formatted =
                  digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
                setValue(formatted);
                if (digits.length === 6) submit(digits);
              }}
              placeholder="000 000"
              className="w-full rounded-xl border border-white/[0.09] bg-black/50 px-3 py-3 font-mono text-center tracking-[0.35em] text-xl text-white outline-none focus:border-white/30 transition"
            />
            <div className="h-[2px] w-full rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full bg-white/60 transition-all duration-1000 ease-linear"
                style={{ width: `${(secondsLeft / 30) * 100}%` }}
              />
            </div>
          </>
        ) : (
          <input
            id="gate-input"
            name={totpEnabled ? "totpCode" : "key"}
            type={totpEnabled ? "text" : "password"}
            required
            autoFocus
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(e) => setValue(totpEnabled ? e.target.value.toUpperCase() : e.target.value)}
            placeholder={totpEnabled ? "XXXX-XXXX-XXXX" : ""}
            className={`w-full rounded-xl border border-white/[0.09] bg-black/50 px-3.5 py-2.5 text-base sm:text-sm text-white outline-none focus:border-white/30 transition ${
              totpEnabled ? "font-mono text-center tracking-[0.16em]" : ""
            }`}
          />
        )}

        {error && (
          <p role="alert" className="text-xs text-rose-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-white text-black font-semibold text-sm py-2.5 hover:bg-zinc-200 disabled:opacity-50 transition cursor-pointer"
        >
          {loading ? "Checking..." : "Continue"}
        </button>

        {totpEnabled && (
          <button
            type="button"
            onClick={() => {
              setUseRecovery((v) => !v);
              setValue("");
              setError("");
            }}
            className="w-full text-center text-[11px] text-zinc-500 hover:text-zinc-300 transition cursor-pointer"
          >
            {useRecovery ? "Use 6-digit code" : "Use recovery code"}
          </button>
        )}
      </form>
    </main>
  );
}
