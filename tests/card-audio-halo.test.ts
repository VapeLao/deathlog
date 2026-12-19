import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as colors from "../src/lib/glow-color.ts";

const source = readFileSync(new URL("../src/components/profile/CardAudioHalo.tsx", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const load = createRequire(import.meta.url);
const component = { exports: {} as Record<string, unknown> };
new Function("require", "module", "exports", js)((name: string) => name === "@/lib/glow-color" ? colors : load(name), component, component.exports);
const CardAudioHalo = component.exports.CardAudioHalo as React.ComponentType<{ enabled: boolean; accent: string; strength?: number }>;

test("custom card audio halo follows the player beat and respects its toggle", () => {
  assert.equal(renderToStaticMarkup(React.createElement(CardAudioHalo, { enabled: false, accent: "#f80" })), "");
  const html = renderToStaticMarkup(React.createElement(CardAudioHalo, { enabled: true, accent: "#f80", strength: 2 }));
  assert.match(html, /#ff8800/);
  assert.match(html, /var\(--dl-beat, 0\) \* 0\.96/);
  assert.match(html, /pointer-events-none/);
});
