"use client";

import React from "react";
import Link from "next/link";
import { Lock } from "lucide-react";

export function PremiumLockOverlay({
  locked,
  children,
  className = "",
}: {
  locked: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  if (!locked) {
    return <>{children}</>;
  }

  return (
    <div className={`relative ${className}`}>
      <div className="opacity-35 pointer-events-none select-none">{children}</div>
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 rounded-[inherit] bg-black/30 backdrop-blur-[1.5px] p-3 text-center cursor-default"
      >
        <Lock className="w-5 h-5 text-white/90" />
        <Link
          href="/upgrades#compare-plans"
          onClick={(e) => e.stopPropagation()}
          className="text-xs font-semibold text-white hover:underline underline-offset-4 transition cursor-pointer"
        >
          Get Premium
        </Link>
      </div>
    </div>
  );
}
