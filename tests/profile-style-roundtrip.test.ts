import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({ resolve(specifier, context, nextResolve) {
  return nextResolve(specifier === "./fonts" ? new URL("../src/lib/fonts.ts", import.meta.url).href : specifier, context);
} });
const { profileConfigSchema, DEFAULT_PROFILE_CONFIG } = await import("../src/lib/types.ts");

test("profile save validation keeps custom container and item appearance", () => {
  const config = structuredClone(DEFAULT_PROFILE_CONFIG);
  const style = { matchMain: false, borderWidth: 3, shadowColor: "#203040", shadowBlur: 32, shadowOpacity: 0.35, glowOverride: false, glowColor: "#ff8800" };
  config.appearance.minimalSurfaceEnabled = true;
  config.music.style = style;
  config.widgets.styles = { quote: style };
  config.customCanvas = { items: { bio: { x: 20, y: 30, style: { glow: true, glowColor: "#f80" } } }, presetOffsets: { "lyrics-card": { bio: { x: 0, y: 0, style: { glow: true, glowColor: "#ee7700" } } } }, presetMobileOffsets: { centered: { name: { x: 3, y: 4, style: { glow: true, glowColor: "#abc" } } } } } as typeof config.customCanvas;
  const parsed = profileConfigSchema.parse(JSON.parse(JSON.stringify(config)));
  assert.equal(parsed.appearance.minimalSurfaceEnabled, true);
  assert.deepEqual(parsed.music.style, style);
  assert.deepEqual(parsed.widgets.styles?.quote, style);
  assert.equal(parsed.customCanvas?.items.bio?.style?.glow, true);
  assert.equal(parsed.customCanvas?.items.bio?.style?.glowColor, "#f80");
  assert.equal(parsed.customCanvas?.presetOffsets?.["lyrics-card"]?.bio?.style?.glowColor, "#ee7700");
  assert.equal(parsed.customCanvas?.presetMobileOffsets?.centered?.name?.style?.glowColor, "#abc");
});

test("corner transforms survive saving on both the freeform and named canvas", () => {
  const config = structuredClone(DEFAULT_PROFILE_CONFIG);
  config.customCanvas = {
    enabled: true,
    items: { bio: { x: 12, y: 24, style: { rotation: 15, scale: 1.25 } } },
    containerTransforms: { card: { rotation: -15, scale: 0.85 } },
    presetOffsets: { "lyrics-card": { card: { x: 8, y: 4, style: { rotation: 10, scale: 1.1 } } } },
  } as typeof config.customCanvas;
  const saved = profileConfigSchema.parse(JSON.parse(JSON.stringify(config))).customCanvas;
  assert.deepEqual(saved?.containerTransforms?.card, { rotation: -15, scale: 0.85 });
  assert.deepEqual(saved?.items.bio?.style, { rotation: 15, scale: 1.25 });
  assert.deepEqual(saved?.presetOffsets?.["lyrics-card"]?.card?.style, { rotation: 10, scale: 1.1 });
});

test("container media fields survive saving without adding defaults", () => {
  const config = structuredClone(DEFAULT_PROFILE_CONFIG);
  const withMedia = {
    matchMain: true,
    backgroundType: "image" as const,
    mediaUrl: "https://example.com/widget.png",
    mediaOpacity: 0.75,
    mediaBlur: 4,
    mediaDim: 0.35,
  };
  const plain = { matchMain: false, opacity: 0.5 };
  config.widgets.styles = { quote: withMedia, countdown: plain };
  const saved = profileConfigSchema.parse(JSON.parse(JSON.stringify(config))).widgets.styles;
  assert.deepEqual(saved?.quote, withMedia);
  assert.deepEqual(saved?.countdown, plain);
  for (const key of ["backgroundType", "mediaUrl", "mediaOpacity", "mediaBlur", "mediaDim"]) {
    assert.equal(key in (saved?.countdown ?? {}), false, `${key} must stay absent when unset`);
  }
});
