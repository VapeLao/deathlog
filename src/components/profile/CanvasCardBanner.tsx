import type { ProfileConfig } from "@/lib/types";
import { isSafeMediaUrl } from "@/lib/types";
import { hexToRgbTriplet } from "@/lib/container-style";

/** Banner layer behind the independently positioned elements of a custom card. */
export function CanvasCardBanner({ profile, cardColor }: { profile: ProfileConfig["profile"]; cardColor: string }) {
  if (!profile.bannerUrl || !isSafeMediaUrl(profile.bannerUrl)) return null;
  const blur = profile.bannerBlur ?? 0;
  return <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden" style={{ height: `${profile.bannerHeight ?? 120}px`, maxHeight: "100%", borderTopLeftRadius: "inherit", borderTopRightRadius: "inherit" }}>
    <img src={profile.bannerUrl} alt="" className="h-full w-full object-cover" style={{ opacity: (profile.bannerOpacity ?? 100) / 100, filter: blur > 0 ? `blur(${blur}px)` : undefined, transform: blur > 0 ? "scale(1.06)" : undefined }} />
    {(profile.bannerFade ?? true) && <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 15%, rgba(${hexToRgbTriplet(cardColor)}, ${((profile.bannerFadeStrength ?? 92) / 100).toFixed(2)}) 100%)` }} />}
  </div>;
}
