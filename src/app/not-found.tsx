import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#050508] text-[#f4f4f8] flex items-center justify-center p-6 relative overflow-hidden">
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(circle at 30% 20%, rgba(255,255,255,0.05), transparent 45%), radial-gradient(circle at 75% 80%, rgba(255,255,255,0.03), transparent 45%)",
        }}
      />
      <div className="dl-glass relative z-10 max-w-md w-full rounded-2xl p-8 text-center">
        <div className="font-mono text-xs tracking-[0.28em] uppercase text-zinc-400">
          404 · Not Found
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
          Profile does not exist
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          The page you requested could not be found on deathlog.lol.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-white text-black px-5 py-2.5 text-sm font-semibold hover:bg-zinc-200 transition"
        >
          Return to Profile
        </Link>
      </div>
    </div>
  );
}
