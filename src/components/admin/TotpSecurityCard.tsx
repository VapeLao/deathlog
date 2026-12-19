"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Download } from "lucide-react";

interface TotpStatus {
  enabled: boolean;
  recoveryCodesRemaining: number;
}

interface Props {
  onNotify: (msg: string, kind?: "ok" | "err") => void;
}

export function TotpSecurityCard({ onNotify }: Props) {
  const [status, setStatus] = useState<TotpStatus | null>(null);
  const [step, setStep] = useState<"idle" | "password" | "scan" | "recovery" | "regen" | "disable">("idle");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [manualKey, setManualKey] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/admin/api/totp", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.status) setStatus(d.status);
      })
      .catch(() => {});
  }, []);

  const callTotp = async (payload: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await fetch("/admin/api/totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Request failed", "err");
        return null;
      }
      if (data.status) setStatus(data.status);
      return data;
    } finally {
      setBusy(false);
    }
  };

  const resetForms = () => {
    setPassword("");
    setCode("");
    setQrDataUrl("");
    setManualKey("");
  };

  const handleBegin = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = await callTotp({ action: "begin-setup", currentPassword: password });
    if (!data) return;
    setQrDataUrl(data.qrDataUrl);
    setManualKey(data.manualKey);
    setPassword("");
    setCode("");
    setStep("scan");
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = await callTotp({ action: "confirm-setup", code, mode: "totp_only" });
    if (!data) return;
    resetForms();
    setRecoveryCodes(data.recoveryCodes || []);
    setStep("recovery");
    onNotify("Authenticator enabled");
  };

  const handleManage = async (e: React.FormEvent) => {
    e.preventDefault();
    const action = step === "regen" ? "regenerate-recovery" : "disable";
    const data = await callTotp({ action, currentPassword: password, code });
    if (!data) return;
    resetForms();
    if (action === "regenerate-recovery") {
      setRecoveryCodes(data.recoveryCodes || []);
      setStep("recovery");
      onNotify("New recovery codes generated");
    } else {
      setStep("idle");
      onNotify("Authenticator disabled");
    }
  };

  const downloadCodes = () => {
    const blob = new Blob(
      [["DEATHLOG Recovery Codes (single-use)", "", ...recoveryCodes].join("\n")],
      { type: "text/plain;charset=utf-8" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "deathlog-recovery-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-white">Google Authenticator</h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            6-digit code every 30s to unlock the admin gate.
          </p>
        </div>
        {status && (
          <span
            className={`font-mono text-[11px] px-2.5 py-0.5 rounded-md border ${
              status.enabled
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : "border-white/10 bg-white/[0.04] text-zinc-400"
            }`}
          >
            {status.enabled ? "ON" : "OFF"}
          </span>
        )}
      </div>

      {step === "recovery" && recoveryCodes.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-black/40 p-4 space-y-3">
          <div className="text-xs text-zinc-300 font-medium">
            Save these 8 recovery codes (shown once)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {recoveryCodes.map((c) => (
              <div
                key={c}
                className="font-mono text-[11px] text-center py-1.5 px-2 rounded-lg bg-white/[0.04] border border-white/[0.07] text-white select-all"
              >
                {c}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(recoveryCodes.join("\n")).catch(() => {});
                onNotify("Copied recovery codes");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-xs text-white transition cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              onClick={downloadCodes}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .txt</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRecoveryCodes([]);
                setStep("idle");
              }}
              className="ml-auto text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {status && !status.enabled && step === "idle" && (
        <button
          type="button"
          onClick={() => setStep("password")}
          className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition cursor-pointer"
        >
          Enable Authenticator
        </button>
      )}

      {step === "password" && (
        <form onSubmit={handleBegin} className="flex flex-col sm:flex-row gap-2">
          <input
            type="password"
            required
            autoFocus
            className="dl-input flex-1"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Owner password"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-white text-black text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {busy ? "..." : "Next"}
            </button>
            <button
              type="button"
              onClick={() => {
                resetForms();
                setStep("idle");
              }}
              className="px-3 py-2 rounded-xl bg-white/[0.06] text-zinc-300 text-xs cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {step === "scan" && (
        <form onSubmit={handleConfirm} className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            {qrDataUrl && (
              <div className="p-2 rounded-xl bg-white shrink-0">
                <img src={qrDataUrl} alt="Authenticator QR" className="w-40 h-40 block" />
              </div>
            )}
            <div className="flex-1 min-w-0 space-y-3 w-full">
              <p className="text-xs text-zinc-400">
                Scan the QR in Google Authenticator, then enter the 6-digit code below.
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 font-mono text-[11px] bg-black/50 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-zinc-300 truncate">
                  {manualKey}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(manualKey.replace(/\s+/g, "")).catch(() => {});
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1400);
                  }}
                  className="p-2 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-zinc-200 cursor-pointer shrink-0"
                  title="Copy key"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={7}
                  required
                  value={code}
                  onChange={(e) => {
                    const d = e.target.value.replace(/\D/g, "").slice(0, 6);
                    setCode(d.length > 3 ? `${d.slice(0, 3)} ${d.slice(3)}` : d);
                  }}
                  placeholder="000 000"
                  className="dl-input font-mono text-center tracking-[0.25em] sm:w-40"
                />
                <button
                  type="submit"
                  disabled={busy || code.replace(/\D/g, "").length !== 6}
                  className="px-4 py-2 rounded-xl bg-white text-black text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  {busy ? "..." : "Activate"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetForms();
                    setStep("idle");
                  }}
                  className="px-3 py-2 rounded-xl bg-white/[0.06] text-zinc-400 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {status?.enabled && step === "idle" && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs text-zinc-500">
            {status.recoveryCodesRemaining} recovery codes left
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep("regen")}
              className="px-3 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-xs text-zinc-200 transition cursor-pointer"
            >
              New Recovery Codes
            </button>
            <button
              type="button"
              onClick={() => setStep("disable")}
              className="px-3 py-1.5 rounded-lg bg-rose-500/12 hover:bg-rose-500/20 text-xs text-rose-400 transition cursor-pointer"
            >
              Disable
            </button>
          </div>
        </div>
      )}

      {(step === "regen" || step === "disable") && (
        <form onSubmit={handleManage} className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="password"
              required
              className="dl-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Owner password"
            />
            <input
              type="text"
              inputMode="numeric"
              required
              className="dl-input font-mono"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="6-digit code"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className={`px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                step === "disable" ? "bg-rose-500 text-white" : "bg-white text-black"
              }`}
            >
              {busy ? "..." : step === "disable" ? "Disable" : "Regenerate"}
            </button>
            <button
              type="button"
              onClick={() => {
                resetForms();
                setStep("idle");
              }}
              className="px-3 py-2 rounded-xl bg-white/[0.06] text-zinc-400 text-xs cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
