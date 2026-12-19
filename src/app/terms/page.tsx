import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service — DEATHLOG",
};

export default function TermsPage() {
  return (
    <main className="min-h-[100dvh] bg-[#050507] text-zinc-300 px-5 py-16">
      <div className="max-w-[680px] mx-auto space-y-6">
        <Link href="/" className="inline-flex items-center gap-2 text-xs text-zinc-500 hover:text-white">
          <img src="/logo.png?v=6" alt="" className="w-5 h-5 object-contain" />
          <span>← Back to deathlog.lol</span>
        </Link>
        <h1 className="text-2xl font-semibold text-white">Terms of Service</h1>
        <p className="text-xs font-mono text-zinc-500">Effective: 2026</p>
        <div className="space-y-4 text-sm leading-relaxed text-zinc-400">
          <p>
            By creating an account or accessing deathlog.lol, you agree to use the service lawfully
            and responsibly.
          </p>
          <p>
            <strong className="text-zinc-200">Prohibited Content:</strong> Phishing links, malware,
            doxxing, impersonation, harassment, illegal content, or automated abuse are strictly
            prohibited and result in immediate account termination without notice.
          </p>
          <p>
            <strong className="text-zinc-200">Usernames &amp; UIDs:</strong> Usernames, UIDs, and
            hosted assets remain subject to platform moderation. Squatting, selling, or automated
            claiming of usernames may lead to reclamation.
          </p>
          <p>
            <strong className="text-zinc-200">Availability:</strong> DEATHLOG is provided as-is and
            may be updated, paused, or modified at any time to maintain security and reliability.
          </p>
        </div>
      </div>
    </main>
  );
}
