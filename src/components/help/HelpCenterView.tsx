"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  Award,
  BadgeCheck,
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  CreditCard,
  Crown,
  FileText,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Info,
  Layers,
  LayoutGrid,
  Link2,
  Lock,
  Menu,
  MousePointer2,
  Music,
  Radio,
  Rocket,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Tag,
  Type,
  UserCheck,
  Users,
  VolumeX,
  X,
  ZoomIn,
} from "lucide-react";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import {
  DISCORD_INVITE_URL,
  DOC_PAGES,
  FEATURED_VISUAL_GUIDES,
  SIDEBAR_GROUPS,
  STAFF_TEAM_ROLES,
  type StaffRoleItem,
} from "./helpDocsData";

export { DISCORD_INVITE_URL };

const STAFF_ICON_MAP: Record<
  StaffRoleItem["iconKey"],
  React.ComponentType<{ className?: string }>
> = {
  crown: Crown,
  code: Code2,
  shield: ShieldCheck,
  badge: BadgeCheck,
};

const SIDEBAR_ICON_MAP: Record<
  (typeof SIDEBAR_GROUPS)[number]["iconKey"],
  React.ComponentType<{ className?: string }>
> = {
  rocket: Rocket,
  layers: Layers,
  link: Link2,
  music: Music,
  radio: Radio,
  award: Award,
  "credit-card": CreditCard,
  shield: Shield,
};

function StaffTeamShowcase() {
  return (
    <div id="staff" className="scroll-mt-24 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-300">
            <Users className="w-3 h-3 text-white" />
            <span>DEATHLOG STAFF TEAM</span>
          </div>
          <h2 className="font-brand text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-white">
            Official Team &amp; Support Roles
          </h2>
          <p className="text-xs sm:text-[13.5px] text-zinc-400 max-w-2xl leading-relaxed">
            Every official staff member holds a verified, bot-synced role inside the deathlog.lol
            Discord server. Open a ticket anytime for account help, order questions, or 10k+ creator
            verification.
          </p>
        </div>

        <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition shrink-0 shadow-[0_0_24px_rgba(255,255,255,0.12)]"
        >
          <SocialPlatformIcon platform="discord" className="w-3.5 h-3.5" />
          <span>Open a Ticket on Discord</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {STAFF_TEAM_ROLES.map((member) => {
          const RoleIcon = STAFF_ICON_MAP[member.iconKey];
          return (
            <div
              key={member.id}
              className="group rounded-2xl border border-white/[0.1] bg-white/[0.025] backdrop-blur-xl p-5 flex flex-col justify-between gap-4 hover:border-white/25 hover:bg-white/[0.04] transition"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl border border-white/[0.12] bg-black/80 flex items-center justify-center text-white shrink-0">
                      <RoleIcon className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h3 className="font-brand text-[15px] font-semibold text-white leading-tight">
                        {member.role}
                      </h3>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                        Official Role
                      </span>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-black/70 px-2.5 py-1 text-[11px] font-medium text-zinc-200 shrink-0">
                    <img
                      src={member.badgeIcon}
                      alt={member.badgeLabel}
                      className="w-3.5 h-3.5 object-contain"
                    />
                    <span>{member.badgeLabel}</span>
                  </span>
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed">{member.summary}</p>
              </div>

              <ul className="space-y-1.5 pt-3 border-t border-white/[0.07]">
                {member.responsibilities.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 text-[11.5px] text-zinc-300"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/70 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HelpCenterView() {
  const [activeSlug, setActiveSlug] = useState<string>("home");
  const [query, setQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [zoomImage, setZoomImage] = useState<{ src: string; caption: string } | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    "Getting Started": true,
    "Profile & Card Design": true,
    "Links & Socials": true,
    "Music & Audio": true,
    "Widgets & Live Presence": true,
    "Badges & Roles": true,
    "Premium & Payments": true,
    "Account, Security & Connections": true,
  });
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === "#staff") {
      setActiveSlug("home");
      requestAnimationFrame(() => {
        document.getElementById("staff")?.scrollIntoView({ behavior: "smooth" });
      });
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (zoomImage) setZoomImage(null);
        else if (mobileMenuOpen) setMobileMenuOpen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomImage, mobileMenuOpen]);

  const activeDoc = useMemo(
    () => DOC_PAGES.find((p) => p.slug === activeSlug) ?? null,
    [activeSlug]
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return DOC_PAGES.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sections.some(
          (s) =>
            s.heading.toLowerCase().includes(q) ||
            (s.paragraphs ?? []).some((t) => t.toLowerCase().includes(q)) ||
            (s.bullets ?? []).some((t) => t.toLowerCase().includes(q)) ||
            (s.steps ?? []).some((t) => t.toLowerCase().includes(q)) ||
            (s.callout?.title.toLowerCase().includes(q) ?? false) ||
            (s.callout?.body.toLowerCase().includes(q) ?? false) ||
            (s.faqs ?? []).some(
              (f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
            ) ||
            (s.table?.rows ?? []).some((row) =>
              row.some((cell) => cell.toLowerCase().includes(q))
            )
        )
    );
  }, [query]);

  const orderedSlugs = ["home", ...DOC_PAGES.map((p) => p.slug)];
  const currentIndex = orderedSlugs.indexOf(activeSlug);
  const prevSlug = currentIndex > 0 ? orderedSlugs[currentIndex - 1] : null;
  const nextSlug =
    currentIndex >= 0 && currentIndex < orderedSlugs.length - 1
      ? orderedSlugs[currentIndex + 1]
      : null;

  const getTitle = (slug: string) =>
    slug === "home" ? "Overview" : DOC_PAGES.find((p) => p.slug === slug)?.title ?? slug;

  const selectPage = (slug: string) => {
    setActiveSlug(slug);
    setQuery("");
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const sidebarContent = (
    <nav aria-label="Documentation Navigation" className="space-y-5 text-[13px]">
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => selectPage("home")}
          className={`relative w-full flex items-center gap-2.5 text-left px-3 py-2 rounded-lg transition cursor-pointer focus:outline-none ${
            activeSlug === "home" && query.trim().length === 0
              ? "bg-white text-black font-semibold shadow-[0_0_20px_rgba(255,255,255,0.12)]"
              : "text-zinc-400 hover:text-white hover:bg-white/[0.045]"
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span>Overview</span>
        </button>
        <button
          type="button"
          onClick={() => selectPage("changelog")}
          className={`relative w-full flex items-center gap-2.5 text-left px-3 py-2 rounded-lg transition cursor-pointer focus:outline-none ${
            activeSlug === "changelog" && query.trim().length === 0
              ? "bg-white text-black font-semibold shadow-[0_0_20px_rgba(255,255,255,0.12)]"
              : "text-zinc-400 hover:text-white hover:bg-white/[0.045]"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Changelog</span>
        </button>
        <Link
          href="/status"
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-white/[0.08] bg-white/[0.025] text-zinc-300 hover:text-white hover:border-white/25 hover:bg-white/[0.06] transition"
        >
          <span className="inline-flex items-center gap-2.5">
            <Activity className="w-3.5 h-3.5 text-white shrink-0" />
            <span>System Status</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-400">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            Live
          </span>
        </Link>
      </div>

      {SIDEBAR_GROUPS.map((group) => {
        const GroupIcon = SIDEBAR_ICON_MAP[group.iconKey];
        const expanded = openGroups[group.label] ?? true;
        const hasActiveChild = group.items.some((item) => item.slug === activeSlug);
        return (
          <div key={group.label} className="space-y-1.5">
            <button
              type="button"
              onClick={() => toggleGroup(group.label)}
              className="w-full flex items-center justify-between px-2.5 py-1 text-left transition cursor-pointer focus:outline-none group"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <GroupIcon
                  className={`w-3.5 h-3.5 shrink-0 transition ${
                    hasActiveChild ? "text-white" : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                />
                <span
                  className={`font-mono text-[10.5px] uppercase tracking-[0.14em] truncate transition ${
                    hasActiveChild ? "text-white" : "text-zinc-500 group-hover:text-zinc-200"
                  }`}
                >
                  {group.label}
                </span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-zinc-600 shrink-0 transition-transform ${
                  expanded ? "" : "-rotate-90"
                }`}
              />
            </button>

            {expanded && (
              <div className="ml-3 pl-2.5 border-l border-white/[0.08] space-y-0.5">
                {group.items.map((item) => {
                  const selected = activeSlug === item.slug && query.trim().length === 0;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => selectPage(item.slug)}
                      className={`relative w-full text-left px-2.5 py-1.5 rounded-md text-[12.5px] transition cursor-pointer focus:outline-none ${
                        selected
                          ? "bg-white/[0.1] text-white font-medium"
                          : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                      }`}
                    >
                      {selected && (
                        <span
                          aria-hidden="true"
                          className="absolute -left-[11px] top-1.5 bottom-1.5 w-[2px] rounded-full bg-white"
                        />
                      )}
                      <span className="block truncate">{item.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-[100dvh] bg-black text-[#f4f4f6] flex flex-col selection:bg-white/25 selection:text-white">
      {/* Subtle Monochrome Glass Ambient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.06),transparent_55%)]"
      />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/[0.08] bg-black/80 backdrop-blur-2xl px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg border border-white/[0.1] bg-white/[0.04] text-zinc-300 hover:text-white cursor-pointer"
            aria-label="Toggle documentation navigation"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => selectPage("home")}
            className="inline-flex items-center gap-2.5 cursor-pointer focus:outline-none group"
          >
            <img src="/logo.png?v=6" alt="DEATHLOG" className="w-7 h-7 object-contain" />
            <span className="font-brand text-[15px] font-semibold tracking-tight text-white truncate">
              DEATHLOG
            </span>
            <span className="rounded-md border border-white/[0.12] bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-300">
              Help
            </span>
          </button>
        </div>

        {/* Center Live Search Input */}
        <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/[0.1] bg-white/[0.03] focus-within:border-white/30 focus-within:bg-white/[0.05] transition w-full max-w-[360px]">
          <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search documentation..."
            className="w-full bg-transparent text-xs text-white outline-none placeholder:text-zinc-500"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-zinc-500 hover:text-white transition cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden md:inline-flex items-center rounded border border-white/[0.1] bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
              ⌘K
            </kbd>
          )}
        </div>

        {/* Quick Links */}
        <div className="flex items-center gap-1 sm:gap-1.5 text-xs font-medium">
          <Link
            href="/"
            className="hidden md:inline-flex px-3 py-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.05] transition"
          >
            Home
          </Link>
          <Link
            href="/status"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] text-zinc-200 hover:text-white hover:border-white/25 hover:bg-white/[0.07] transition"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span>Status</span>
          </Link>
          <Link
            href="/overview"
            className="hidden lg:inline-flex px-3 py-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.05] transition"
          >
            Account
          </Link>
          <Link
            href="/upgrades"
            className="hidden md:inline-flex px-3 py-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.05] transition"
          >
            Upgrades
          </Link>
          <a
            href={DISCORD_INVITE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.12] bg-white/[0.05] hover:bg-white hover:text-black text-white transition"
          >
            <SocialPlatformIcon platform="discord" className="w-3.5 h-3.5" />
            <span>Discord</span>
          </a>
        </div>
      </header>

      {/* Mobile Collapsible Sidebar */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 top-16 z-30 bg-black/95 backdrop-blur-2xl overflow-y-auto p-5 border-t border-white/[0.08] space-y-5">
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-white/[0.1] bg-white/[0.04]">
            <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (e.target.value.trim()) setMobileMenuOpen(false);
              }}
              placeholder="Search documentation..."
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-zinc-500"
            />
          </div>
          {sidebarContent}
          <div className="pt-4 border-t border-white/[0.08] grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            <Link
              href="/"
              className="py-2 rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300"
            >
              Home
            </Link>
            <Link
              href="/status"
              className="py-2 rounded-lg border border-white/[0.12] bg-white/[0.05] text-white font-medium"
            >
              System Status
            </Link>
            <Link
              href="/overview"
              className="py-2 rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300"
            >
              Account
            </Link>
            <Link
              href="/upgrades"
              className="py-2 rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300"
            >
              Upgrades
            </Link>
          </div>
        </div>
      )}

      {/* Clean 2-Column Documentation Layout */}
      <div className="relative z-10 flex-1 max-w-[1360px] w-full mx-auto flex">
        {/* Left Sticky Sidebar */}
        <aside className="hidden lg:block w-[284px] shrink-0 border-r border-white/[0.08] px-5 py-7 sticky top-16 h-[calc(100dvh-4rem)] overflow-y-auto">
          {sidebarContent}
        </aside>

        {/* Right Documentation Canvas */}
        <main className="flex-1 min-w-0 px-5 sm:px-10 lg:px-14 py-10 sm:py-12 max-w-[960px] mx-auto w-full">
          {query.trim().length > 0 ? (
            /* Instant Live Search Results */
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-5">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-zinc-500">
                    SEARCH RESULTS
                  </p>
                  <h1 className="font-brand text-2xl font-semibold text-white mt-1">
                    &ldquo;{query}&rdquo; ({searchResults.length}{" "}
                    {searchResults.length === 1 ? "guide" : "guides"})
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="px-3 py-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] text-xs text-zinc-300 hover:text-white hover:border-white/25 transition cursor-pointer"
                >
                  Clear search
                </button>
              </div>

              {searchResults.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.1] bg-white/[0.02] backdrop-blur-xl p-10 text-center space-y-4">
                  <p className="text-sm text-zinc-400">
                    No documentation guides matched &ldquo;{query}&rdquo;.
                  </p>
                  <a
                    href={DISCORD_INVITE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition"
                  >
                    <SocialPlatformIcon platform="discord" className="w-3.5 h-3.5" />
                    <span>Ask Staff in Discord</span>
                  </a>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {searchResults.map((doc) => (
                    <button
                      key={doc.slug}
                      type="button"
                      onClick={() => selectPage(doc.slug)}
                      className="group text-left rounded-2xl border border-white/[0.09] bg-white/[0.025] backdrop-blur-xl hover:border-white/25 hover:bg-white/[0.045] p-5 transition cursor-pointer flex flex-col justify-between gap-2"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between font-mono text-[10px] text-zinc-500 uppercase tracking-[0.12em]">
                          <span>{doc.category}</span>
                          <span>{doc.readTime}</span>
                        </div>
                        <div className="font-brand text-[15px] font-semibold text-white group-hover:text-white">
                          {doc.title}
                        </div>
                        <div className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                          {doc.description}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-300 group-hover:text-white pt-1">
                        <span>Read guide</span>
                        <ChevronRight className="w-3 h-3" />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : activeSlug === "home" ? (
            /* Help Center Home Overview */
            <div className="space-y-14">
              {/* Hero Header */}
              <section className="space-y-5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.2em] text-zinc-300">
                    <BookOpen className="w-3 h-3 text-white" />
                    <span>DEATHLOG DOCUMENTATION</span>
                  </div>
                  <Link
                    href="/status"
                    className="inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.04] hover:bg-white/[0.1] hover:border-white/30 px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.16em] text-white transition"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    <span>System Status</span>
                    <ArrowUpRight className="w-3 h-3 text-zinc-400" />
                  </Link>
                </div>

                <div className="space-y-2.5">
                  <h1 className="font-brand text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-white">
                    deathlog.lol Help Center
                  </h1>
                  <p className="text-sm sm:text-[15px] text-zinc-400 max-w-2xl leading-relaxed">
                    Full walkthroughs, exact limits, and fixes for every part of deathlog.lol —
                    account signup &amp; email verification, card presets, 71+ display/body fonts,
                    playlist auto-import, bot-powered Discord Live Presence, badges, Premium
                    payments, and 6-digit connection security.
                  </p>
                </div>

                {/* Hero Search Input */}
                <div className="relative pt-1 max-w-2xl">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2 mt-0.5" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search guides (e.g. gmail, opacity, autoplay, device badge, christmas, cash app, anchor)..."
                    className="w-full rounded-2xl border border-white/[0.12] bg-white/[0.03] backdrop-blur-xl focus:border-white/35 focus:bg-white/[0.05] pl-11 pr-4 py-3.5 text-sm text-white outline-none placeholder:text-zinc-500 transition"
                  />
                </div>
              </section>

              {/* Visual Walkthroughs with Real UI Screenshots */}
              <section id="visual-walkthroughs" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-brand text-lg font-semibold text-white">
                    Visual Walkthroughs
                  </h2>
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-zinc-500">
                    REAL UI SCREENSHOTS
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {FEATURED_VISUAL_GUIDES.map((g) => (
                    <button
                      key={g.slug}
                      type="button"
                      onClick={() => selectPage(g.slug)}
                      className="group text-left rounded-2xl border border-white/[0.09] bg-white/[0.02] backdrop-blur-xl overflow-hidden transition hover:border-white/25 hover:bg-white/[0.04] cursor-pointer flex flex-col"
                    >
                      <div className="h-36 w-full bg-black overflow-hidden border-b border-white/[0.07]">
                        <img
                          src={g.img}
                          alt={g.title}
                          className="w-full h-full object-cover object-left-top opacity-90 transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <span className="font-mono text-[9.5px] tracking-[0.16em] text-zinc-500">
                            {g.tag}
                          </span>
                          <h3 className="mt-1 font-brand text-sm font-semibold text-white">
                            {g.title}
                          </h3>
                          <p className="mt-1 text-xs text-zinc-400 leading-relaxed">{g.desc}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Browse by Topic */}
              <section id="all-topics" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-brand text-lg font-semibold text-white">Browse by Topic</h2>
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-zinc-500">
                    {DOC_PAGES.length} GUIDES · 8 CATEGORIES
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { slug: "introduction", label: "Signup, Email & Handle", icon: Rocket },
                    { slug: "dashboard-tour", label: "Dashboard & Publishing", icon: Share2 },
                    { slug: "discord-server-setup", label: "Discord OAuth & Server", icon: Globe },
                    { slug: "card-presets-layouts", label: "Card Presets & Opacity", icon: LayoutGrid },
                    { slug: "banners-and-backgrounds", label: "Banners, Fade & FX", icon: ImageIcon },
                    { slug: "custom-fonts", label: "71+ Fonts & Username FX", icon: Type },
                    { slug: "mouse-effects-shaders", label: "Cursors, Shaders & Enter", icon: MousePointer2 },
                    { slug: "social-links", label: "Links, Pills & Monochrome", icon: Link2 },
                    { slug: "audio-uploads-modes", label: "Audio Uploads & Autoplay", icon: VolumeX },
                    { slug: "playlist-auto-import", label: "Playlist Auto-Import", icon: Music },
                    { slug: "discord-live-presence", label: "Discord Live Presence", icon: Radio },
                    { slug: "widgets-studio", label: "Spotify, Goals & Styles", icon: Sliders },
                    { slug: "official-badges", label: "Badges, Device & Sync", icon: Award },
                    { slug: "customize-badges", label: "Wrap, Marquee & Custom", icon: Sparkles },
                    { slug: "creator-verification", label: "10k+ Verification & Staff", icon: UserCheck },
                    { slug: "premium-and-payments", label: "Premium, Storage & Pay", icon: CreditCard },
                    { slug: "metadata-and-favicon", label: "Metadata & Favicon", icon: Tag },
                    { slug: "connections-and-recovery", label: "6-Digit Auth & Recovery", icon: Lock },
                    { slug: "analytics-and-troubleshooting", label: "Anti-Spam, Status & Fixes", icon: BarChart3 },
                    { slug: "privacy-and-policies", label: "Email Rules & Policies", icon: Shield },
                  ].map((card) => {
                    const Icon = card.icon;
                    return (
                      <button
                        key={card.slug}
                        type="button"
                        onClick={() => selectPage(card.slug)}
                        className="group flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border border-white/[0.08] bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05] text-left transition cursor-pointer"
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon className="w-4 h-4 text-zinc-400 group-hover:text-white shrink-0 transition" />
                          <span className="text-[13px] font-medium text-zinc-200 group-hover:text-white truncate transition">
                            {card.label}
                          </span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-white shrink-0 transition" />
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* System Status Banner Card */}
              <section>
                <Link
                  href="/status"
                  className="group rounded-2xl border border-white/[0.1] bg-white/[0.025] hover:border-white/30 hover:bg-white/[0.05] backdrop-blur-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition"
                >
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="w-11 h-11 rounded-xl border border-white/[0.14] bg-black flex items-center justify-center shrink-0">
                      <Activity className="w-5 h-5 text-white" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-brand text-base font-semibold text-white">
                          Live System Status
                        </h3>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.06] px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                          Real-Time
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Check live health and latency for the Web App, API, Database, Discord Bot,
                        Email Delivery, and Media Storage.
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-black text-xs font-semibold group-hover:bg-zinc-200 transition shrink-0 self-start sm:self-center">
                    <span>View Status</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              </section>

              {/* Official Staff Team Showcase (#staff) */}
              <section className="pt-4 border-t border-white/[0.08]">
                <StaffTeamShowcase />
              </section>
            </div>
          ) : activeDoc ? (
            /* Individual Guide Article */
            <article className="space-y-9">
              {/* Article Header */}
              <div className="space-y-3 border-b border-white/[0.08] pb-6">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                  <button
                    type="button"
                    onClick={() => selectPage("home")}
                    className="hover:text-white transition cursor-pointer"
                  >
                    Help Center
                  </button>
                  <ChevronRight className="w-3 h-3" />
                  <span className="text-zinc-300">{activeDoc.category}</span>
                  <span>·</span>
                  <span className="font-mono text-[11px]">{activeDoc.readTime}</span>
                </div>
                <h1 className="font-brand text-2xl sm:text-4xl font-semibold tracking-[-0.025em] text-white">
                  {activeDoc.title}
                </h1>
                <p className="text-sm sm:text-[15px] text-zinc-400 leading-relaxed">
                  {activeDoc.description}
                </p>

                {/* In-Article Quick Jump Pills */}
                {activeDoc.sections.length > 1 && (
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500 mr-1">
                      On this page:
                    </span>
                    {activeDoc.sections.map((sec) => (
                      <a
                        key={sec.id}
                        href={`#${sec.id}`}
                        className="rounded-lg border border-white/[0.09] bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.06] px-2.5 py-1 text-[11.5px] text-zinc-300 hover:text-white transition"
                      >
                        {sec.heading}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Article Sections */}
              <div className="space-y-11">
                {activeDoc.sections.map((sec) => (
                  <section key={sec.id} id={sec.id} className="scroll-mt-24 space-y-4">
                    <h2 className="font-brand text-lg sm:text-xl font-semibold text-white">
                      {sec.heading}
                    </h2>

                    {sec.paragraphs?.map((p, i) => (
                      <p key={i} className="text-[14px] text-zinc-300 leading-relaxed">
                        {p}
                      </p>
                    ))}

                    {sec.showStaffShowcase && (
                      <div className="pt-2">
                        <StaffTeamShowcase />
                      </div>
                    )}

                    {/* Framed Real Screenshot with Click-to-Zoom */}
                    {sec.image && (
                      <figure className="my-5 rounded-2xl border border-white/[0.1] bg-[#070709] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setZoomImage(sec.image!)}
                          className="group relative block w-full bg-black text-left cursor-zoom-in"
                        >
                          <img
                            src={sec.image.src}
                            alt={sec.image.caption}
                            className="w-full max-h-[440px] object-contain mx-auto"
                          />
                          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/80 backdrop-blur-md px-2.5 py-1 text-[11px] text-zinc-200 opacity-0 group-hover:opacity-100 transition">
                            <ZoomIn className="w-3.5 h-3.5" />
                            <span>Click to enlarge</span>
                          </span>
                        </button>
                        <figcaption className="px-4 py-2.5 border-t border-white/[0.07] text-xs text-zinc-400 flex items-center gap-2">
                          <FileText className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                          <span>{sec.image.caption}</span>
                        </figcaption>
                      </figure>
                    )}

                    {/* Numbered Steps */}
                    {sec.steps && (
                      <ol className="space-y-2.5">
                        {sec.steps.map((step, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3.5 rounded-xl border border-white/[0.08] bg-white/[0.025] backdrop-blur-md px-4 py-3.5 text-[13.5px] text-zinc-300 leading-relaxed"
                          >
                            <span className="w-5 h-5 rounded-md bg-white text-black font-mono text-[10.5px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    )}

                    {/* Bullet List (Rules, Limits, Tips & Common Mistakes) */}
                    {sec.bullets && (
                      <ul className="space-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-5 py-4">
                        {sec.bullets.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 text-[13.5px] text-zinc-300 leading-relaxed"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-white/75 shrink-0 mt-2" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Reference Table */}
                    {sec.table && (
                      <div className="overflow-x-auto rounded-2xl border border-white/[0.09] bg-white/[0.02]">
                        <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                          <thead>
                            <tr className="border-b border-white/[0.09] bg-white/[0.03]">
                              {sec.table.headers.map((h) => (
                                <th
                                  key={h}
                                  className="px-4 py-3 font-semibold text-white whitespace-nowrap"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.06]">
                            {sec.table.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-white/[0.025] transition">
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`px-4 py-3 ${
                                      cIdx === 0
                                        ? "font-medium text-white whitespace-nowrap"
                                        : "text-zinc-400"
                                    }`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Callout Box */}
                    {sec.callout && (
                      <div className="rounded-xl border border-white/[0.15] bg-white/[0.04] backdrop-blur-md p-4 flex items-start gap-3">
                        {sec.callout.type === "important" ? (
                          <AlertCircle className="w-4 h-4 text-white shrink-0 mt-0.5" />
                        ) : sec.callout.type === "tip" ? (
                          <Sparkles className="w-4 h-4 text-white shrink-0 mt-0.5" />
                        ) : (
                          <Info className="w-4 h-4 text-zinc-300 shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-1 text-xs leading-relaxed">
                          <div className="font-semibold text-white">{sec.callout.title}</div>
                          <p className="text-zinc-300">{sec.callout.body}</p>
                        </div>
                      </div>
                    )}

                    {/* Inline FAQ Block */}
                    {sec.faqs && sec.faqs.length > 0 && (
                      <div className="space-y-2.5 pt-1">
                        <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-zinc-500">
                          <HelpCircle className="w-3.5 h-3.5 text-zinc-400" />
                          <span>Common Questions</span>
                        </div>
                        <div className="space-y-2.5">
                          {sec.faqs.map((faq, fIdx) => (
                            <div
                              key={fIdx}
                              className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 space-y-1.5"
                            >
                              <div className="text-[13.5px] font-semibold text-white">
                                {faq.q}
                              </div>
                              <p className="text-[13px] text-zinc-400 leading-relaxed">{faq.a}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                ))}
              </div>

              {/* Support & Status Footer Strip */}
              <div className="rounded-2xl border border-white/[0.09] bg-white/[0.025] backdrop-blur-xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <span className="text-xs text-zinc-400">
                  Still stuck or checking if a service is down? Check System Status or open a
                  Discord ticket.
                </span>
                <div className="flex items-center gap-4 shrink-0">
                  <Link
                    href="/status"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white transition"
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>System Status</span>
                  </Link>
                  <a
                    href={DISCORD_INVITE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:underline underline-offset-4"
                  >
                    <SocialPlatformIcon platform="discord" className="w-3.5 h-3.5" />
                    <span>discord.gg/rJCVxDmkm</span>
                  </a>
                </div>
              </div>

              {/* Prev / Next Navigation */}
              <div className="pt-6 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-3">
                {prevSlug ? (
                  <button
                    type="button"
                    onClick={() => selectPage(prevSlug)}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04] p-4 text-left transition cursor-pointer"
                  >
                    <div className="text-[11px] text-zinc-500 flex items-center gap-1">
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Previous</span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-white">
                      {getTitle(prevSlug)}
                    </div>
                  </button>
                ) : (
                  <div />
                )}

                {nextSlug ? (
                  <button
                    type="button"
                    onClick={() => selectPage(nextSlug)}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04] p-4 text-right transition cursor-pointer"
                  >
                    <div className="text-[11px] text-zinc-500 flex items-center justify-end gap-1">
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                    <div className="mt-1 text-sm font-semibold text-white">
                      {getTitle(nextSlug)}
                    </div>
                  </button>
                ) : (
                  <div />
                )}
              </div>
            </article>
          ) : null}
        </main>
      </div>

      {/* Lightbox Modal for Enlarged Real Screenshots */}
      {zoomImage && (
        <div
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8 cursor-zoom-out"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl w-full rounded-2xl border border-white/15 bg-[#09090c] overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
              <span className="text-xs text-zinc-300 truncate">{zoomImage.caption}</span>
              <button
                type="button"
                onClick={() => setZoomImage(null)}
                className="w-7 h-7 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                aria-label="Close image preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-black flex items-center justify-center">
              <img
                src={zoomImage.src}
                alt={zoomImage.caption}
                className="max-h-[80dvh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
