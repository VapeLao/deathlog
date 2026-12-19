"use client";

import React, { useEffect, useState } from "react";

interface Props {
  text: string;
  active: boolean;
  cursorColor?: string;
}

/** Looping-free typewriter used by custom canvas name/bio elements. */
export function TypewriterText({ text, active, cursorColor }: Props) {
  const [count, setCount] = useState(active ? 0 : text.length);

  useEffect(() => {
    if (!active) {
      setCount(text.length);
      return;
    }
    setCount(0);
    let i = 0;
    const timer = setInterval(() => {
      i++;
      setCount(Math.min(i, text.length));
      if (i >= text.length) clearInterval(timer);
    }, 85);
    return () => clearInterval(timer);
  }, [active, text]);

  if (!active) return <>{text}</>;

  return (
    <>
      <span>{text.slice(0, count)}</span>
      <span className="dl-caret ml-0.5" style={{ color: cursorColor }}>
        |
      </span>
    </>
  );
}
