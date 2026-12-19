import { designPresentationSchema, type DesignPresentation, type ProfileConfig } from "./types";
import { buildDefaultCustomCanvas, resolveCustomCanvas } from "./custom-canvas";

type Canvas = NonNullable<ProfileConfig["customCanvas"]>;
type DesignId = NonNullable<Canvas["designId"]>;

export function activeCardDesign(profile: ProfileConfig): DesignId {
  return profile.customCanvas?.enabled ? "custom" : profile.appearance.layout;
}

// Assign every field, including optional fields absent from a saved design.
function applyFields<T extends object>(current: T, saved: Partial<T>, keys: readonly string[]): T {
  const next = { ...current };
  for (const key of keys as (keyof T)[]) next[key] = saved[key] as T[keyof T];
  return next;
}

function applyPresentation(profile: ProfileConfig, design: DesignId, presentation: DesignPresentation): ProfileConfig {
  const { shape } = designPresentationSchema;
  return {
    ...profile,
    appearance: { ...presentation.appearance, layout: design === "custom" ? presentation.appearance.layout : design },
    background: presentation.background,
    intro: presentation.intro,
    profile: applyFields(profile.profile, presentation.profile, Object.keys(shape.profile.shape)),
    music: applyFields(profile.music, presentation.music, Object.keys(shape.music.shape)),
    discord: applyFields(profile.discord, presentation.discord, Object.keys(shape.discord.shape)),
    widgets: presentation.widgets,
  };
}

export function switchCardDesign(profile: ProfileConfig, design: DesignId): ProfileConfig {
  const previous = activeCardDesign(profile);
  if (previous === design) return profile;
  const current = designPresentationSchema.parse(profile);
  const baseline = profile.designBaseline ?? current;
  const presentations = { ...profile.designPresentations, [previous]: current };
  return {
    ...applyPresentation(profile, design, presentations[design] ?? baseline),
    designBaseline: baseline,
    designPresentations: presentations,
    customCanvas: { ...resolveCustomCanvas(profile), enabled: design === "custom", designId: design },
  };
}

function omitDesign<T>(entries: Record<string, T> | undefined, design: DesignId) {
  if (!entries) return undefined;
  const next = { ...entries };
  delete next[design];
  return next;
}

export function resetCardDesign(profile: ProfileConfig, defaults: ProfileConfig): ProfileConfig {
  const design = activeCardDesign(profile);
  const baseline = profile.designBaseline ?? designPresentationSchema.parse(profile);
  const presentation = designPresentationSchema.parse(defaults);
  const next = applyPresentation(profile, design, {
    ...presentation,
    // Keep existing elements and media sources available after a layout reset.
    profile: {
      ...presentation.profile,
      displayName: profile.profile.displayName,
      bio: profile.profile.bio,
      avatarUrl: profile.profile.avatarUrl,
      bannerUrl: profile.profile.bannerUrl,
    },
    music: { ...presentation.music, showPlayer: profile.music.showPlayer },
    discord: baseline.discord,
    widgets: baseline.widgets,
  });
  const canvas = resolveCustomCanvas(profile);
  const geometry = design === "custom" ? buildDefaultCustomCanvas(next) : canvas;
  return {
    ...next,
    designBaseline: baseline,
    designPresentations: omitDesign(profile.designPresentations, design),
    customCanvas: {
      ...geometry,
      enabled: design === "custom",
      designId: design,
      presetOffsets: omitDesign(canvas.presetOffsets, design),
      presetMobileOffsets: omitDesign(canvas.presetMobileOffsets, design),
      presetLinksSeparated: omitDesign(canvas.presetLinksSeparated, design),
    },
  };
}
