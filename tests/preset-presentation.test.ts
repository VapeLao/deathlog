import test from "node:test";
import assert from "node:assert/strict";
import { mergeMobilePresetEntries, updateMobileStyleOverrides } from "../src/lib/preset-presentation.ts";

test("mobile inherits desktop appearance without desktop geometry", () => {
  const desktop = { bio: { x: 150, y: 40, width: 300, style: { glow: true, glowColor: "#ff8800", bioFontSize: 16 } } };
  const mobile = { bio: { x: 7, y: 8, style: { bioFontSize: 14 } } };
  const result = mergeMobilePresetEntries(desktop, mobile);
  assert.deepEqual(result?.bio, { x: 7, y: 8, style: { glow: true, glowColor: "#ff8800", bioFontSize: 14 } });
  assert.deepEqual(mergeMobilePresetEntries(desktop)?.bio, { x: 0, y: 0, style: desktop.bio.style });
});

test("mobile edits preserve independent overrides and keep other fields inherited", () => {
  const desktop = { glow: true, glowColor: "#ff8800", bioFontSize: 16 };
  const mobile = { bioFontSize: 14 };
  const disabled = updateMobileStyleOverrides(desktop, mobile, { ...desktop, ...mobile, glow: false });
  assert.deepEqual(disabled, { bioFontSize: 14, glow: false });
  const afterDesktopColorChange = mergeMobilePresetEntries({ bio: { x: 5, y: 6, style: { ...desktop, glowColor: "#00ff00" } } }, { bio: { x: 0, y: 0, style: disabled } });
  assert.equal(afterDesktopColorChange?.bio.style?.glowColor, "#00ff00");
  assert.equal(afterDesktopColorChange?.bio.style?.glow, false);
  assert.deepEqual(updateMobileStyleOverrides(desktop, disabled, { ...desktop, ...disabled, glow: true }), { bioFontSize: 14 });
});
