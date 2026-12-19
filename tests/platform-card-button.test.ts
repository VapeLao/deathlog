import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "./fonts") {
      return nextResolve(new URL("../src/lib/fonts.ts", import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const {
  resolvePlatformCardButton,
  colorWithAlpha,
  blendHexColors,
  readableButtonTextColor,
  PLATFORM_BUTTON_DEFAULTS,
} = await import("../src/lib/platform-card-button.ts");
const { profileConfigSchema, DEFAULT_PROFILE_CONFIG } = await import("../src/lib/types.ts");

type ButtonCard = Parameters<typeof resolvePlatformCardButton>[0];
type PlatformCards = NonNullable<NonNullable<typeof DEFAULT_PROFILE_CONFIG.widgets>["platformCards"]>;

function resolve(card: Record<string, unknown>) {
  return resolvePlatformCardButton(card as unknown as ButtonCard);
}

function parseProfileWithCard(card: Record<string, unknown>) {
  const config = structuredClone(DEFAULT_PROFILE_CONFIG);
  config.widgets.platformCards = { roblox: card } as unknown as PlatformCards;
  return profileConfigSchema.parse(JSON.parse(JSON.stringify(config)));
}

const BUTTON_FIELDS = [
  "buttonSurface",
  "buttonColor",
  "buttonOpacity",
  "buttonBlur",
  "buttonBorder",
  "buttonBorderColor",
  "buttonBorderOpacity",
  "buttonBorderWidth",
] as const;

/* -------------------------------------------------------------------------- */
/*  Surface defaults                                                          */
/* -------------------------------------------------------------------------- */

test("solid surface uses the accent color and flat defaults", () => {
  const result = resolve({ accentColor: "#112233", bgColor: "#0A0A0D" });
  assert.deepEqual(result, {
    surface: "solid",
    color: "#112233",
    opacity: 1,
    blur: 0,
    border: false,
    borderColor: "#FFFFFF",
    borderWidth: 1,
    borderOpacity: 0.35,
  });
});

test("explicit solid surface matches the default solid surface", () => {
  const result = resolve({
    buttonSurface: "solid",
    accentColor: "#112233",
    bgColor: "#0A0A0D",
  });
  assert.deepEqual(result, resolve({ accentColor: "#112233", bgColor: "#0A0A0D" }));
  assert.equal(result.surface, "solid");
});

test("card surface defaults to a translucent tinted glass surface with a border", () => {
  const result = resolve({
    buttonSurface: "card",
    accentColor: "#112233",
    bgColor: "#0A0A0D",
  });
  assert.deepEqual(result, {
    surface: "card",
    color: "#0A0A0D",
    opacity: 0.35,
    blur: 12,
    border: true,
    borderColor: "#FFFFFF",
    borderOpacity: 0.25,
    borderWidth: 1,
  });
});

test("exported surface defaults match the resolver defaults", () => {
  assert.deepEqual(PLATFORM_BUTTON_DEFAULTS.solid, {
    opacity: 1,
    blur: 0,
    border: false,
    borderOpacity: 0.35,
  });
  assert.deepEqual(PLATFORM_BUTTON_DEFAULTS.card, {
    opacity: 0.35,
    blur: 12,
    border: true,
    borderOpacity: 0.25,
  });
});

/* -------------------------------------------------------------------------- */
/*  Explicit overrides                                                        */
/* -------------------------------------------------------------------------- */

test("explicit button fields override every solid surface default", () => {
  const result = resolve({
    accentColor: "#112233",
    bgColor: "#0A0A0D",
    buttonSurface: "solid",
    buttonColor: "#445566",
    buttonOpacity: 0.5,
    buttonBlur: 8,
    buttonBorder: true,
    buttonBorderColor: "#ff0000",
    buttonBorderOpacity: 0.6,
    buttonBorderWidth: 2,
  });
  assert.deepEqual(result, {
    surface: "solid",
    color: "#445566",
    opacity: 0.5,
    blur: 8,
    border: true,
    borderColor: "#FF0000",
    borderOpacity: 0.6,
    borderWidth: 2,
  });
});

test("explicit button fields override every card surface default", () => {
  const result = resolve({
    buttonSurface: "card",
    accentColor: "#112233",
    bgColor: "#0A0A0D",
    buttonColor: "#334455",
    buttonOpacity: 0.7,
    buttonBlur: 20,
    buttonBorder: true,
    buttonBorderColor: "#00ff00",
    buttonBorderOpacity: 0.5,
    buttonBorderWidth: 3,
  });
  assert.deepEqual(result, {
    surface: "card",
    color: "#334455",
    opacity: 0.7,
    blur: 20,
    border: true,
    borderColor: "#00FF00",
    borderOpacity: 0.5,
    borderWidth: 3,
  });
});

test("card surface color follows bgColor and buttonColor replaces it", () => {
  const withoutButtonColor = resolve({
    buttonSurface: "card",
    accentColor: "#112233",
    bgColor: "#202428",
  });
  assert.equal(withoutButtonColor.color, "#202428");

  const withButtonColor = resolve({
    buttonSurface: "card",
    accentColor: "#112233",
    bgColor: "#202428",
    buttonColor: "#AABBCC",
  });
  assert.equal(withButtonColor.color, "#AABBCC");
  assert.equal(withButtonColor.surface, "card");
});

test("buttonBorder false disables the default card border but keeps border width and color", () => {
  const result = resolve({
    buttonSurface: "card",
    bgColor: "#0A0A0D",
    buttonBorder: false,
  });
  assert.equal(result.border, false);
  assert.equal(result.borderWidth, 1);
  assert.equal(result.borderColor, "#FFFFFF");
  assert.equal(result.borderOpacity, 0.25);
});

test("buttonBorder true enables a border on the solid surface with solid border defaults", () => {
  const result = resolve({
    accentColor: "#112233",
    bgColor: "#0A0A0D",
    buttonBorder: true,
  });
  assert.equal(result.border, true);
  assert.equal(result.borderColor, "#FFFFFF");
  assert.equal(result.borderOpacity, 0.35);
  assert.equal(result.borderWidth, 1);
});

test("buttonBorderWidth 0 disables the border even when card border defaults to on", () => {
  const cardResult = resolve({
    buttonSurface: "card",
    bgColor: "#0A0A0D",
    buttonBorderWidth: 0,
  });
  assert.equal(cardResult.borderWidth, 0);
  assert.equal(cardResult.border, false);

  const explicitBorder = resolve({
    buttonSurface: "card",
    bgColor: "#0A0A0D",
    buttonBorder: true,
    buttonBorderWidth: 0,
  });
  assert.equal(explicitBorder.border, false);
  assert.equal(explicitBorder.borderWidth, 0);
});

/* -------------------------------------------------------------------------- */
/*  Clamping                                                                  */
/* -------------------------------------------------------------------------- */

test("numeric values clamp to their documented upper and lower bounds", () => {
  const high = resolve({
    accentColor: "#112233",
    buttonOpacity: 1.5,
    buttonBlur: 99,
    buttonBorder: true,
    buttonBorderOpacity: 2,
    buttonBorderWidth: 9,
  });
  assert.equal(high.opacity, 1);
  assert.equal(high.blur, 40);
  assert.equal(high.border, true);
  assert.equal(high.borderOpacity, 1);
  assert.equal(high.borderWidth, 4);

  const low = resolve({
    buttonSurface: "card",
    bgColor: "#0A0A0D",
    buttonOpacity: -0.5,
    buttonBlur: -3,
    buttonBorderOpacity: -1,
    buttonBorderWidth: -2,
  });
  assert.equal(low.opacity, 0);
  assert.equal(low.blur, 0);
  assert.equal(low.borderOpacity, 0);
  assert.equal(low.borderWidth, 0);
  assert.equal(low.border, false);
});

/* -------------------------------------------------------------------------- */
/*  Hex normalization and fallbacks                                           */
/* -------------------------------------------------------------------------- */

test("hex colors expand 3-digit values, uppercase 6-digit values and drop 8-digit alpha", () => {
  const result = resolve({
    accentColor: "#abc",
    buttonColor: "  #a1b2c3  ",
    buttonBorder: true,
    buttonBorderColor: "#0f0",
  });
  assert.equal(result.color, "#A1B2C3");
  assert.equal(result.borderColor, "#00FF00");

  const short = resolve({
    accentColor: "#112233",
    buttonColor: "#abc",
  });
  assert.equal(short.color, "#AABBCC");

  const withAlpha = resolve({
    accentColor: "#112233",
    buttonColor: "#44556680",
    buttonBorder: true,
    buttonBorderColor: "#778899cc",
  });
  assert.equal(withAlpha.color, "#445566");
  assert.equal(withAlpha.borderColor, "#778899");
});

test("buttonColor falls back to the surface base color when unset or blank", () => {
  const solid = resolve({ accentColor: "#112233", bgColor: "#0A0A0D", buttonColor: "   " });
  assert.equal(solid.color, "#112233");

  const card = resolve({
    buttonSurface: "card",
    accentColor: "#112233",
    bgColor: "#202428",
    buttonColor: "   ",
  });
  assert.equal(card.color, "#202428");
});

test("invalid button colors use the documented fallbacks", () => {
  const solid = resolve({
    accentColor: "#112233",
    bgColor: "#0A0A0D",
    buttonColor: "not-a-color",
    buttonBorder: true,
    buttonBorderColor: "#12",
  });
  assert.equal(solid.color, "#FFFFFF");
  assert.equal(solid.borderColor, "#FFFFFF");

  const card = resolve({
    buttonSurface: "card",
    accentColor: "#112233",
    bgColor: "#0A0A0D",
    buttonColor: "#12345",
    buttonBorderColor: "red",
  });
  assert.equal(card.color, "#0A0A0D");
  assert.equal(card.borderColor, "#FFFFFF");

  const noBase = resolve({ buttonSurface: "card", buttonColor: "oops" });
  assert.equal(noBase.color, "#0A0A0D");

  const noAccent = resolve({ buttonColor: "oops" });
  assert.equal(noAccent.color, "#FFFFFF");

  const shortBase = resolve({ buttonSurface: "card", bgColor: "#abc" });
  assert.equal(shortBase.color, "#AABBCC");

  const shortAccent = resolve({ accentColor: "#123" });
  assert.equal(shortAccent.color, "#112233");
});

/* -------------------------------------------------------------------------- */
/*  Color helpers                                                             */
/* -------------------------------------------------------------------------- */

test("colorWithAlpha returns rgba with 3-decimal alpha rounding", () => {
  assert.equal(colorWithAlpha("#FFFFFF", 0.35), "rgba(255, 255, 255, 0.35)");
  assert.equal(colorWithAlpha("#112233", 1), "rgba(17, 34, 51, 1)");
  assert.equal(colorWithAlpha("#112233", 0), "rgba(17, 34, 51, 0)");
  assert.equal(colorWithAlpha("#abc", 0.5), "rgba(170, 187, 204, 0.5)");
  assert.equal(colorWithAlpha("#000000", 0.12345), "rgba(0, 0, 0, 0.123)");
  assert.equal(colorWithAlpha("#000000", 0.1235), "rgba(0, 0, 0, 0.124)");
  assert.equal(colorWithAlpha("#000000", 2 / 3), "rgba(0, 0, 0, 0.667)");
});

test("colorWithAlpha clamps alpha and normalizes or falls back on the color", () => {
  assert.equal(colorWithAlpha("#112233", 2), "rgba(17, 34, 51, 1)");
  assert.equal(colorWithAlpha("#112233", -0.5), "rgba(17, 34, 51, 0)");
  assert.equal(colorWithAlpha("#44556680", 0.25), "rgba(68, 85, 102, 0.25)");
  assert.equal(colorWithAlpha(undefined, 0.5), "rgba(255, 255, 255, 0.5)");
  assert.equal(colorWithAlpha("not-a-color", 0.5), "rgba(255, 255, 255, 0.5)");
});

test("readableButtonTextColor picks black for light colors and white for dark colors", () => {
  for (const light of ["#FFFFFF", "#FFD700", "#fff", "#f0f0f0"]) {
    assert.equal(readableButtonTextColor(light), "#000000", `${light} should use dark text`);
  }
  for (const dark of ["#0A0A0D", "#112233", "#000", "#8B5CF6"]) {
    assert.equal(readableButtonTextColor(dark), "#FFFFFF", `${dark} should use light text`);
  }
  assert.equal(readableButtonTextColor(undefined), "#000000");
  assert.equal(readableButtonTextColor("not-a-color"), "#000000");
  assert.equal(readableButtonTextColor("#44556680"), "#FFFFFF");
});

test("blendHexColors composites translucent fills over the card background", () => {
  assert.equal(blendHexColors("#FFFFFF", "#0A0A0D", 1), "#FFFFFF");
  assert.equal(blendHexColors("#FFFFFF", "#0A0A0D", 0), "#0A0A0D");
  assert.equal(blendHexColors("#60A5FA", "#0A0A0D", 0.7), "#4676B3");
  assert.equal(blendHexColors("#abc", "#000", 0.5), "#555E66");
  // Text contrast follows the visible composite, not the raw opaque fill.
  assert.equal(readableButtonTextColor(blendHexColors("#FFFFFF", "#0A0A0D", 0.1)), "#FFFFFF");
  assert.equal(readableButtonTextColor(blendHexColors("#FFFFFF", "#0A0A0D", 1)), "#000000");
  assert.equal(blendHexColors("#FFFFFF", "#0A0A0D", 5), "#FFFFFF");
  assert.equal(blendHexColors("#FFFFFF", "#0A0A0D", -1), "#0A0A0D");
});

/* -------------------------------------------------------------------------- */
/*  Schema roundtrip                                                          */
/* -------------------------------------------------------------------------- */

test("profile schema roundtrip preserves all 8 platform card button fields", () => {
  const fields = {
    buttonSurface: "card",
    buttonColor: "#112233",
    buttonOpacity: 0.45,
    buttonBlur: 16,
    buttonBorder: true,
    buttonBorderColor: "#AABBCC",
    buttonBorderOpacity: 0.6,
    buttonBorderWidth: 2,
  };
  const parsed = parseProfileWithCard({
    enabled: true,
    handle: "builderman",
    buttonLabel: "Play",
    url: "https://www.roblox.com/users/1/profile",
    ...fields,
  });
  const saved = parsed.widgets.platformCards?.roblox;
  assert.ok(saved);
  assert.equal(saved.enabled, true);
  assert.equal(saved.handle, "builderman");
  assert.equal(saved.buttonLabel, "Play");
  for (const key of BUTTON_FIELDS) {
    assert.deepEqual(saved[key], fields[key], `${key} should survive the roundtrip`);
  }
  assert.equal("buttonSurface" in saved, true);

  // A second JSON roundtrip of the parsed config stays byte-for-byte stable.
  const reparsed = profileConfigSchema.parse(JSON.parse(JSON.stringify(parsed)));
  assert.deepEqual(reparsed.widgets.platformCards?.roblox, saved);

  const solidFields = { ...fields, buttonSurface: "solid", buttonBorder: false, buttonBorderWidth: 0 };
  const solidSaved = parseProfileWithCard({ enabled: true, handle: "builderman", ...solidFields })
    .widgets.platformCards?.roblox;
  assert.ok(solidSaved);
  assert.equal(solidSaved.buttonSurface, "solid");
  assert.equal(solidSaved.buttonBorder, false);
  assert.equal(solidSaved.buttonBorderWidth, 0);
});

test("profile schema does not inject the 8 button fields when they are unset", () => {
  const parsed = parseProfileWithCard({ enabled: true, handle: "builderman" });
  const saved = parsed.widgets.platformCards?.roblox;
  assert.ok(saved);
  assert.equal(saved.enabled, true);
  assert.equal(saved.handle, "builderman");
  assert.equal(saved.buttonLabel, "View Profile");
  for (const key of BUTTON_FIELDS) {
    assert.equal(key in saved, false, `${key} must stay absent when unset`);
  }
  // The parsed object contains none of the keys even after a JSON roundtrip.
  const reparsed = profileConfigSchema.parse(JSON.parse(JSON.stringify(parsed)));
  const reparsedCard = reparsed.widgets.platformCards?.roblox;
  assert.ok(reparsedCard);
  for (const key of BUTTON_FIELDS) {
    assert.equal(key in reparsedCard, false, `${key} must stay absent after reparse`);
  }
});

test("profile schema rejects invalid button surface and out-of-range button values", () => {
  const invalidCards: Record<string, unknown>[] = [
    { buttonSurface: "glass" },
    { buttonOpacity: 1.2 },
    { buttonOpacity: -0.1 },
    { buttonBlur: 41 },
    { buttonBorderOpacity: 1.1 },
    { buttonBorderWidth: 5 },
    { buttonColor: "x".repeat(33) },
  ];
  for (const invalid of invalidCards) {
    const config = structuredClone(DEFAULT_PROFILE_CONFIG);
    config.widgets.platformCards = {
      roblox: { enabled: true, handle: "builderman", ...invalid },
    } as unknown as PlatformCards;
    const result = profileConfigSchema.safeParse(JSON.parse(JSON.stringify(config)));
    assert.equal(result.success, false, `${JSON.stringify(invalid)} should be rejected`);
  }
});
