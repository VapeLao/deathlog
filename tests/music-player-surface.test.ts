import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as lyrics from "../src/lib/lyrics.ts";
import * as fonts from "../src/lib/fonts.ts";
import * as transforms from "../src/lib/canvas-transform.ts";
import * as icons from "lucide-react";

const load = createRequire(import.meta.url);
function compile(path: string, modules: Record<string, unknown>) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const component = { exports: {} as Record<string, unknown> };
  new Function("require", "module", "exports", js)((name: string) => name === "lucide-react" ? icons : modules[name] ?? load(name), component, component.exports);
  return component.exports;
}
const volume = compile("../src/components/profile/IosVolumeControl.tsx", {});
const { MusicPlayerDock } = compile("../src/components/profile/MusicPlayerDock.tsx", {
  "@/lib/lyrics": lyrics,
  "@/lib/fonts": fonts,
  "@/lib/canvas-transform": transforms,
  "@/lib/soundcloud-widget": {},
  "@/lib/use-spotify-color": { useSpotifyColor: (_url: unknown, _enabled: unknown, fallback: string) => fallback },
  "./IosVolumeControl": volume,
  "./StyledContainer": { useContainerTilt: () => ({ handlers: {}, transform: undefined }) },
}) as { MusicPlayerDock: React.ComponentType<Record<string, unknown>> };

const base = { playlists: [], activePlaylistId: "", accentColor: "#123456", secondaryAccent: "#abcdef", autoPlaySignal: 0, contained: true, inline: true };
const glow = "0 0 20px #ff880088";
const surface = { background: "#222222", border: "1px solid red", boxShadow: glow, "--dl-glow-only": glow };

test("music styles retain a configured surface and explicit glow", () => {
  for (const playerStyle of ["dock", "mini", "vinyl", "lyrics", "waveform", "marquee", "controls-only", "volume-only"]) {
    const html = renderToStaticMarkup(React.createElement(MusicPlayerDock, { ...base, playerStyle, surfaceOverride: surface }));
    assert.match(html, /dl-music-surface dl-has-glow/, playerStyle);
    assert.match(html, /--dl-glow-only:0 0 20px #ff880088/, playerStyle);
  }
});

test("bare Lyrics Card stays integrated even if a surface override is provided", () => {
  const html = renderToStaticMarkup(React.createElement(MusicPlayerDock, { ...base, playerStyle: "lyrics", bare: true, surfaceOverride: surface }));
  assert.doesNotMatch(html, /dl-music-surface|--dl-glow-only|border:1px solid red/);
  assert.match(html, /relative flex w-full flex-col/);
});

test("a floating preset player composes its position with its canvas rotation and scale", () => {
  const html = renderToStaticMarkup(React.createElement(MusicPlayerDock, {
    ...base, inline: false, presetOffset: { x: 12, y: 20, style: { rotation: 15, scale: 1.25 } },
  }));
  assert.match(html, /translate:12px 20px/);
  assert.match(html, /rotate:15deg/);
  assert.match(html, /scale:1\.25/);
});
