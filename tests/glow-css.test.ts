import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import postcss from "postcss";

test("disabling depth shadows retains explicit card, widget and music glow", () => {
  const css = postcss.parse(readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8"));
  const rules: { selector: string; value: string; important: boolean }[] = [];
  css.walkRules((rule) => rule.walkDecls("box-shadow", (decl) => rules.push({ selector: rule.selector, value: decl.value, important: Boolean(decl.important) })));
  const off = rules.findIndex((rule) => rule.selector.includes("data-dl-no-container-shadows") && rule.value === "none");
  const glow = rules.findIndex((rule) => rule.selector.includes("data-dl-no-container-shadows") && rule.value === "var(--dl-glow-only)");
  assert.ok(off >= 0 && glow > off);
  assert.equal(rules[glow].important, true);
  assert.match(rules[glow].selector, /data-dl-depth-surface\]\[data-dl-glow/);
  assert.match(rules[glow].selector, /dl-styled-container\[data-dl-glow/);
  assert.match(rules[glow].selector, /dl-music-surface\.dl-has-glow/);
});
