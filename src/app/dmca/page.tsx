import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "DMCA & Abuse — DEATHLOG",
};

export default function DmcaPage() {
  return (
    <main className="min-h-[100dvh] bg-[#050507] text-zinc-300 px-5 py-16">
      <div className="max-w-[680px] mx-auto space-y-6">
        <Link href="/" className="inline-flex items-center gap-2 text-xs text-zinc-500 hover:text-white">
          <img src="/logo.png?v=6" alt="" className="w-5 h-5 object-contain" />
          <span>← Back to deathlog.lol</span>
        </Link>
        <h1 className="text-2xl font-semibold text-white">DMCA &amp; Abuse Takedowns</h1>
        <div className="space-y-4 text-sm leading-relaxed text-zinc-400">
          <p>
            DEATHLOG respects intellectual property rights and responds promptly to verified DMCA
            takedown notices and abuse reports.
          </p>
          <p>
            To report copyright infringement, phishing, or abusive profiles hosted on deathlog.lol,
            include the exact profile URL, a description of the affected content, and proof of
            ownership or abuse evidence.
          </p>
        </div>
      </div>
    </main>
  );
}
