"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Pencil,
  User,
  X,
} from "lucide-react";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { sanitizeNextPath } from "@/lib/safe-next";
import type { ScrollMotionBus } from "@/components/landing/DeathlogWebGLScene";

const DeathlogWebGLScene = dynamic(
  () => import("@/components/landing/DeathlogWebGLScene").then((m) => m.DeathlogWebGLScene),
  { ssr: false }
);

interface Props {
  initialUsername?: string;
  initialRef?: string;
  initialNext?: string;
  registrationOpen: boolean;
}

function GoogleIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.3v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.3A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.39-2.3V6.6H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.4l3.99-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.6l3.99 3.1C6.23 6.86 8.88 4.75 12 4.75z"
      />
    </svg>
  );
}

const BG_FEATHERS = [
  { left: "6%", top: "10%", size: 138, rot: -20, op: 0.045 },
  { left: "82%", top: "14%", size: 148, rot: 22, op: 0.045 },
  { left: "10%", top: "70%", size: 122, rot: 16, op: 0.035 },
  { left: "84%", top: "72%", size: 130, rot: -24, op: 0.04 },
];

export function RegisterView({ initialUsername = "", initialRef = "", initialNext = "", registrationOpen }: Props) {
  const initialClean = initialUsername
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 32);
  const cleanRef = initialRef
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 32);
  const nextPath = sanitizeNextPath(initialNext);
  const loginHref = nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login";

  const [step, setStep] = useState<1 | 2>(1);
  const [username, setUsername] = useState(initialClean);
  const [email, setEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [sendingCode, setSendingCode] = useState(false);
  const [codeSentMsg, setCodeSentMsg] = useState("");
  const [codeError, setCodeError] = useState("");
  const [codeCooldown, setCodeCooldown] = useState(0);
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [availability, setAvailability] = useState<{
    checkedSlug: string;
    available: boolean;
    error?: string;
  } | null>(null);

  const motionBus = useRef<ScrollMotionBus>({
    scrollProgress: 0,
    scrollVelocity: 0,
    pointerX: 0,
    pointerY: 0,
  });

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      motionBus.current.pointerX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      motionBus.current.pointerY = -(e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => window.removeEventListener("pointermove", onPointer);
  }, []);

  useEffect(() => {
    const clean = username.trim().toLowerCase();
    if (clean.length < 2) {
      setAvailability(null);
      setChecking(false);
      return;
    }
    setChecking(true);
    const id = setTimeout(async () => {
      try {
        const res = await fetch(`/api/public/username-check?u=${encodeURIComponent(clean)}`, {
          cache: "no-store",
        });
        const data = await res.json();
        setAvailability({
          checkedSlug: clean,
          available: Boolean(data.available),
          error: data.error,
        });
      } catch {
        setAvailability(null);
      } finally {
        setChecking(false);
      }
    }, 220);
    return () => clearTimeout(id);
  }, [username]);

  const handleStep1Continue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const clean = username.trim().toLowerCase();
    if (clean.length < 2) {
      setError("Username must be at least 2 characters.");
      return;
    }
    if (availability && availability.checkedSlug === clean && !availability.available) {
      setError(availability.error || "That username is already taken.");
      return;
    }
    // Verify live before advancing if check hasn't finished yet
    if (!availability || availability.checkedSlug !== clean) {
      setChecking(true);
      try {
        const res = await fetch(`/api/public/username-check?u=${encodeURIComponent(clean)}`, {
          cache: "no-store",
        });
        const data = await res.json();
        setAvailability({
          checkedSlug: clean,
          available: Boolean(data.available),
          error: data.error,
        });
        if (!data.available) {
          setError(data.error || "That username is already taken.");
          setChecking(false);
          return;
        }
      } catch {
        setError("Could not check availability. Try again.");
        setChecking(false);
        return;
      }
      setChecking(false);
    }
    setStep(2);
  };

  const startOAuth = (provider: "google" | "discord") => {
    try {
      localStorage.setItem("dl_last_auth", provider);
    } catch {
      // ignore
    }
    const clean = username.trim().toLowerCase();
    const params = new URLSearchParams();
    if (clean.length >= 3) params.set("handle", clean);
    if (cleanRef.length >= 2) params.set("ref", cleanRef);
    if (nextPath) params.set("next", nextPath);
    const qs = params.toString() ? `?${params.toString()}` : "";
    window.location.href = `/api/auth/oauth/${provider}${qs}`;
  };

  useEffect(() => {
    if (codeCooldown <= 0) return;
    const t = setInterval(() => setCodeCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [codeCooldown]);

  const handleSendEmailCode = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || sendingCode || codeCooldown > 0) return;
    setError("");
    setCodeError("");
    setCodeSentMsg("");
    setSendingCode(true);
    try {
      const res = await fetch("/api/auth/send-email-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || "Could not send verification code.";
        setCodeError(msg);
        setError(msg);
      } else {
        setCodeSentMsg(data.message || "6-digit code sent! Check your inbox.");
        setCodeCooldown(60);
      }
    } catch {
      setCodeError("Network error while sending code.");
      setError("Network error while sending code.");
    } finally {
      setSendingCode(false);
    }
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registrationOpen || loading) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/public/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          email: email.trim(),
          emailCode: emailCode.trim(),
          password,
          ref: cleanRef.length >= 2 ? cleanRef : undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Could not create account.");
        setLoading(false);
        return;
      }
      window.location.replace(nextPath || "/overview");
    } catch {
      setError("Network error. Try again.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[100dvh] bg-black text-[#f4f4f6] flex items-center justify-center p-5 relative overflow-hidden selection:bg-white/25 selection:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 40% at 50% -10%, rgba(255,255,255,0.08), transparent 65%), #000000",
        }}
      />

      {/* Subtle Watermark Feathers */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] overflow-hidden select-none"
      >
        {BG_FEATHERS.map((f, i) => (
          <img
            key={i}
            src="/logo.png?v=6"
            alt=""
            style={{
              left: f.left,
              top: f.top,
              width: f.size,
              height: f.size,
              opacity: f.op,
              transform: `rotate(${f.rot}deg)`,
            }}
            className="absolute object-contain grayscale contrast-150"
            draggable={false}
          />
        ))}
      </div>

      {/* Zero-Lag 3D Winter Snowfall */}
      <DeathlogWebGLScene motionBus={motionBus} />

      <div className="relative z-10 w-full max-w-[420px] dl-glass-panel rounded-2xl p-7 sm:p-8">
        {/* Top Row: Brand Mark + Home */}
        <div className="flex items-center justify-between mb-5">
          <Link href="/" className="inline-flex items-center gap-2.5 focus:outline-none">
            <img
              src="/logo.png?v=6"
              alt="deathlog.lol"
              className="w-10 h-10 object-contain"
            />
            <span className="font-brand font-medium tracking-[-0.02em] text-sm text-white dl-glow-text">
              deathlog<span className="text-zinc-500">.</span>lol
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-white transition focus:outline-none"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </div>

        <h1 className="font-brand text-[21px] font-medium tracking-[-0.025em] text-white dl-glow-text">
          Create your account
        </h1>
        <p className="text-[13px] text-zinc-400 mt-1.5 leading-relaxed">
          Build your profile, share your links, and customize everything in one place.
        </p>

        {cleanRef.length >= 2 && (
          <div className="mt-3.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/15 text-xs text-zinc-200">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            <span>
              Invited by <span className="font-mono text-white">@{cleanRef}</span>
            </span>
          </div>
        )}

        {!registrationOpen ? (
          <div className="mt-6 rounded-xl bg-[#09080B] p-4 text-xs text-zinc-400">
            Public signups are currently paused.{" "}
            <Link href={loginHref} className="text-white hover:underline font-medium">
              Sign In
            </Link>
            .
          </div>
        ) : step === 1 ? (
          /* STEP 1: Pick Handle */
          <form onSubmit={handleStep1Continue} className="mt-6 space-y-4">
            <div>
              <label className="block text-[12.5px] font-medium text-zinc-200 mb-1.5">
                Username
              </label>
              <div className="group flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black/55 focus-within:border-white/30 px-3.5 transition">
                <User className="w-4 h-4 text-zinc-500 group-focus-within:text-white shrink-0 transition" />
                <span className="font-mono text-[13px] text-zinc-400 select-none shrink-0">
                  deathlog.lol/
                </span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={32}
                  autoFocus
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => {
                    setError("");
                    setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""));
                  }}
                  placeholder="username"
                  className="w-full min-w-0 bg-transparent py-2.5 text-[13.5px] font-mono text-white outline-none placeholder:text-zinc-500"
                />
                <span className="shrink-0 pl-1">
                  {checking ? (
                    <Loader2 className="w-3.5 h-3.5 text-zinc-500 animate-spin" />
                  ) : availability && availability.checkedSlug === username ? (
                    availability.available ? (
                      <Check className="w-4 h-4 text-white" />
                    ) : (
                      <X className="w-4 h-4 text-[#EF4444]" />
                    )
                  ) : null}
                </span>
              </div>
              {availability && availability.checkedSlug === username && (
                <p
                  className={`mt-1.5 font-mono text-[11px] ${
                    availability.available ? "text-zinc-400" : "text-[#EF4444]"
                  }`}
                >
                  {availability.available
                    ? `deathlog.lol/${username} is available`
                    : availability.error || "Already taken"}
                </p>
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs text-zinc-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={
                checking ||
                username.trim().length < 2 ||
                (availability !== null &&
                  availability.checkedSlug === username &&
                  !availability.available)
              }
              className="w-full rounded-full bg-white hover:bg-zinc-200 active:scale-[0.99] disabled:opacity-45 text-black font-semibold text-[13.5px] py-2.5 transition cursor-pointer shadow-[0_0_24px_rgba(255,255,255,0.2)] focus:outline-none"
            >
              {checking ? "Checking..." : "Continue"}
            </button>
          </form>
        ) : (
          /* STEP 2: Confirm Handle + Email/Password OR Google/Discord */
          <div className="mt-5">
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep(1);
              }}
              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition cursor-pointer focus:outline-none mb-3.5"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            {/* Selected Username Summary Box */}
            <div className="rounded-xl bg-[#0C0B0F] px-4 py-3.5 mb-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Username</span>
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setStep(1);
                  }}
                  className="inline-flex items-center gap-1 text-zinc-400 hover:text-white transition cursor-pointer focus:outline-none"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              </div>
              <div className="mt-1.5 font-mono text-[14px] font-semibold text-white truncate">
                deathlog.lol/{username}
              </div>
            </div>

            <form onSubmit={handleStep2Submit} className="space-y-3.5">
              <div>
                <label className="block text-[12.5px] font-medium text-zinc-200 mb-1.5">
                  Email <span className="text-zinc-500 font-normal">(real Gmail / email required)</span>
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 group flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-black/55 focus-within:border-white/30 px-3.5 transition">
                    <Mail className="w-4 h-4 text-zinc-500 group-focus-within:text-white shrink-0 transition" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setCodeSentMsg("");
                      }}
                      className="w-full bg-transparent py-2.5 text-[13.5px] text-white outline-none placeholder:text-zinc-500"
                      placeholder="you@gmail.com"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={sendingCode || codeCooldown > 0 || !email.includes("@")}
                    onClick={() => void handleSendEmailCode()}
                    className="shrink-0 px-3.5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition disabled:opacity-40 cursor-pointer"
                  >
                    {sendingCode
                      ? "Sending..."
                      : codeCooldown > 0
                        ? `${codeCooldown}s`
                        : "Send Code"}
                  </button>
                </div>
                {codeSentMsg && (
                  <p className="mt-1.5 text-[11px] font-mono text-emerald-400">{codeSentMsg}</p>
                )}
                {codeError && (
                  <p className="mt-1.5 text-[11px] font-mono text-zinc-200 bg-white/[0.06] border border-white/15 rounded-lg px-2.5 py-1.5">
                    {codeError}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-zinc-200 mb-1.5">
                  6-Digit Email Code
                </label>
                <div className="group flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-black/55 focus-within:border-white/30 px-3.5 transition">
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={6}
                    value={emailCode}
                    onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="w-full bg-transparent py-2.5 text-[14px] font-mono tracking-[0.25em] text-white outline-none placeholder:text-zinc-600"
                    placeholder="000000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-zinc-200 mb-1.5">
                  Password
                </label>
                <div className="group flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-black/55 focus-within:border-white/30 px-3.5 transition">
                  <Lock className="w-4 h-4 text-zinc-500 group-focus-within:text-white shrink-0 transition" />
                  <input
                    type={showPw ? "text" : "password"}
                    required
                    minLength={10}
                    autoFocus
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent py-2.5 text-[13.5px] text-white outline-none placeholder:text-zinc-500"
                    placeholder="Minimum 10 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    className="p-1 text-zinc-500 hover:text-white transition cursor-pointer shrink-0 focus:outline-none"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs text-zinc-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-white hover:bg-zinc-200 active:scale-[0.99] disabled:opacity-45 text-black font-semibold text-[13.5px] py-2.5 transition cursor-pointer shadow-[0_0_24px_rgba(255,255,255,0.2)] focus:outline-none"
              >
                {loading ? "Creating account..." : "Continue"}
              </button>
            </form>

            {/* OR Divider */}
            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-white/[0.08]" />
              <span className="text-[11px] font-medium tracking-wider text-zinc-500">OR</span>
              <span className="h-px flex-1 bg-white/[0.08]" />
            </div>

            {/* OAuth Social Button (Discord only on Register — Google remains available on Login) */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => startOAuth("discord")}
                className="w-full rounded-full border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] py-2.5 px-4 flex items-center justify-center gap-2.5 text-[13.5px] font-medium text-white transition cursor-pointer focus:outline-none"
              >
                <SocialPlatformIcon platform="discord" className="w-4 h-4 text-white shrink-0" />
                <span>Sign up with Discord</span>
              </button>
            </div>
          </div>
        )}

        {/* Bottom Switch Link */}
        <div className="mt-6 text-center text-[12.5px] text-zinc-400">
          Already have an account?{" "}
          <Link
            href={loginHref}
            className="text-white hover:underline underline-offset-4 font-medium transition focus:outline-none"
          >
            Sign In
          </Link>
        </div>
      </div>
    </main>
  );
}
