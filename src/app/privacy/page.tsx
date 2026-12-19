import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy — DEATHLOG",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-[100dvh] bg-[#050507] text-zinc-300 px-5 py-16">
      <div className="max-w-[680px] mx-auto space-y-6">
        <Link href="/" className="inline-flex items-center gap-2 text-xs text-zinc-500 hover:text-white">
          <img src="/logo.png?v=6" alt="" className="w-5 h-5 object-contain" />
          <span>← Back to deathlog.lol</span>
        </Link>
        <h1 className="text-2xl font-semibold text-white">Privacy Policy</h1>
        <p className="text-xs font-mono text-zinc-500">Effective: 2026</p>
        <div className="space-y-4 text-sm leading-relaxed text-zinc-400">
          <p>
            DEATHLOG collects only the minimum data required to operate accounts, prevent abuse, and
            provide accurate unique-visit analytics.
          </p>
          <p>
            <strong className="text-zinc-200">Account Data:</strong> Passwords are stored using
            salted scrypt hashes and are never stored in plain text. Session tokens are stored as
            HttpOnly cookies and SHA-256 hashes in the database.
          </p>
          <p>
            <strong className="text-zinc-200">Analytics &amp; Security Logs:</strong> Visit counts use
            salted IP hashes for deduplication and rate limiting. We do not sell user data to third
            parties.
          </p>
          <p>
            <strong className="text-zinc-200">Deletion:</strong> You may request account and media
            deletion at any time by contacting platform administration.
          </p>
        </div>
      </div>
    </main>
  );
}
