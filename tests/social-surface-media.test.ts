import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import postcss from "postcss";

registerHooks({ resolve(specifier, context, nextResolve) {
  const aliases: Record<string, string> = {
    "./fonts": "../src/lib/fonts.ts",
    "./glow-color": "../src/lib/glow-color.ts",
    "@/lib/fonts": "../src/lib/fonts.ts",
    "@/lib/types": "../src/lib/types.ts",
  };
  return nextResolve(aliases[specifier] ? new URL(aliases[specifier], import.meta.url).href : specifier, context);
} });
const types = await import("../src/lib/types.ts");
const containerStyle = await import("../src/lib/container-style.ts");
const source = readFileSync(new URL("../src/components/profile/SocialSurfaceMedia.tsx", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const load = createRequire(import.meta.url);
const component = { exports: {} as Record<string, unknown> };
new Function("require", "module", "exports", js)((name: string) => name === "@/lib/types" ? types : load(name), component, component.exports);
const SocialSurfaceMedia = component.exports.SocialSurfaceMedia as React.ComponentType<{ surface?: Record<string, unknown> }>;
const surface = { backgroundType: "image", mediaUrl: "https://example.com/card.png", mediaOpacity: 0.6, mediaBlur: 2, mediaDim: 0.3 };

test("themed social media renders an image and its dimming layer", () => {
  const html = renderToStaticMarkup(React.createElement(SocialSurfaceMedia, { surface }));
  assert.match(html, /<img[^>]+src="https:\/\/example\.com\/card\.png"/);
  assert.match(html, /opacity:0\.6/);
  assert.match(html, /blur\(2px\)/);
  assert.match(html, /rgba\(0,0,0,0\.3\)/);
});

test("video surfaces render muted looping video and reject unsafe media", () => {
  const video = renderToStaticMarkup(React.createElement(SocialSurfaceMedia, { surface: { ...surface, backgroundType: "video", mediaUrl: "https://example.com/card.webm" } }));
  assert.match(video, /<video[^>]+autoplay=""[^>]+muted=""[^>]+loop=""/i);
  const unsafe = renderToStaticMarkup(React.createElement(SocialSurfaceMedia, { surface: { ...surface, mediaUrl: "javascript:alert(1)" } }));
  assert.equal(unsafe, "");
});

test("styled widgets render the animated beam without a second static border", () => {
  const widgetSource = readFileSync(new URL("../src/components/profile/StyledContainer.tsx", import.meta.url), "utf8");
  const widgetJs = ts.transpileModule(widgetSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const widgetModule = { exports: {} as Record<string, unknown> };
  new Function("require", "module", "exports", widgetJs)((name: string) => {
    if (name === "@/lib/container-style") return { resolveContainerStyle: () => ({ surface: { border: "1px solid red" }, borderStyle: "beam", accentColor: "#123456", tiltEnabled: false }) };
    if (name === "@/components/studio/FontPicker") return { ProfileFontLoader: () => null };
    if (name === "./SocialSurfaceMedia") return component.exports;
    return load(name);
  }, widgetModule, widgetModule.exports);
  const StyledContainer = widgetModule.exports.StyledContainer as React.ComponentType<Record<string, unknown>>;
  const html = renderToStaticMarkup(React.createElement(StyledContainer, { style: { matchMain: true }, appearance: { secondaryAccent: "#abcdef" }, accent: "#123456" }, "Widget"));
  assert.match(html, /position:relative/);
  assert.match(html, /border:none/);
  assert.match(html, /class="dl-beam-border"/);
  assert.match(html, /#123456 125deg, #abcdef 205deg/);
  const css = postcss.parse(readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8"));
  let excludesBeam = false;
  let excludesMedia = false;
  css.walkRules((rule) => {
    if (rule.selector.includes(".dl-styled-container > :not(.dl-beam-border)")) excludesBeam = true;
    if (rule.selector.includes(".dl-styled-container > :not(.dl-beam-border):not(.dl-container-media-layer)")) excludesMedia = true;
  });
  assert.ok(excludesBeam, "the child surface reset must not erase the beam background");
  assert.ok(excludesMedia, "the child surface reset must not hit the container media layer");
});

test("widget containers render their own media but never inherit the main card's media", () => {
  const widgetSource = readFileSync(new URL("../src/components/profile/StyledContainer.tsx", import.meta.url), "utf8");
  const widgetJs = ts.transpileModule(widgetSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const widgetModule = { exports: {} as Record<string, unknown> };
  new Function("require", "module", "exports", widgetJs)((name: string) => {
    if (name === "@/lib/container-style") return containerStyle;
    if (name === "@/components/studio/FontPicker") return { ProfileFontLoader: () => null };
    if (name === "./SocialSurfaceMedia") return component.exports;
    return load(name);
  }, widgetModule, widgetModule.exports);
  const StyledContainer = widgetModule.exports.StyledContainer as React.ComponentType<Record<string, unknown>>;
  const appearance = {
    secondaryAccent: "#abcdef",
    cardSurface: {
      backgroundType: "image",
      mediaUrl: "https://example.com/card.png",
      mediaOpacity: 1,
      mediaBlur: 0,
      mediaDim: 0.2,
    },
  };

  const themed = renderToStaticMarkup(React.createElement(StyledContainer, { style: { matchMain: true }, appearance, accent: "#123456" }, "Widget"));
  assert.doesNotMatch(themed, /<img|<video|dl-container-media-layer|isolation:isolate/);
  assert.doesNotMatch(themed, /card\.png/);

  const ownImage = renderToStaticMarkup(React.createElement(StyledContainer, {
    style: { matchMain: true, backgroundType: "image", mediaUrl: "https://example.com/widget.png", mediaOpacity: 0.8, mediaDim: 0.4 },
    appearance,
    accent: "#123456",
  }, "Widget"));
  assert.match(ownImage, /dl-container-media-layer/);
  assert.match(ownImage, /<img[^>]+src="https:\/\/example\.com\/widget\.png"/);
  assert.match(ownImage, /isolation:isolate/);
  assert.match(ownImage, /position:relative/);
  assert.match(ownImage, /opacity:0\.8/);
  assert.match(ownImage, /rgba\(0,0,0,0\.4\)/);
  assert.doesNotMatch(ownImage, /card\.png/);
  assert.ok(ownImage.indexOf("dl-container-media-layer") < ownImage.indexOf("Widget"), "media layer must paint below the widget content");

  const ownVideo = renderToStaticMarkup(React.createElement(StyledContainer, {
    style: { matchMain: true, backgroundType: "video", mediaUrl: "https://example.com/widget.webm" },
    appearance,
    accent: "#123456",
  }, "Widget"));
  assert.match(ownVideo, /dl-container-media-layer/);
  assert.match(ownVideo, /<video[^>]+src="https:\/\/example\.com\/widget\.webm"/);
  assert.match(ownVideo, /opacity:1/);
  assert.match(ownVideo, /rgba\(0,0,0,0\.2\)/);
});
