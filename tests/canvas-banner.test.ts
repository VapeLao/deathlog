import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

registerHooks({ resolve(specifier, context, nextResolve) {
  const aliases: Record<string, string> = { "./fonts": "../src/lib/fonts.ts", "@/lib/fonts": "../src/lib/fonts.ts", "@/lib/types": "../src/lib/types.ts", "./glow-color": "../src/lib/glow-color.ts" };
  return nextResolve(aliases[specifier] ? new URL(aliases[specifier], import.meta.url).href : specifier, context);
} });
const types = await import("../src/lib/types.ts");
const containerStyle = await import("../src/lib/container-style.ts");
const source = readFileSync(new URL("../src/components/profile/CanvasCardBanner.tsx", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const load = createRequire(import.meta.url);
const component = { exports: {} as Record<string, unknown> };
new Function("require", "module", "exports", js)((name: string) => name === "@/lib/types" ? types : name === "@/lib/container-style" ? containerStyle : load(name), component, component.exports);
const CanvasCardBanner = component.exports.CanvasCardBanner as React.ComponentType<{ profile: Record<string, unknown>; cardColor: string }>;

test("custom card banner renders its image, blur and fade without covering interaction", () => {
  const profile = { bannerUrl: "https://example.com/banner.png", bannerHeight: 120, bannerOpacity: 80, bannerBlur: 3, bannerFade: true, bannerFadeStrength: 60 };
  const html = renderToStaticMarkup(React.createElement(CanvasCardBanner, { profile, cardColor: "#123456" }));
  assert.match(html, /pointer-events-none/);
  assert.match(html, /max-height:100%/);
  assert.match(html, /opacity:0\.8/);
  assert.match(html, /blur\(3px\)/);
  assert.match(html, /rgba\(18, 52, 86, 0\.60\)/);
  const unsafe = renderToStaticMarkup(React.createElement(CanvasCardBanner, { profile: { ...profile, bannerUrl: "javascript:bad" }, cardColor: "#123456" }));
  assert.equal(unsafe, "");
});
