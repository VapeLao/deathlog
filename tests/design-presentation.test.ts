import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    const local = ["./fonts", "./types", "./custom-canvas", "./glow-color", "./canvas-transform"];
    const path = local.includes(specifier) ? specifier.slice(2)
      : specifier.startsWith("@/lib/") ? specifier.slice(6) : null;
    return nextResolve(path ? new URL(`../src/lib/${path}.ts`, import.meta.url).href : specifier, context);
  },
});

const { DEFAULT_PROFILE_CONFIG, designPresentationSchema, profileConfigSchema } = await import("../src/lib/types.ts");
const { resetCardDesign, switchCardDesign } = await import("../src/lib/design-presentation.ts");

test("switching and saving designs keeps their presentation independent", () => {
  const profile = structuredClone(DEFAULT_PROFILE_CONFIG);
  profile.appearance.layout = "lyrics-card";
  profile.designBaseline = designPresentationSchema.parse(profile);
  profile.appearance.cardMotion = "float";
  profile.appearance.cardColor = "#202040";
  profile.music.styleSettings = { lyrics: { lyricsVisibleLines: 7 } };
  profile.profile.bio = "Lyrics bio";
  let other = switchCardDesign(profile, "centered");
  assert.notEqual(other.appearance.cardColor, "#202040");
  assert.equal(other.music.styleSettings?.lyrics?.lyricsVisibleLines, undefined);
  assert.notEqual(other.profile.bio, "Lyrics bio");
  other.appearance.cardColor = "#cc00cc";
  other = profileConfigSchema.parse(JSON.parse(JSON.stringify(other)));
  const lyrics = switchCardDesign(other, "lyrics-card");
  assert.equal(lyrics.appearance.cardColor, "#202040");
  assert.equal(lyrics.appearance.cardMotion, "float");
  assert.equal(lyrics.music.styleSettings?.lyrics?.lyricsVisibleLines, 7);
  assert.equal(lyrics.profile.bio, "Lyrics bio");
  assert.equal(switchCardDesign(lyrics, "centered").appearance.cardColor, "#cc00cc");
});

test("reset clears both device layouts for the active design and keeps other designs and tracks", () => {
  const initial = structuredClone(DEFAULT_PROFILE_CONFIG);
  initial.appearance.layout = "centered";
  const profile = switchCardDesign(initial, "lyrics-card");
  profile.customCanvas!.presetOffsets = { centered: { card: { x: 32, y: 0 } }, "lyrics-card": { card: { x: -90, y: 0 } } };
  profile.customCanvas!.presetMobileOffsets = { "lyrics-card": { card: { x: 12, y: 0 } } };
  profile.customCanvas!.presetLinksSeparated = { centered: true, "lyrics-card": true };
  profile.music.embedTracks = [{ id: "track", title: "Track", url: "https://example.com" }];
  const reset = resetCardDesign(profile, DEFAULT_PROFILE_CONFIG);
  assert.equal(reset.appearance.layout, "lyrics-card");
  assert.equal(reset.customCanvas?.presetOffsets?.["lyrics-card"], undefined);
  assert.equal(reset.customCanvas?.presetMobileOffsets?.["lyrics-card"], undefined);
  assert.equal(reset.customCanvas?.presetLinksSeparated?.["lyrics-card"], undefined);
  assert.equal(reset.customCanvas?.presetOffsets?.centered?.card?.x, 32);
  assert.equal(reset.customCanvas?.presetLinksSeparated?.centered, true);
  assert.deepEqual(reset.music.embedTracks, profile.music.embedTracks);
  assert.deepEqual(reset.designPresentations?.centered, profile.designPresentations?.centered);
});
