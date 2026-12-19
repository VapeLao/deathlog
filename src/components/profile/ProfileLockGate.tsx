import Link from "next/link";
import { ArrowRight, Lock, ShieldCheck, Sparkles } from "lucide-react";

interface Props {
  username: string;
  nextPath: string;
}

export function ProfileLockGate({ username, nextPath }: Props) {
  const nextQuery = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";

  return (
    <main className="min-h-screen bg-[#000000] text-white flex items-center justify-center p-5 relative overflow-hidden selection:bg-white/25 selection:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 55% 40% at 50% -10%, rgba(255,255,255,0.09), transparent 65%), #000000",
        }}
      />

      <div className="relative z-10 w-full max-w-[420px]">
        <div className="rounded-2xl border border-white/[0.1] bg-[#0B0B0E] p-7 sm:p-8 text-center space-y-5 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.95)]">
          <img src="/logo.png?v=6" alt="deathlog.lol" className="w-12 h-12 mx-auto object-contain" />

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.14em] text-zinc-400">
              <Lock className="w-3 h-3" />
              Private profile
            </span>
            <h1 className="text-lg font-semibold tracking-tight text-white break-all">
              @{username}
            </h1>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Every profile on <span className="text-white font-medium">deathlog.lol</span> is
              members-only. Create a free account or log in to view this profile.
            </p>
          </div>

          <div aria-hidden="true" className="select-none opacity-40">
            <div className="mx-auto w-full max-w-[280px] rounded-2xl border border-white/[0.08] bg-[#101014] p-4 blur-[2.5px]">
              <div className="w-12 h-12 mx-auto rounded-full bg-white/[0.14]" />
              <div className="mt-3 mx-auto h-2 w-24 rounded-full bg-white/[0.2]" />
              <div className="mt-2 mx-auto h-2 w-32 rounded-full bg-white/[0.08]" />
              <div className="mt-4 space-y-2">
                <div className="h-7 rounded-lg bg-white/[0.07]" />
                <div className="h-7 rounded-lg bg-white/[0.05]" />
                <div className="h-7 rounded-lg bg-white/[0.04]" />
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <Link
              href={`/register${nextQuery}`}
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-white hover:bg-zinc-200 text-xs font-semibold text-black transition"
            >
              Create free account
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href={`/login${nextQuery}`}
              className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-xs font-medium text-zinc-200 transition"
            >
              Log in
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2 text-left">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
              <ShieldCheck className="w-3.5 h-3.5 text-zinc-300" />
              <p className="mt-1.5 text-[11px] font-medium text-zinc-300">Verified members</p>
              <p className="text-[10.5px] leading-relaxed text-zinc-500">
                Discord-linked and active in the official server.
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
              <Sparkles className="w-3.5 h-3.5 text-zinc-300" />
              <p className="mt-1.5 text-[11px] font-medium text-zinc-300">One free account</p>
              <p className="text-[10.5px] leading-relaxed text-zinc-500">
                Claim your own deathlog.lol link in seconds.
              </p>
            </div>
          </div>

          <p className="text-[10.5px] leading-relaxed text-zinc-600">
            Profiles are visible only to registered DEATHLOG members. This keeps the community
            private and free from scrapers.
          </p>
        </div>
      </div>
    </main>
  );
}
