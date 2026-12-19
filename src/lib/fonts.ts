export type FontCategory =
  | "Sans"
  | "Display"
  | "Gothic"
  | "Serif"
  | "Mono"
  | "Script"
  | "Cyber"
  | "Pixel";

export interface ProfileFontOption {
  id: ProfileFontId;
  label: string;
  category: FontCategory;
  css: string;
  /** Google Fonts CSS2 family parameter (omitted for locally hosted / next/font fonts) */
  googleFamily?: string;
}

export const PROFILE_FONT_IDS = [
  "outfit",
  "chillax",
  "plus-jakarta",
  "space-grotesk",
  "inter",
  "syne",
  "jetbrains",
  "unifraktur",
  "pixelify",
  "orbitron",
  "array",
  "werebeast",
  "japanese",
  "mansalva",
  // Sans & Modern
  "sora",
  "manrope",
  "dm-sans",
  "poppins",
  "montserrat",
  "raleway",
  "rubik",
  "urbanist",
  "figtree",
  "lexend",
  "archivo",
  "bricolage",
  // Display & Editorial
  "bebas-neue",
  "oswald",
  "anton",
  "abril-fatface",
  "righteous",
  "bungee",
  "monoton",
  "syncopate",
  // Gothic & Dark
  "pirata-one",
  "grenze-gotisch",
  "almendra-display",
  "nosifer",
  "creepster",
  "metal-mania",
  "new-rocker",
  "germania-one",
  // Serif & Luxury
  "playfair-display",
  "cinzel",
  "cormorant-garamond",
  "bodoni-moda",
  "instrument-serif",
  "dm-serif-display",
  "libre-baskerville",
  // Mono & Terminal
  "fira-code",
  "space-mono",
  "ibm-plex-mono",
  "vt323",
  "share-tech-mono",
  "major-mono",
  // Script & Handwritten
  "caveat",
  "permanent-marker",
  "rock-salt",
  "shadows-into-light",
  "great-vibes",
  "sacramento",
  "indie-flower",
  // Cyber & Pixel
  "chakra-petch",
  "michroma",
  "audiowide",
  "russo-one",
  "black-ops-one",
  "rubik-glitch",
  "tektur",
  "press-start-2p",
  "silkscreen",
] as const;

export type ProfileFontId = (typeof PROFILE_FONT_IDS)[number];

export const PROFILE_FONTS: readonly ProfileFontOption[] = [
  // Core & Existing 14
  { id: "outfit", label: "Outfit", category: "Sans", css: "var(--font-outfit), 'Outfit', sans-serif" },
  { id: "chillax", label: "Chillax", category: "Sans", css: "'Chillax', var(--font-outfit), sans-serif" },
  { id: "plus-jakarta", label: "Plus Jakarta Sans", category: "Sans", css: "var(--font-plus-jakarta), 'Plus Jakarta Sans', sans-serif" },
  { id: "space-grotesk", label: "Space Grotesk", category: "Sans", css: "var(--font-space-grotesk), 'Space Grotesk', sans-serif" },
  { id: "inter", label: "Inter", category: "Sans", css: "var(--font-inter-next), 'Inter', sans-serif" },
  { id: "syne", label: "Syne", category: "Display", css: "var(--font-syne), 'Syne', sans-serif" },
  { id: "jetbrains", label: "JetBrains Mono", category: "Mono", css: "var(--font-jetbrains), 'JetBrains Mono', monospace" },
  { id: "unifraktur", label: "Unifraktur", category: "Gothic", css: "'UnifrakturMaguntia', Georgia, serif", googleFamily: "UnifrakturMaguntia" },
  { id: "pixelify", label: "Pixelify Sans", category: "Pixel", css: "'PixelifySans', 'Pixelify Sans', monospace", googleFamily: "Pixelify+Sans:wght@400;600;700" },
  { id: "orbitron", label: "Orbitron", category: "Cyber", css: "'OrbitronDisplay', 'Orbitron', sans-serif", googleFamily: "Orbitron:wght@400;600;700" },
  { id: "array", label: "Array", category: "Pixel", css: "'ArrayDisplay', monospace" },
  { id: "werebeast", label: "Werebeast", category: "Gothic", css: "'Werebeast', sans-serif" },
  { id: "japanese", label: "Japanese Brush", category: "Display", css: "'JapaneseDisplay', sans-serif" },
  { id: "mansalva", label: "Mansalva", category: "Script", css: "'MansalvaScript', 'Mansalva', cursive", googleFamily: "Mansalva" },

  // Sans & Modern (12)
  { id: "sora", label: "Sora", category: "Sans", css: "'Sora', sans-serif", googleFamily: "Sora:wght@400;600;700" },
  { id: "manrope", label: "Manrope", category: "Sans", css: "'Manrope', sans-serif", googleFamily: "Manrope:wght@400;600;700" },
  { id: "dm-sans", label: "DM Sans", category: "Sans", css: "'DM Sans', sans-serif", googleFamily: "DM+Sans:wght@400;600;700" },
  { id: "poppins", label: "Poppins", category: "Sans", css: "'Poppins', sans-serif", googleFamily: "Poppins:wght@400;600;700" },
  { id: "montserrat", label: "Montserrat", category: "Sans", css: "'Montserrat', sans-serif", googleFamily: "Montserrat:wght@400;600;700" },
  { id: "raleway", label: "Raleway", category: "Sans", css: "'Raleway', sans-serif", googleFamily: "Raleway:wght@400;600;700" },
  { id: "rubik", label: "Rubik", category: "Sans", css: "'Rubik', sans-serif", googleFamily: "Rubik:wght@400;600;700" },
  { id: "urbanist", label: "Urbanist", category: "Sans", css: "'Urbanist', sans-serif", googleFamily: "Urbanist:wght@400;600;700" },
  { id: "figtree", label: "Figtree", category: "Sans", css: "'Figtree', sans-serif", googleFamily: "Figtree:wght@400;600;700" },
  { id: "lexend", label: "Lexend", category: "Sans", css: "'Lexend', sans-serif", googleFamily: "Lexend:wght@400;600;700" },
  { id: "archivo", label: "Archivo", category: "Sans", css: "'Archivo', sans-serif", googleFamily: "Archivo:wght@400;600;700" },
  { id: "bricolage", label: "Bricolage Grotesque", category: "Sans", css: "'Bricolage Grotesque', sans-serif", googleFamily: "Bricolage+Grotesque:wght@400;600;700" },

  // Display & Editorial (8)
  { id: "bebas-neue", label: "Bebas Neue", category: "Display", css: "'Bebas Neue', sans-serif", googleFamily: "Bebas+Neue" },
  { id: "oswald", label: "Oswald", category: "Display", css: "'Oswald', sans-serif", googleFamily: "Oswald:wght@400;600;700" },
  { id: "anton", label: "Anton", category: "Display", css: "'Anton', sans-serif", googleFamily: "Anton" },
  { id: "abril-fatface", label: "Abril Fatface", category: "Display", css: "'Abril Fatface', serif", googleFamily: "Abril+Fatface" },
  { id: "righteous", label: "Righteous", category: "Display", css: "'Righteous', sans-serif", googleFamily: "Righteous" },
  { id: "bungee", label: "Bungee", category: "Display", css: "'Bungee', sans-serif", googleFamily: "Bungee" },
  { id: "monoton", label: "Monoton", category: "Display", css: "'Monoton', cursive", googleFamily: "Monoton" },
  { id: "syncopate", label: "Syncopate", category: "Display", css: "'Syncopate', sans-serif", googleFamily: "Syncopate:wght@400;700" },

  // Gothic & Dark (8)
  { id: "pirata-one", label: "Pirata One", category: "Gothic", css: "'Pirata One', serif", googleFamily: "Pirata+One" },
  { id: "grenze-gotisch", label: "Grenze Gotisch", category: "Gothic", css: "'Grenze Gotisch', serif", googleFamily: "Grenze+Gotisch:wght@400;700" },
  { id: "almendra-display", label: "Almendra Display", category: "Gothic", css: "'Almendra Display', serif", googleFamily: "Almendra+Display" },
  { id: "nosifer", label: "Nosifer", category: "Gothic", css: "'Nosifer', cursive", googleFamily: "Nosifer" },
  { id: "creepster", label: "Creepster", category: "Gothic", css: "'Creepster', cursive", googleFamily: "Creepster" },
  { id: "metal-mania", label: "Metal Mania", category: "Gothic", css: "'Metal Mania', cursive", googleFamily: "Metal+Mania" },
  { id: "new-rocker", label: "New Rocker", category: "Gothic", css: "'New Rocker', cursive", googleFamily: "New+Rocker" },
  { id: "germania-one", label: "Germania One", category: "Gothic", css: "'Germania One', serif", googleFamily: "Germania+One" },

  // Serif & Luxury (7)
  { id: "playfair-display", label: "Playfair Display", category: "Serif", css: "'Playfair Display', serif", googleFamily: "Playfair+Display:wght@400;600;700" },
  { id: "cinzel", label: "Cinzel", category: "Serif", css: "'Cinzel', serif", googleFamily: "Cinzel:wght@400;600;700" },
  { id: "cormorant-garamond", label: "Cormorant Garamond", category: "Serif", css: "'Cormorant Garamond', serif", googleFamily: "Cormorant+Garamond:wght@400;600;700" },
  { id: "bodoni-moda", label: "Bodoni Moda", category: "Serif", css: "'Bodoni Moda', serif", googleFamily: "Bodoni+Moda:wght@400;600;700" },
  { id: "instrument-serif", label: "Instrument Serif", category: "Serif", css: "'Instrument Serif', serif", googleFamily: "Instrument+Serif" },
  { id: "dm-serif-display", label: "DM Serif Display", category: "Serif", css: "'DM Serif Display', serif", googleFamily: "DM+Serif+Display" },
  { id: "libre-baskerville", label: "Libre Baskerville", category: "Serif", css: "'Libre Baskerville', serif", googleFamily: "Libre+Baskerville:wght@400;700" },

  // Mono & Terminal (6)
  { id: "fira-code", label: "Fira Code", category: "Mono", css: "'Fira Code', monospace", googleFamily: "Fira+Code:wght@400;600;700" },
  { id: "space-mono", label: "Space Mono", category: "Mono", css: "'Space Mono', monospace", googleFamily: "Space+Mono:wght@400;700" },
  { id: "ibm-plex-mono", label: "IBM Plex Mono", category: "Mono", css: "'IBM Plex Mono', monospace", googleFamily: "IBM+Plex+Mono:wght@400;600;700" },
  { id: "vt323", label: "VT323", category: "Mono", css: "'VT323', monospace", googleFamily: "VT323" },
  { id: "share-tech-mono", label: "Share Tech Mono", category: "Mono", css: "'Share Tech Mono', monospace", googleFamily: "Share+Tech+Mono" },
  { id: "major-mono", label: "Major Mono Display", category: "Mono", css: "'Major Mono Display', monospace", googleFamily: "Major+Mono+Display" },

  // Script & Handwritten (7)
  { id: "caveat", label: "Caveat", category: "Script", css: "'Caveat', cursive", googleFamily: "Caveat:wght@500;700" },
  { id: "permanent-marker", label: "Permanent Marker", category: "Script", css: "'Permanent Marker', cursive", googleFamily: "Permanent+Marker" },
  { id: "rock-salt", label: "Rock Salt", category: "Script", css: "'Rock Salt', cursive", googleFamily: "Rock+Salt" },
  { id: "shadows-into-light", label: "Shadows Into Light", category: "Script", css: "'Shadows Into Light', cursive", googleFamily: "Shadows+Into+Light" },
  { id: "great-vibes", label: "Great Vibes", category: "Script", css: "'Great Vibes', cursive", googleFamily: "Great+Vibes" },
  { id: "sacramento", label: "Sacramento", category: "Script", css: "'Sacramento', cursive", googleFamily: "Sacramento" },
  { id: "indie-flower", label: "Indie Flower", category: "Script", css: "'Indie Flower', cursive", googleFamily: "Indie+Flower" },

  // Cyber & Pixel (9)
  { id: "chakra-petch", label: "Chakra Petch", category: "Cyber", css: "'Chakra Petch', sans-serif", googleFamily: "Chakra+Petch:wght@400;600;700" },
  { id: "michroma", label: "Michroma", category: "Cyber", css: "'Michroma', sans-serif", googleFamily: "Michroma" },
  { id: "audiowide", label: "Audiowide", category: "Cyber", css: "'Audiowide', sans-serif", googleFamily: "Audiowide" },
  { id: "russo-one", label: "Russo One", category: "Cyber", css: "'Russo One', sans-serif", googleFamily: "Russo+One" },
  { id: "black-ops-one", label: "Black Ops One", category: "Cyber", css: "'Black Ops One', cursive", googleFamily: "Black+Ops+One" },
  { id: "rubik-glitch", label: "Rubik Glitch", category: "Cyber", css: "'Rubik Glitch', cursive", googleFamily: "Rubik+Glitch" },
  { id: "tektur", label: "Tektur", category: "Cyber", css: "'Tektur', sans-serif", googleFamily: "Tektur:wght@400;600;700" },
  { id: "press-start-2p", label: "Press Start 2P", category: "Pixel", css: "'Press Start 2P', monospace", googleFamily: "Press+Start+2P" },
  { id: "silkscreen", label: "Silkscreen", category: "Pixel", css: "'Silkscreen', monospace", googleFamily: "Silkscreen:wght@400;700" },
];

export const FONT_CATEGORIES: readonly FontCategory[] = [
  "Sans",
  "Display",
  "Gothic",
  "Serif",
  "Mono",
  "Script",
  "Cyber",
  "Pixel",
];

const FONT_BY_ID = new Map<string, ProfileFontOption>(
  PROFILE_FONTS.map((f) => [f.id, f])
);

export function getProfileFont(id: string | undefined | null): ProfileFontOption {
  return (id && FONT_BY_ID.get(id)) || PROFILE_FONTS[0];
}

export function getProfileFontCss(id: string | undefined | null): string {
  return getProfileFont(id).css;
}

export function getGoogleFontHref(fontIds: readonly string[]): string | null {
  const families = Array.from(
    new Set(
      fontIds
        .map((id) => FONT_BY_ID.get(id)?.googleFamily)
        .filter((f): f is string => Boolean(f))
    )
  );
  if (families.length === 0) return null;
  return `https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join("&")}&display=swap`;
}
