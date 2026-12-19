"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Plus } from "lucide-react";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { DISCORD_INVITE_URL } from "@/components/help/HelpCenterView";

interface SiteHeaderProps {
  isSignedIn?: boolean;
}

const NAV_LINKS = [
  { href: "/upgrades", label: "upgrades", external: false },
  { href: "/help", label: "help", external: false },
  { href: DISCORD_INVITE_URL, label: "discord", external: true },
] as const;

export function GradualTopBlur() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-40 h-24 select-none"
    >
      <div className="relative h-full w-full">
        <div
          className="absolute inset-0"
          style={{
            backdropFilter: "blur(2px)",
            WebkitBackdropFilter: "blur(2px)",
            maskImage: "linear-gradient(to top, transparent 0%, black 25%, black 55%, transparent 75%)",
            WebkitMaskImage:
              "linear-gradient(to top, transparent 0%, black 25%, black 55%, transparent 75%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            maskImage: "linear-gradient(to top, transparent 35%, black 70%, black 100%)",
            WebkitMaskImage: "linear-gradient(to top, transparent 35%, black 70%, black 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            maskImage: "linear-gradient(to top, transparent 62%, black 100%)",
            WebkitMaskImage: "linear-gradient(to top, transparent 62%, black 100%)",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/30 to-transparent" />
      </div>
    </div>
  );
}

export function SiteHeader({ isSignedIn = false }: SiteHeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <GradualTopBlur />
      <header
        data-hero-nav
        className="fixed inset-x-0 top-0 z-50 transition-transform duration-500"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 sm:px-6 py-5">
          {/* Brand */}
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 shrink-0 lg:flex-1 group"
          >
            <img
              src="/logo.png?v=6"
              alt="deathlog.lol"
              className="w-8 h-8 object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <span className="font-brand text-[15px] font-medium tracking-[-0.02em] text-white dl-glow-text">
              deathlog<span className="text-zinc-500">.</span>lol
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] px-1.5 py-0.5 rounded-md border border-white/[0.15] bg-white/[0.06] text-zinc-300 leading-none">
              BETA
            </span>
          </Link>

          {/* Center Nav */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex lg:flex-1 lg:items-center lg:justify-center lg:gap-8"
          >
            {NAV_LINKS.map((item) => {
              const active = !item.external && pathname === item.href;
              if (item.external) {
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[13.5px] lowercase text-zinc-300 dl-nav-glow"
                  >
                    {item.label}
                  </a>
                );
              }
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`font-mono text-[13.5px] lowercase dl-nav-glow ${
                    active ? "text-white dl-glow-strong" : "text-zinc-300"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Auth Actions */}
          <div className="hidden lg:flex lg:flex-1 lg:items-center lg:justify-end lg:gap-2.5">
            {isSignedIn ? (
              <Link
                href="/overview"
                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-white px-4 text-[13px] font-semibold text-black shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_12px_rgba(255,255,255,0.18)] transition hover:bg-zinc-200 active:translate-y-px"
              >
                <span>Dashboard</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center rounded-[10px] bg-white/[0.08] px-3.5 text-[13px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md transition hover:bg-white/[0.14] active:translate-y-px"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-9 items-center rounded-[10px] bg-white px-3.5 text-[13px] font-semibold text-black shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_12px_rgba(255,255,255,0.16)] transition hover:bg-zinc-200 active:translate-y-px"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 lg:hidden">
            <Link
              href={isSignedIn ? "/overview" : "/login"}
              className="inline-flex h-9 items-center rounded-[10px] bg-white px-3.5 text-[13px] font-semibold text-black transition hover:bg-zinc-200"
            >
              {isSignedIn ? "Dashboard" : "Login"}
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.05] text-white backdrop-blur-md transition hover:bg-white/[0.1]"
            >
              <Plus
                className={`w-5 h-5 transition-transform duration-300 ${
                  menuOpen ? "rotate-45" : "rotate-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Mobile Fullscreen Glass Drawer */}
        {menuOpen && (
          <div className="fixed inset-0 top-[76px] z-40 flex flex-col justify-between bg-black/90 px-6 py-8 backdrop-blur-2xl lg:hidden">
            <nav className="flex flex-col gap-5">
              {NAV_LINKS.map((item) =>
                item.external ? (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMenuOpen(false)}
                    className="font-brand text-2xl text-zinc-200 hover:text-white dl-glow-text capitalize"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="font-brand text-2xl text-zinc-200 hover:text-white dl-glow-text capitalize"
                  >
                    {item.label}
                  </Link>
                )
              )}
            </nav>

            {!isSignedIn && (
              <div className="space-y-3 border-t border-white/[0.08] pt-6">
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-11 w-full items-center justify-center rounded-xl bg-white text-sm font-semibold text-black"
                >
                  Get Started
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-11 w-full items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.05] text-sm font-medium text-white"
                >
                  Login
                </Link>
              </div>
            )}
          </div>
        )}
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative z-10 overflow-hidden border-t border-white/[0.08] bg-black pt-16 pb-10">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-4 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <img
                src="/logo.png?v=6"
                alt="deathlog.lol"
                className="w-7 h-7 object-contain"
              />
              <span className="font-brand text-[15px] font-medium tracking-[-0.02em] text-white">
                deathlog<span className="text-zinc-500">.</span>lol
              </span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-zinc-500">
              Dark, customizable bio pages with live Discord &amp; Spotify presence and 4-mode
              background audio.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 md:col-span-8 text-xs">
            <div className="space-y-2.5">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-zinc-500">
                Explore
              </p>
              <ul className="space-y-2 text-zinc-400">
                <li>
                  <Link href="/" className="hover:text-white transition">
                    Home
                  </Link>
                </li>
                <li>
                  <Link href="/upgrades" className="hover:text-white transition">
                    Upgrades
                  </Link>
                </li>
                <li>
                  <Link href="/help" className="hover:text-white transition">
                    Help Center
                  </Link>
                </li>
                <li>
                  <Link href="/status" className="hover:text-white transition">
                    System Status
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-zinc-500">
                Account
              </p>
              <ul className="space-y-2 text-zinc-400">
                <li>
                  <Link href="/register" className="hover:text-white transition">
                    Claim Handle
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-white transition">
                    Login
                  </Link>
                </li>
                <li>
                  <Link href="/overview" className="hover:text-white transition">
                    Dashboard
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-zinc-500">
                Community
              </p>
              <ul className="space-y-2 text-zinc-400">
                <li>
                  <a
                    href={DISCORD_INVITE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition"
                  >
                    Discord Server
                  </a>
                </li>
                <li>
                  <Link href="/#faq" className="hover:text-white transition">
                    FAQ
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-zinc-500">
                Legal
              </p>
              <ul className="space-y-2 text-zinc-400">
                <li>
                  <Link href="/terms" className="hover:text-white transition">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-white transition">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/dmca" className="hover:text-white transition">
                    DMCA
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/[0.07] pt-6 text-[12px] text-zinc-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} deathlog.lol. All rights reserved.</p>
          <div className="flex items-center gap-5 text-zinc-500">
            <Link href="/terms" className="hover:text-white transition">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-white transition">
              Privacy
            </Link>
            <Link href="/help" className="hover:text-white transition">
              Help
            </Link>
            <Link href="/status" className="hover:text-white transition">
              Status
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
