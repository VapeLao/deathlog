import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({ resolve(specifier, context, nextResolve) {
  return nextResolve(specifier === "./glow-color" ? new URL("../src/lib/glow-color.ts", import.meta.url).href : specifier, context);
} });
const { buildSocialGlass } = await import("../src/lib/social-glass.ts");

test("themed links without card glow ignore separate glow and hover settings", () => {
  const surface = { background: "rgb(30, 40, 50)", border: "3px solid red", borderRadius: "17px", boxShadow: "0 1px 2px black", backdropFilter: "blur(8px)" };
  const result = buildSocialGlass({}, { finish: "themed", themedSurface: surface, glow: true, glowColor: "#ff0000" });
  assert.equal(result.style.background, surface.background);
  assert.equal(result.style.border, surface.border);
  assert.equal(result.style.borderRadius, surface.borderRadius);
  assert.equal(result.style.backdropFilter, surface.backdropFilter);
  assert.equal(result.style.boxShadow, surface.boxShadow);
  assert.equal(result.glowShadow, undefined);
});

test("short hex colors produce valid glow shadows", () => {
  const result = buildSocialGlass({}, { finish: "glass", glow: true, glowColor: "#f80" });
  assert.match(String(result.style.boxShadow), /#ff880099/);
});

test("themed links use only the inherited glow when depth shadows are hidden", () => {
  const surface = { boxShadow: "0 0 20px #11223388", "--dl-glow-only": "0 0 20px #11223388" };
  const inherited = buildSocialGlass({}, { finish:"themed", themedSurface:surface });
  assert.equal(inherited.glowShadow, "0 0 20px #11223388");
  const both = buildSocialGlass({}, { finish:"themed", themedSurface:surface, glow:true, glowColor:"#f80" });
  assert.equal(both.glowShadow, inherited.glowShadow);
  assert.equal(both.style.boxShadow, surface.boxShadow);
});

test("themed swatches without a rendered card follow the card glow configuration", () => {
  const options = { finish: "themed", glow: true, glowColor: "#ff0000" } as const;
  assert.equal(buildSocialGlass({ cardGlow: false }, options).glowShadow, undefined);
  assert.match(buildSocialGlass({ cardGlow: true, cardGlowColor: "#123456" }, options).glowShadow ?? "", /#12345688/);
});

test("themed links can turn off the card glow while preserving the surface shadow", () => {
  const surface = { boxShadow: "0 3px 6px black, 0 0 20px #11223388, 0 0 55px #11223355", "--dl-glow-only": "0 0 20px #11223388, 0 0 55px #11223355" };
  const result = buildSocialGlass({}, { finish: "themed", themedSurface: surface, inheritGlow: false });
  assert.equal(result.style.boxShadow, "0 3px 6px black");
  assert.equal(result.glowShadow, undefined);
});
