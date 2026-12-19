"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { ProfileConfig } from "@/lib/types";

type BioAnimation = ProfileConfig["profile"]["bioAnimation"];

interface Props {
  bio: string;
  animation: BioAnimation;
  speedMs?: number;
  accentColor?: string;
}

/**
 * Mirrors the animated bio behavior of the main profile card for custom canvas
 * elements (static / typewriter / fade / slide).
 */
export function AnimatedBioText({ bio, animation, speedMs, accentColor }: Props) {
  const lines = useMemo(() => {
    const parts = (bio || "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    return parts;
  }, [bio]);

  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");

  useEffect(() => {
    setIndex(0);
  }, [bio, animation]);

  useEffect(() => {
    if ((animation !== "fade" && animation !== "slide") || lines.length <= 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % lines.length);
    }, Math.max(1200, speedMs || 2800));
    return () => clearInterval(id);
  }, [animation, speedMs, lines.length]);

  useEffect(() => {
    if (animation !== "typewriter" || lines.length === 0) return;
    let alive = true;
    let lineIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      if (!alive) return;
      const current = lines[lineIdx % lines.length];
      if (!deleting) {
        charIdx++;
        setTyped(current.slice(0, charIdx));
        if (charIdx >= current.length) {
          if (lines.length === 1) return;
          deleting = true;
          timer = setTimeout(tick, Math.max(900, speedMs || 2400));
          return;
        }
        timer = setTimeout(tick, 58);
      } else {
        charIdx--;
        setTyped(current.slice(0, Math.max(0, charIdx)));
        if (charIdx <= 0) {
          deleting = false;
          lineIdx = (lineIdx + 1) % lines.length;
          timer = setTimeout(tick, 320);
          return;
        }
        timer = setTimeout(tick, 32);
      }
    };

    setTyped("");
    timer = setTimeout(tick, 180);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [animation, speedMs, lines]);

  if (lines.length === 0) return null;

  if (animation === "typewriter") {
    return (
      <>
        <span>{typed}</span>
        <span className="dl-caret ml-0.5" style={{ color: accentColor }}>
          |
        </span>
      </>
    );
  }

  if (animation === "fade" || animation === "slide") {
    const currentLine = lines[index % lines.length];
    return (
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={`${index}-${currentLine}`}
          initial={animation === "slide" ? { opacity: 0, y: 8 } : { opacity: 0 }}
          animate={{ opacity: 1, y: 0 }}
          exit={animation === "slide" ? { opacity: 0, y: -8 } : { opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block"
        >
          {currentLine}
        </motion.span>
      </AnimatePresence>
    );
  }

  return <span className="whitespace-pre-line">{bio}</span>;
}
