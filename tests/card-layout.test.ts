import test from "node:test";
import assert from "node:assert/strict";
import { getCardLayoutFlags, isTransparentMinimalCard } from "../src/lib/card-layout.ts";

test("freeform canvas does not inherit layout-specific card behavior", () => {
  const layouts = ["classic-glass", "minimal", "centered", "wide-split", "compact", "mosaic", "lyrics-card"] as const;
  for (const layout of layouts) {
    const flags = getCardLayoutFlags(layout, true);
    assert.ok(Object.values(flags).every((flag) => flag === false), layout);
  }
});

test("preset cards retain their own layout behavior", () => {
  assert.equal(getCardLayoutFlags("minimal", false).isMinimal, true);
  assert.equal(getCardLayoutFlags("compact", false).isCompact, true);
  assert.equal(getCardLayoutFlags("lyrics-card", false).isLyricsCard, true);
  assert.equal(getCardLayoutFlags("wide-split", false).isWide, true);
  assert.equal(getCardLayoutFlags("centered", false).isCenteredLayout, true);
  assert.equal(getCardLayoutFlags("mosaic", false).isMosaicLayout, true);
});

test("Classic preserves its transparent default and supports an explicit surface", () => {
  assert.equal(isTransparentMinimalCard(true, undefined), true);
  assert.equal(isTransparentMinimalCard(true, false), true);
  assert.equal(isTransparentMinimalCard(true, true), false);
  assert.equal(isTransparentMinimalCard(false, undefined), false);
});
