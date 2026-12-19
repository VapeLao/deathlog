import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "./glow-color") return nextResolve(new URL("../src/lib/glow-color.ts", import.meta.url).href, context);
    if (specifier === "./fonts") return nextResolve(new URL("../src/lib/fonts.ts", import.meta.url).href, context);
    if (specifier === "@/lib/fonts") {
      return nextResolve(new URL("../src/lib/fonts.ts", import.meta.url).href, context);
    }
    if (specifier === "@/lib/types") {
      return nextResolve(new URL("../src/lib/types.ts", import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { resolveContainerStyle, materializeContainerStyle } = await import("../src/lib/container-style.ts");
const appearance = {
  cardColor: "#111111", accentColor: "#123456", textColor: "#ffffff",
  glassOpacity: 0.6, glassBlur: 12, borderOpacity: 0.1, borderRadius: 16,
  cardGlow: false, borderStyle: "glow", fontFamily: "inter",
} as unknown as Parameters<typeof resolveContainerStyle>[1];

test("container glow can be switched off independently of a glow border", () => {
  const automatic = resolveContainerStyle({ matchMain: true }, appearance, "#123456");
  const disabled = resolveContainerStyle({ matchMain: true, glowOverride: false }, appearance, "#123456");
  assert.ok(automatic.glowShadow);
  assert.equal(disabled.glowShadow, undefined);
  assert.doesNotMatch(String(disabled.surface.boxShadow), /#12345688/);
});

test("container glow respects its own color in themed and custom modes", () => {
  for (const matchMain of [true, false]) {
    const result = resolveContainerStyle({ matchMain, glowOverride: true, glowColor: "#ff8800" }, appearance, "#123456");
    assert.match(String(result.glowShadow), /#ff8800/);
    assert.match(String(result.surface.boxShadow), /#ff8800/);
    assert.equal((result.surface as Record<string, unknown>)["--dl-glow-only"], result.glowShadow);
  }
});

test("short glow colors expand before opacity is appended", () => {
  const result = resolveContainerStyle({ matchMain: false, glow: true, glowColor: "#f80" }, appearance, "#123456");
  assert.match(String(result.glowShadow), /#ff880088/);
});

test("music container overrides preserve independent player colors and font", () => {
  const result = resolveContainerStyle({ matchMain: false, accentColor: "#00aaff", playButtonColor: "#ff0000", progressBarColor: "#00ff00", fontFamily: "inter", tilt: true, tiltStrength: 9 }, appearance, "#123456");
  assert.equal(result.accentColor, "#00aaff");
  assert.equal(result.playButtonColor, "#ff0000");
  assert.equal(result.progressBarColor, "#00ff00");
  assert.ok(result.fontCss);
  assert.equal(result.tiltEnabled, true);
  assert.equal(result.tiltStrength, 9);
});

test("switching from theme to custom keeps the explicit glow choice and color", () => {
  const styled = { ...appearance, cardGlowColor: "#0000ff" };
  for (const enabled of [true, false]) {
    const before = { matchMain: true, glowOverride: enabled, glowColor: "#ff8800" };
    const after = materializeContainerStyle(before, styled, "#123456");
    assert.equal(after.glowOverride, enabled);
    assert.equal(after.glowColor, "#ff8800");
    assert.equal(resolveContainerStyle(after, styled, "#123456").glowShadow, resolveContainerStyle(before, styled, "#123456").glowShadow);
  }
});

test("themed widget inherits the main card border width and configured shadow", () => {
  const cardSurface = { borderWidth: 3, shadowColor: "#204060", shadowBlur: 34, shadowOpacity: 0.3 };
  const main = { ...appearance, borderStyle: "subtle", cardSurface } as unknown as typeof appearance;
  const themed = resolveContainerStyle({ matchMain: true }, main, "#123456");
  assert.match(String(themed.surface.border), /^3px solid/);
  assert.match(String(themed.surface.boxShadow), /34px -16px rgba\(32, 64, 96, 0\.3\)/);
  const noBorder = resolveContainerStyle({ matchMain: true }, { ...main, cardSurface: { ...cardSurface, borderWidth: 0 } } as unknown as typeof appearance, "#123456");
  assert.equal(noBorder.surface.border, "none");
});

test("converting a themed surface to custom retains its border and shadow", () => {
  const cardSurface = { borderWidth: 3, shadowColor: "#204060", shadowBlur: 34, shadowOpacity: 0.3 };
  const main = { ...appearance, borderStyle: "subtle", cardSurface } as unknown as typeof appearance;
  const theme = { matchMain: true, glowOverride: true, glowColor: "#fa0" };
  const custom = materializeContainerStyle(theme, main, "#123456");
  const before = resolveContainerStyle(theme, main, "#123456").surface;
  const after = resolveContainerStyle(custom, main, "#123456").surface;
  assert.equal(after.border, before.border);
  assert.equal(after.boxShadow, before.boxShadow);
});

test("themed containers never inherit the main card media", () => {
  const main = {
    ...appearance,
    cardSurface: {
      backgroundType: "image",
      mediaUrl: "https://example.com/card.png",
      mediaOpacity: 0.7,
      mediaBlur: 4,
      mediaDim: 0.4,
    },
  } as unknown as typeof appearance;
  const themed = resolveContainerStyle({ matchMain: true }, main, "#123456");
  assert.equal(themed.media, undefined);
  const materialized = materializeContainerStyle({ matchMain: true }, main, "#123456");
  assert.equal(materialized.backgroundType, undefined);
  assert.equal(materialized.mediaUrl, undefined);
  assert.equal(materialized.mediaOpacity, undefined);
  assert.equal(materialized.mediaBlur, undefined);
  assert.equal(materialized.mediaDim, undefined);
  assert.equal(resolveContainerStyle(materialized, main, "#123456").media, undefined);
});

test("containers resolve media only from their own style with media defaults", () => {
  const main = {
    ...appearance,
    cardSurface: { backgroundType: "video", mediaUrl: "https://example.com/card.mp4", mediaOpacity: 0.5, mediaBlur: 6, mediaDim: 0.6 },
  } as unknown as typeof appearance;
  const image = resolveContainerStyle({ matchMain: true, backgroundType: "image", mediaUrl: "  https://example.com/widget.png  " }, main, "#123456");
  assert.deepEqual(image.media, {
    backgroundType: "image",
    mediaUrl: "https://example.com/widget.png",
    mediaOpacity: 1,
    mediaBlur: 0,
    mediaDim: 0.2,
  });
  const video = resolveContainerStyle({ matchMain: false, backgroundType: "video", mediaUrl: "https://example.com/widget.webm", mediaOpacity: 0.8, mediaBlur: 3, mediaDim: 0.5 }, main, "#123456");
  assert.deepEqual(video.media, {
    backgroundType: "video",
    mediaUrl: "https://example.com/widget.webm",
    mediaOpacity: 0.8,
    mediaBlur: 3,
    mediaDim: 0.5,
  });
  assert.equal(resolveContainerStyle({ matchMain: false, backgroundType: "image", mediaUrl: "javascript:alert(1)" }, main, "#123456").media, undefined);
  assert.equal(resolveContainerStyle({ matchMain: false, backgroundType: "solid", mediaUrl: "https://example.com/widget.png" }, main, "#123456").media, undefined);
  assert.equal(resolveContainerStyle({ matchMain: false, backgroundType: "image", mediaUrl: "   " }, main, "#123456").media, undefined);
});

test("materializing a themed container keeps only its own media fields", () => {
  const main = {
    ...appearance,
    cardSurface: { backgroundType: "image", mediaUrl: "https://example.com/card.png", mediaOpacity: 0.6, mediaBlur: 2, mediaDim: 0.3 },
  } as unknown as typeof appearance;
  const own = {
    matchMain: true,
    backgroundType: "video" as const,
    mediaUrl: "https://example.com/widget.webm",
    mediaOpacity: 0.9,
    mediaBlur: 5,
    mediaDim: 0.45,
  };
  const materialized = materializeContainerStyle(own, main, "#123456");
  assert.equal(materialized.matchMain, false);
  assert.equal(materialized.backgroundType, "video");
  assert.equal(materialized.mediaUrl, "https://example.com/widget.webm");
  assert.equal(materialized.mediaOpacity, 0.9);
  assert.equal(materialized.mediaBlur, 5);
  assert.equal(materialized.mediaDim, 0.45);
  assert.deepEqual(resolveContainerStyle(materialized, main, "#123456").media, {
    backgroundType: "video",
    mediaUrl: "https://example.com/widget.webm",
    mediaOpacity: 0.9,
    mediaBlur: 5,
    mediaDim: 0.45,
  });
});
