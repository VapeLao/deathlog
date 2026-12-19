import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "DEATHLOG — Updating",
  description: "deathlog.lol is currently being updated.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
  icons: {
    icon: [{ url: "/favicon.png?v=6", type: "image/png" }],
    shortcut: "/favicon.png?v=6",
    apple: "/apple-touch-icon.png?v=6",
  },
};

export default function MaintenancePage() {
  return (
    <main className="relative min-h-[100dvh] w-full bg-[#050507] text-[#f5f5f7] flex flex-col items-center justify-center p-6 overflow-hidden select-none">
      {/* Subtle Crimson Glow behind the PNG logo */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 44%, rgba(220, 38, 38, 0.14) 0%, rgba(5, 5, 7, 0) 52%)",
        }}
      />

      <section className="relative z-10 flex flex-col items-center text-center max-w-[360px]">
        {/* Transparent PNG Logo directly on black — no box */}
        <img
          src="/logo.png?v=6"
          alt="DEATHLOG"
          width={108}
          height={108}
          className="w-26 h-26 object-contain mb-5 drop-shadow-[0_0_28px_rgba(220,38,38,0.32)]"
        />

        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          DEATHLOG
        </h1>

        <p className="mt-2.5 text-sm text-zinc-400 leading-relaxed">
          Updating the site. Back soon.
        </p>
      </section>

      <footer className="fixed bottom-6 left-0 right-0 text-center font-mono text-[11px] tracking-[0.2em] text-zinc-600">
        deathlog.lol
      </footer>
    </main>
  );
}
