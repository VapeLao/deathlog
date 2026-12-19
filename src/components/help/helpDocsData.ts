export const DISCORD_INVITE_URL = "https://discord.gg/rJCVxDmkm";

export type DocCategory =
  | "Overview"
  | "Getting Started"
  | "Profile & Card Design"
  | "Links & Socials"
  | "Music & Audio"
  | "Widgets & Live Presence"
  | "Badges & Roles"
  | "Premium & Payments"
  | "Account, Security & Connections";

export interface DocFaqItem {
  q: string;
  a: string;
}

export interface DocSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  steps?: string[];
  image?: {
    src: string;
    caption: string;
  };
  table?: {
    headers: string[];
    rows: string[][];
  };
  callout?: {
    type: "tip" | "important" | "note";
    title: string;
    body: string;
  };
  faqs?: DocFaqItem[];
  showStaffShowcase?: boolean;
}

export interface DocPage {
  slug: string;
  title: string;
  category: DocCategory;
  readTime: string;
  description: string;
  sections: DocSection[];
}

export interface StaffRoleItem {
  id: string;
  role: string;
  badgeLabel: string;
  badgeIcon: string;
  iconKey: "crown" | "code" | "shield" | "badge";
  summary: string;
  responsibilities: string[];
}

export const STAFF_TEAM_ROLES: StaffRoleItem[] = [
  {
    id: "platform-lead",
    role: "Founder",
    badgeLabel: "Founder",
    badgeIcon: "/badges/founder.png",
    iconKey: "crown",
    summary:
      "Runs deathlog.lol day to day, sets the visual direction, handles creator partnerships, and posts official updates in the Discord server.",
    responsibilities: [
      "Roadmap decisions & visual standards",
      "Creator partnerships & seasonal events",
      "Official announcements & release notes",
    ],
  },
  {
    id: "lead-developer",
    role: "Developer",
    badgeLabel: "Developer",
    badgeIcon: "/badges/developer.webp",
    iconKey: "code",
    summary:
      "Builds and maintains the profile studio, the DEATHLOG Discord bot, audio playback, storage cleanup, and account security.",
    responsibilities: [
      "Studio editor, shaders & frontend performance",
      "Discord OAuth2, bot presence sync & API uptime",
      "Bug fixes, analytics & 6-digit auth flows",
    ],
  },
  {
    id: "community-staff",
    role: "Staff Team",
    badgeLabel: "Staff Team",
    badgeIcon: "/badges/staff.webp",
    iconKey: "shield",
    summary:
      "Handles Discord support tickets, walks members through audio or presence setup, and enforces community rules.",
    responsibilities: [
      "Live Discord tickets & profile setup help",
      "Purchase ticket assistance & order follow-ups",
      "Collecting bug reports & feature requests",
    ],
  },
  {
    id: "verification-team",
    role: "Verification Team",
    badgeLabel: "Verified",
    badgeIcon: "/badges/verified.svg",
    iconKey: "badge",
    summary:
      "Reviews 10k+ creator verification tickets, checks bio proof on external platforms, and assigns synced Verified roles.",
    responsibilities: [
      "Reviewing 10k+ TikTok, IG, YouTube & Twitch tickets",
      "Checking bio ownership & stopping impersonation",
      "Granting synced Discord Verified roles",
    ],
  },
];

export const DOC_PAGES: DocPage[] = [
  /* 0. OVERVIEW / CHANGELOG */
  {
    slug: "changelog",
    title: "Platform Changelog",
    category: "Overview",
    readTime: "4 min read",
    description:
      "What actually shipped recently on deathlog.lol: card presets, separate display/body fonts, playlist auto-import, widget styles, Device & Christmas badges, and 6-digit security.",
    sections: [
      {
        id: "recent-updates",
        heading: "Recent Platform Releases",
        paragraphs: [
          "This page tracks the features that are live right now across the studio, public profile renderer, and Discord bot. Everything listed below is already enabled for your account.",
        ],
        steps: [
          "Card Presets & Geometry: Added Glass, Transparent, Borderless, and Solid card presets with 0–100% opacity, 0–40px backdrop blur, 0–36px corner radius, and Banner Fade strength controls.",
          "71+ Built-In Fonts (Split Typography): You can now pick one font for your display name and a separate font for your body text, bio, links, and widgets so stylized headers stay readable.",
          "Music Studio & Playlist Auto-Import: Direct file uploads (MP3, WAV, OGG, M4A) with no external URL needed, plus automatic full-playlist import for YouTube (audio-only), Spotify, and SoundCloud across 4 player styles (Invisible, Volume-Only, Mini, Dock).",
          "Widgets Studio & Styles: Categorized Free and Premium widgets including Discord Live Presence (powered by DEATHLOG's own bot, no Lanyard), Spotify Now Playing, and Social Goal Tracker with Default, Minimal, and Anchor widget styles.",
          "Badges Upgrade: Added Device Badge (iPhone or Android, one active at a time), limited-time Christmas badge (Dec 23–31 only), bidirectional Discord role sync, Wrap vs Marquee layout, hover descriptions, drag-and-drop ordering, and Premium Icon Shimmer.",
          "Storage & Security: Set cloud media storage to 10 MB (Free) and 25 MB (Premium) with automatic space recovery on delete, added 6-digit email verification for changing/removing Google or Discord connections, and launched /status for live health checks.",
        ],
        image: {
          src: "/help-shots/studio-preview.png",
          caption: "Live deathlog.lol studio editor with frosted glass card preview and typography controls.",
        },
      },
      {
        id: "where-to-report-bugs",
        heading: "Spotted a Bug or Missing Feature?",
        paragraphs: [
          "Before opening a ticket, check /status to see if a service is already flagged as degraded. If everything is green and something still looks broken on your profile, open a ticket in the official Discord server with your username, browser/device, and a screenshot.",
        ],
      },
    ],
  },

  /* 1. GETTING STARTED */
  {
    slug: "introduction",
    title: "Account Signup, Email Verification & Custom Handle",
    category: "Getting Started",
    readTime: "6 min read",
    description:
      "Exact rules for registering an account, passing 6-digit email verification, Gmail dot/plus normalization, disposable email blocks, and claiming your deathlog.lol/<handle>.",
    sections: [
      {
        id: "what-is-deathlog",
        heading: "How deathlog.lol Works",
        paragraphs: [
          "deathlog.lol gives you a single public page at deathlog.lol/<username>. Every new profile starts stripped down — just your handle and avatar — so you only turn on the pieces you actually want: background video or image, frosted glass card, social links, background music, live Discord/Spotify widgets, custom cursors, shaders, and badges.",
          "You edit everything from the studio dashboard. Auto save is on by default and publishes changes live to your public page after a short pause; you can turn it off in Settings to keep edits in draft and hit Save & Publish when you want visitors to see the update.",
        ],
      },
      {
        id: "signup-methods",
        heading: "Creating Your Account (Step by Step)",
        steps: [
          "Type the handle you want into the claim bar on the home page, or go straight to /register.",
          "Pick how you want to sign up: Email + Password, Continue with Google, or Continue with Discord.",
          "If you register with email and password, use a real email address and a password that is at least 10 characters long.",
          "Check your inbox for the 6-digit verification code sent by deathlog.lol and type it into the verification screen to activate your account.",
          "Once verified, you land in /overview where you can connect Discord, upload your avatar, and start editing your page.",
        ],
        image: {
          src: "/help-shots/login-portal.png",
          caption: "Login and signup screen supporting email/password, Google OAuth, and Discord OAuth.",
        },
      },
      {
        id: "handle-rules",
        heading: "Username & Custom Handle Rules",
        paragraphs: [
          "Your handle is your public URL (for example, deathlog.lol/alex). Handles are claimed first-come, first-served and are case-insensitive, so Alex and alex point to the same profile.",
        ],
        table: {
          headers: ["Rule", "Requirement / Limit", "Notes"],
          rows: [
            ["Length", "2 to 32 characters", "Single-character handles are not available"],
            ["Allowed characters", "Letters (a–z), numbers (0–9), dots (.), underscores (_), hyphens (-)", "Spaces and special symbols like @ or / are rejected"],
            ["Case sensitivity", "Case-insensitive URL lookup", "Display casing is controlled separately via Display Name in /interface"],
            ["Reserved routes", "System paths are blocked", "Words like login, register, account, help, status, upgrades, terms, privacy cannot be claimed"],
          ],
        },
        callout: {
          type: "tip",
          title: "Display Name vs. Handle",
          body: "Your URL handle has to stick to letters, numbers, dots, underscores, and hyphens, but your Display Name in /interface can include spaces, symbols, and custom fonts without changing your URL.",
        },
      },
      {
        id: "email-verification-rules",
        heading: "Real Email Rules, 6-Digit Codes & Gmail Dot/Plus Handling",
        paragraphs: [
          "We enforce strict email validation at registration and whenever you update your email address. This stops handle hoarding, fake referral farming, and accounts getting permanently locked out when someone forgets their password.",
        ],
        bullets: [
          "No disposable or temporary emails: Known throwaway inbox domains (10-minute mail, temp mail relays, burner domains) are blocked automatically at signup.",
          "Gmail dot and plus rules: Gmail ignores dots before the @ and anything after a + sign. deathlog.lol normalizes Gmail addresses the same way — so j.doe@gmail.com, jdoe+1@gmail.com, and jdoe@gmail.com all count as the exact same email address. You cannot use dots or +aliases to create duplicate accounts or farm the 10 Friends referral badge.",
          "6-digit code expiry & cooldown: Each 6-digit code is single-use and expires quickly. If you didn't receive it, check Spam, Junk, and Promotions first, then wait for the 60-second resend cooldown before requesting a fresh code. Requesting a new code invalidates the older one.",
          "Supported providers: Gmail, Outlook/Hotmail, iCloud, Proton, Yahoo, or your own custom domain email all work normally.",
        ],
        faqs: [
          {
            q: "Why did it say my email is already registered when I added a +tag or dots in Gmail?",
            a: "Because Gmail delivers j.doe+alt@gmail.com to the same inbox as jdoe@gmail.com. We normalize Gmail addresses before checking uniqueness so one inbox equals one account.",
          },
          {
            q: "My 6-digit verification code says invalid even though I typed it right.",
            a: "Two common causes: you clicked Resend and typed the older email's code instead of the newest one, or the code expired while sitting in your inbox. Request one new code, wait 10–15 seconds, and use the latest 6 digits.",
          },
          {
            q: "Can I sign up with Google or Discord and add a password later?",
            a: "Yes. Go to /settings after signing in and set an account password. Doing this is strongly recommended before you ever unlink or swap an OAuth provider.",
          },
        ],
      },
    ],
  },
  {
    slug: "dashboard-tour",
    title: "Dashboard Tour, Studio Tabs & Publishing",
    category: "Getting Started",
    readTime: "4 min read",
    description:
      "Where every setting lives inside /overview, how draft editing works vs. Save & Publish, and how to check storage and referral progress.",
    sections: [
      {
        id: "account-overview",
        heading: "What Every Dashboard Tab Controls",
        paragraphs: [
          "After logging in, /overview is your home base. It shows your profile completion checklist, 10 Friends referral counter, cloud storage meter (out of 10 MB Free or 25 MB Premium), Discord connection status, and quick links to every studio tab.",
        ],
        image: {
          src: "/help-shots/account-dashboard.png",
          caption: "Inside /overview: completion checklist, referral tracker, storage usage, and studio navigation.",
        },
        table: {
          headers: ["Route", "Tab Name", "What You Configure Here"],
          rows: [
            ["/overview", "Overview", "Profile completion progress, 10 Friends referral link, storage bar, Discord status"],
            ["/interface", "Interface", "Profile identity (avatar, banner, display name, bio, layout, card style, avatar ring, view counter) + Colors, Glass & FX (card presets, opacity, blur, corner radius, 71+ fonts, shaders, image/video/gradient backgrounds, ambient particle FX, Click-to-Enter screen, custom cursors & mouse trails)"],
            ["/links", "Links & Socials", "Platform links, custom URLs, icon vs pill styles, monochrome mode, drag-and-drop ordering"],
            ["/music", "Music & Audio", "Direct MP3/WAV/OGG/M4A uploads, YouTube/Spotify/SoundCloud playlist auto-import, 4 player styles"],
            ["/widgets", "Widgets Studio", "Discord Live Presence, Spotify Now Playing, Social Goal Tracker, widget styles (Default/Minimal/Anchor)"],
            ["/badges", "Badges & Roles", "Official badges, Device Badge (iPhone/Android), Wrap/Marquee layout, drag order, hover text, custom badges"],
            ["/metadata", "Metadata & Favicon", "Browser tab title, typewriter tab animation, custom favicon, OpenGraph preview title & description"],
            ["/analytics", "Analytics", "Unique visitor counts, daily traffic, per-link outbound clicks, device & country breakdown"],
            ["/settings", "Settings & Security", "Google & Discord OAuth links, 6-digit email verification, password updates, active sessions"],
          ],
        },
      },
      {
        id: "draft-vs-live",
        heading: "Draft Mode vs. Save & Publish",
        paragraphs: [
          "Auto save is on by default: after a short pause your edits are saved and published live to deathlog.lol/<your-username> automatically. If you turn Auto save off in Settings, changes stay in draft until you explicitly publish them, so you can test a new layout, tweak card opacity, or swap fonts without showing a half-finished page to anyone clicking your link.",
        ],
        steps: [
          "Edit any setting in /interface, /links, /music, /widgets, or /badges.",
          "Check the live preview pane to verify text contrast, spacing, and mobile layout.",
          "With Auto save on, your public page updates after a short pause. With Auto save off, click Save & Publish in the top bar to push the updated version live to deathlog.lol/<your-username>.",
          "Open your public URL in an incognito tab if you want to verify exactly what a first-time visitor sees (including Click-to-Enter and audio behavior).",
        ],
        callout: {
          type: "note",
          title: "Unsaved Changes Reminder",
          body: "With Auto save off, if you close the browser tab before clicking Save & Publish, your live profile stays untouched on the last published version. With Auto save on, edits go live automatically, so turn it off in Settings when you want to stage changes before publishing.",
        },
      },
    ],
  },
  {
    slug: "discord-server-setup",
    title: "Discord OAuth & Server Join Requirement",
    category: "Getting Started",
    readTime: "4 min read",
    description:
      "How to link Discord via OAuth, why staying in the official server is required to keep your public profile active, and what happens if you leave.",
    sections: [
      {
        id: "connect-discord-steps",
        heading: "Connecting Your Discord Account",
        paragraphs: [
          "Connecting Discord does three things at once: it joins you to the official deathlog.lol Discord server, activates live Discord presence via DEATHLOG's own bot, and enables automatic bidirectional role-to-badge syncing.",
        ],
        steps: [
          "Go to Account Settings (/settings) and scroll to Connected Accounts.",
          "Click Connect Discord. You will be redirected to Discord's official OAuth screen.",
          "Approve the two required scopes: identify (reads your Discord ID, username, and avatar) and guilds.join (adds you to the official deathlog.lol server automatically).",
          "Once redirected back to /settings, your Discord handle will appear as Connected, and the DEATHLOG bot will start syncing your presence and roles within a few seconds.",
        ],
      },
      {
        id: "server-join-requirement",
        heading: "Why You Must Stay in the Official Discord Server",
        paragraphs: [
          "DEATHLOG does not use third-party relays like Lanyard. Our own bot runs inside the official deathlog.lol server (discord.gg/rJCVxDmkm) to read your real-time presence, verify your server boosts, and sync roles like Premium, Verified, and Donador.",
          "Because of this, staying in the official Discord server is required to keep your public profile active.",
        ],
        bullets: [
          "What happens if you leave the server: Your public page pauses automatically and shows a paused notice instead of your profile.",
          "Do you lose your settings or uploads? No. Every image, song, font, badge, and link stays saved in your account.",
          "How to restore your page: Rejoin discord.gg/rJCVxDmkm with the same connected Discord account. Your public profile reactivates automatically within a few seconds.",
          "Server limit warning: Discord caps standard accounts at 100 servers (200 with Nitro). If you are at your server limit, guilds.join will fail — leave one unused server and try connecting again.",
        ],
        callout: {
          type: "important",
          title: "Wrong Discord Account Logged In?",
          body: "Discord OAuth uses whichever Discord account is currently signed into discord.com in your browser, not necessarily your desktop app. Check the avatar on Discord's authorization screen before clicking Authorize.",
        },
      },
    ],
  },

  /* 2. PROFILE & CARD DESIGN */
  {
    slug: "card-presets-layouts",
    title: "Layouts, Card Presets, Opacity, Blur & Radius",
    category: "Profile & Card Design",
    readTime: "6 min read",
    description:
      "Full breakdown of structural layouts, the 4 card presets (Glass, Transparent, Borderless, Solid), 0–100% opacity, glass blur, corner radius (0–36px), and readability tips.",
    sections: [
      {
        id: "structural-layouts",
        heading: "Choosing a Structural Layout",
        paragraphs: [
          "In /interface, pick the layout skeleton that controls where your avatar, display name, badges, bio, and links sit inside the card. You can switch layouts anytime without losing your content.",
        ],
        table: {
          headers: ["Layout", "Structure", "Works Best For"],
          rows: [
            ["Classic Glass", "Centered avatar, header block, stacked bio & social row", "All-around profiles with a banner and 4–10 links"],
            ["Centered", "Tight vertical alignment with balanced whitespace", "Minimal pages with short bios and icon-only links"],
            ["Wide Split", "Two-column horizontal card (identity on left, widgets/links on right)", "Desktop-heavy profiles with multiple widgets or pill links"],
            ["Minimal", "Stripped-down spacing with compact metadata", "Typography-focused pages over clean backgrounds"],
            ["Compact", "Tighter vertical padding to fit everything above the fold", "Profiles with several widgets that shouldn't require scrolling"],
          ],
        },
      },
      {
        id: "card-presets",
        heading: "Card Presets: Glass, Transparent, Borderless & Solid",
        paragraphs: [
          "Open /interface to pick one of four card surface presets. Each preset sets a starting surface style that you can then push further with Opacity, Blur, and Corner Radius sliders.",
        ],
        table: {
          headers: ["Preset", "Surface & Border Behavior", "When to Use It"],
          rows: [
            ["Glass", "Translucent dark tint + frosted backdrop blur + crisp 1px edge rim", "Best default over photos, gradients, or looping videos"],
            ["Transparent", "Very low fill opacity with subtle edge framing so the backdrop shows through", "Dark or low-detail wallpapers where you want maximum background visibility"],
            ["Borderless", "Removes the outer border and card frame completely for a floating look", "Ultra-minimal pages with dark backgrounds and high-contrast white text"],
            ["Solid", "Opaque dark obsidian card surface with strong separation from the background", "Bright, busy, or high-motion video backgrounds where text would otherwise be hard to read"],
          ],
        },
        image: {
          src: "/help-shots/studio-preview.png",
          caption: "Comparing card presets, opacity, glass blur, and corner radius live in the studio.",
        },
      },
      {
        id: "opacity-blur-radius",
        heading: "Dialing In Opacity (0–100%), Blur & Corner Radius (0–36px)",
        steps: [
          "Card Opacity (0–100%): 0% makes the card background completely invisible (only your text, avatar, and links float over the wallpaper). 20–45% is the sweet spot for frosted glass. 85–100% gives you a solid, high-contrast card.",
          "Glass Blur (0–40px): Controls how strongly the background blurs behind the card. 12–24px gives a clean frosted look without turning the background into mud. Note: if Opacity is 100%, blur won't be visible through the card.",
          "Corner Radius (0–36px): Set 0px for sharp 90-degree corners, 12–18px for standard rounded cards, or 28–36px for soft pill-like corners.",
        ],
        bullets: [
          "Common mistake #1: Setting Opacity to 0% and Blur to 0px over a bright white video — your white bio text becomes unreadable. Either bump Opacity to 40%+ or switch to the Solid preset.",
          "Common mistake #2: Cranking Glass Blur to 40px on mobile with a heavy HD video + ambient particles — if your page feels sluggish on older phones, drop Blur to 16px and compress your background video.",
        ],
      },
    ],
  },
  {
    slug: "banners-and-backgrounds",
    title: "Banners, Fade Strength, Backgrounds & Ambient FX",
    category: "Profile & Card Design",
    readTime: "5 min read",
    description:
      "How to size banners cleanly, use Banner Fade to remove harsh edges, compress looping video backgrounds, and layer free ambient particle effects.",
    sections: [
      {
        id: "banners-and-fade",
        heading: "Profile Banners & Banner Fade Strength",
        paragraphs: [
          "Your profile banner sits across the top of your card inside /interface. Without fade, a bright banner can create a hard horizontal line right behind your avatar and display name. Banner Fade adds a smooth gradient mask along the bottom of the banner so it melts into your card background.",
        ],
        steps: [
          "Go to /interface and upload a banner image or animated GIF. Recommended size is 1200×360 px (roughly 10:3 aspect ratio).",
          "Toggle Banner Fade on and drag the Fade Strength slider until the bottom edge of the banner blends cleanly into the card.",
          "Check how your avatar border and display name look over the fade zone in the live preview before publishing.",
        ],
      },
      {
        id: "backgrounds-and-ambient",
        heading: "Backgrounds (Image, Video, Gradient) & Ambient FX",
        paragraphs: [
          "In /interface, you can set a solid color, gradient, static image/GIF, or a looping HD video behind your profile card. On top of that, you can enable one of the free hardware-accelerated ambient particle layers.",
        ],
        image: {
          src: "/help-shots/ambient-effects.png",
          caption: "Ambient FX selector in /interface: None, Particles, Stars, Snow, Rain, Sparkles, Embers, and Matrix Rain.",
        },
        table: {
          headers: ["Asset Type", "Accepted Formats", "Recommended Specs & Tips"],
          rows: [
            ["Avatar", "PNG, WEBP, GIF, JPG", "Square 1:1 (256×256 or 512×512 px). Keep GIFs under 2 MB so they load fast."],
            ["Profile Banner", "PNG, WEBP, GIF, JPG", "Wide 1200×360 px. Use WEBP when possible to save storage quota."],
            ["Background Image", "PNG, WEBP, GIF, JPG", "1920×1080 px landscape. Compress to WEBP (~200–500 KB) for instant load."],
            ["Background Video", "MP4, WEBM", "10–20 second clean loop, H.264 MP4 or VP9 WEBM, 720p–1080p, ideally 2–6 MB."],
          ],
        },
        callout: {
          type: "tip",
          title: "Save Storage Space on Video Backgrounds",
          body: "Free accounts have 10 MB total cloud storage and Premium accounts have 25 MB. A raw 1080p clip from a phone can easily be 15 MB on its own. Trim it to 8–12 seconds and compress it to 720p H.264 MP4 (around 2–4 MB) so it loops smoothly and leaves room for audio and banners.",
        },
      },
    ],
  },
  {
    slug: "custom-fonts",
    title: "71+ Fonts, Display vs. Body Typography & Username FX",
    category: "Profile & Card Design",
    readTime: "5 min read",
    description:
      "How to pair separate Display Name and Body fonts from the 71+ built-in catalog, plus configuring Username Effects and bio animations.",
    sections: [
      {
        id: "separate-display-and-body-fonts",
        heading: "Separate Display Name Font vs. Body Font",
        paragraphs: [
          "deathlog.lol includes 71+ built-in fonts that load automatically for visitors with zero external CSS or Google Fonts setup. More importantly, you do not have to force one font across the entire page: you can set your Display Name Font independently from your Body Font.",
          "Why this matters: gothic blackletter, brush, or heavy 8-bit pixel fonts look great on a short handle, but they become painful to read in a 3-line bio, timestamp, or widget label. Pairing a stylized Display Name font with a clean Body font fixes that immediately.",
        ],
        steps: [
          "Open /interface and find the Typography section.",
          "Pick your Display Name Font — this styles your main profile title/handle at the top of the card.",
          "Pick your Body Font — this controls your bio, link labels, widget text, and metadata.",
          "Check the live preview at normal desktop and mobile widths to make sure your display name doesn't clip or wrap awkwardly.",
        ],
        table: {
          headers: ["Font Family", "Category", "Best Role (Display vs. Body)"],
          rows: [
            ["Outfit / Inter", "Clean Modern Sans", "Best Body font for almost any profile; crisp at small sizes"],
            ["JetBrains Mono", "Technical Monospace", "Great Body or Display font for dev/terminal pages"],
            ["Chillax", "Soft Rounded Display", "Display Name — pairs well with Inter or Outfit body"],
            ["Unifraktur", "Gothic Blackletter", "Display Name only — pair with Inter or JetBrains Mono body"],
            ["Pixelify / Press Start", "8-Bit Retro Pixel", "Display Name or retro gaming headers (keep body clean for long bios)"],
            ["Orbitron", "Cyber Geometric", "Display Name for sci-fi, gaming, or HUD-style cards"],
            ["Array", "Dot-Matrix Display", "Display Name for hardware/CRT themes"],
            ["Werebeast", "Sharp Street Display", "Display Name over dark glass or solid cards"],
            ["Mansalva", "Handwritten Script", "Display Name or short 1-line personal bios"],
          ],
        },
      },
      {
        id: "username-effects",
        heading: "Username Effects & Bio Animations",
        paragraphs: [
          "Inside /interface, you can layer visual treatments directly onto your display name and bio text without writing CSS.",
        ],
        bullets: [
          "Username Effects: Add subtle monochrome glow, sparkle/shimmer overlays, gradient/contrast sheen, or animated emphasis to your display name so it stands out against your banner fade.",
          "Bio Animations: Switch between static bio text or typewriter/animated cycling lines (Premium unlocks advanced animated bio modes).",
          "Readability rule: Avoid stacking heavy glow + high-blur glass + a super thin script font at the same time — pick either a bold font with subtle glow or a clean font with crisp shadow.",
        ],
      },
    ],
  },
  {
    slug: "mouse-effects-shaders",
    title: "Mouse Effects, Custom Cursors, Shaders & Click-to-Enter",
    category: "Profile & Card Design",
    readTime: "6 min read",
    description:
      "Set up custom pointer files (.CUR/.PNG/.ICO/.WEBP), interactive mouse trails, real-time post-processing shaders, and the Click-to-Enter screen.",
    sections: [
      {
        id: "mouse-effects-cursors",
        heading: "Custom Cursors & Interactive Mouse Effects",
        paragraphs: [
          "Open /interface to change how the mouse pointer looks and reacts on desktop visitors' screens. You can pick from built-in precision cursor presets or upload your own static cursor file, then pair it with a mouse trail effect.",
        ],
        image: {
          src: "/help-shots/cursor-presets.png",
          caption: "Built-in cursor presets, custom upload slot, mouse trail options, and live hover test pad.",
        },
        bullets: [
          "Custom cursor file limits: Accepts .CUR, .PNG, .ICO, or .WEBP up to 64×64 px. Browsers silently ignore cursor images larger than 128×128 px (and some cap at 64×64 px), so stick to 32×32 px or 64×64 px with a transparent background.",
          "Mouse Effects: Combine your cursor with Click Ripple, Sparkle Trail, or Monochrome Glow. Effects run on a lightweight canvas layer and stay disabled on touch-only mobile screens so they don't get in the way of scrolling.",
          "Test pad: Use the built-in hover test pad right inside /interface before publishing to verify hotspot alignment.",
        ],
      },
      {
        id: "enter-curtain",
        heading: "Click-to-Enter Screen (Why It Matters for Audio)",
        paragraphs: [
          "Every modern browser (Chrome, Safari, Firefox, Edge, iOS Safari) blocks unmuted background audio and video sound until the user clicks or taps the page. If you have background music enabled and leave Click-to-Enter turned off, visitors will land on a silent page until they manually hunt for a play button.",
          "Turning on the Click-to-Enter screen solves that cleanly: the visitor taps once anywhere on the intro overlay, the curtain fades out, and your audio starts immediately at your chosen volume.",
        ],
        image: {
          src: "/help-shots/enter-curtain.png",
          caption: "Configuring the Click-to-Enter overlay headline, subtitle, blur, and backdrop opacity.",
        },
        steps: [
          "Open /interface and toggle Click-to-Enter (Entry Curtain) on.",
          "Set your main prompt text (for example: CLICK TO ENTER or [ tap anywhere ]).",
          "Optionally add a short subtitle, then dial in curtain backdrop blur and opacity.",
          "Save & Publish, then open your profile in a fresh tab to test the click transition and audio start.",
        ],
      },
      {
        id: "profile-shaders",
        heading: "Free Post-Processing Shaders",
        paragraphs: [
          "In /interface, you can apply a full-screen shader pass over your profile at no cost:",
        ],
        table: {
          headers: ["Shader", "Visual Effect", "Good Pairing"],
          rows: [
            ["None", "Clean unprocessed output", "Sharp photography and crisp UI"],
            ["Obsidian Smoke", "Slow-moving dark monochrome mist", "Minimal dark backgrounds without video"],
            ["CRT Scanlines", "Subtle horizontal retro monitor lines", "Pixelify / Array fonts & gaming profiles"],
            ["Chromatic Glitch", "Subtle RGB edge split / glitch pulse", "High-contrast dark cards and electronic music pages"],
          ],
        },
      },
    ],
  },

  /* 3. LINKS & SOCIALS */
  {
    slug: "social-links",
    title: "Social Links, Icon vs. Pill Styles, Monochrome Mode & Clicks",
    category: "Links & Socials",
    readTime: "5 min read",
    description:
      "Add unlimited social profiles and custom URLs, switch between icon rows and pill cards, use Monochrome Mode, and track every outbound click.",
    sections: [
      {
        id: "adding-socials",
        heading: "Adding, Ordering & Hiding Links",
        paragraphs: [
          "Open /links to attach all your platforms — Discord, Instagram, TikTok, YouTube, X (Twitter), Twitch, GitHub, Spotify, SoundCloud, Steam, Roblox, Cash App, Telegram, and any custom website URL.",
        ],
        steps: [
          "Go to /links and click Add Link.",
          "Pick a built-in platform (which automatically attaches the matching vector icon) or select Custom URL for your own site, portfolio, or store.",
          "Paste your full URL or handle. Make sure custom URLs start with https:// so browsers open them properly.",
          "Drag and drop links by their handle to change their order on your card.",
          "Need to hide a link temporarily without deleting its click history? Toggle visibility off instead of deleting it.",
          "Click Save & Publish to push the updated link list live.",
        ],
      },
      {
        id: "icon-vs-pill-and-monochrome",
        heading: "Icon Styles vs. Pill Styles & Monochrome Mode",
        paragraphs: [
          "How your links look depends on how many platforms you're sharing and how much context visitors need:",
        ],
        table: {
          headers: ["Style", "Layout", "Best Use Case"],
          rows: [
            ["Icon Row (Monochrome Glass)", "Compact row of square/circle glass buttons with white/zinc icons", "Best when linking 5–12+ platforms while keeping the page strictly monochrome"],
            ["Icon Row (Original Colors)", "Compact icons using each platform's official brand color", "When you want instant brand recognition at a glance"],
            ["Icon Row (Outlined / Minimal Glyph)", "Thin 1px outline or bare vector glyph with subtle hover lift", "Ultra-clean Borderless or Transparent card setups"],
            ["Pill Cards (With Labels)", "Full-width or multi-column glass bars showing icon + platform name/handle", "Best when you have 2–6 key links or custom URLs that need readable labels"],
          ],
        },
        bullets: [
          "Monochrome Mode: Forces all platform icons into matching white/zinc tones instead of clashing rainbow brand colors (green Spotify next to red YouTube next to purple Twitch). Hover tooltips still show the platform name.",
          "Custom Labels on Pills: When using Pill Cards, write short labels like 'Main IG', 'Portfolio', or 'Beat Store' instead of pasting raw URLs.",
        ],
      },
      {
        id: "click-tracking",
        heading: "Automatic Click Tracking & Analytics",
        paragraphs: [
          "Every outbound link on your profile is tracked automatically — you don't need UTM parameters or third-party link shorteners. Open /analytics to see total clicks and a per-link breakdown so you know which platforms visitors actually tap.",
        ],
        callout: {
          type: "tip",
          title: "Testing Your Own Links",
          body: "After publishing, click each link once from your public page to make sure there are no typos in handles or missing https:// prefixes.",
        },
      },
    ],
  },

  /* 4. MUSIC & AUDIO */
  {
    slug: "audio-uploads-modes",
    title: "Direct Audio Uploads, Player Styles & Autoplay Rules",
    category: "Music & Audio",
    readTime: "6 min read",
    description:
      "Upload MP3/WAV/OGG/M4A files directly (no manual URL required), compare all 4 player styles (Invisible, Volume-Only, Mini, Dock), and understand desktop vs. mobile autoplay.",
    sections: [
      {
        id: "direct-audio-upload",
        heading: "Uploading Audio Files Directly (No External URL Needed)",
        paragraphs: [
          "You don't need to host MP3s on Discord CDN or third-party file hosts (which expire links anyway). Open /music and upload audio files straight from your computer or phone into your deathlog.lol cloud storage.",
        ],
        steps: [
          "Open Music Player (/music) and stay on the Uploaded Tracks tab.",
          "Click Upload Audio and select an MP3, WAV, OGG, or M4A file from your device.",
          "Optionally edit the track title, artist name, and upload square cover art.",
          "Upload additional tracks if you want a multi-track queue visitors can skip through.",
          "Pick one of the 4 Player Styles, set your default starting volume (30–50% is much nicer for visitors than 100%), and click Save & Publish.",
        ],
        bullets: [
          "Storage quota: Uploaded audio counts toward your cloud storage limit (10 MB Free / 25 MB Premium). Deleting a track frees that exact storage space immediately.",
          "Best format for storage & speed: 192 kbps MP3 or M4A. A 3-minute WAV file can be 30+ MB and won't fit; the same track as a 192 kbps MP3 is ~4 MB and starts playing almost instantly.",
        ],
      },
      {
        id: "four-player-styles",
        heading: "All 4 Player Styles Explained",
        table: {
          headers: ["Player Style", "What Visitors See", "Available Controls", "Best Used When"],
          rows: [
            ["Invisible", "Nothing — zero player UI on screen", "None (plays in background after Click-to-Enter)", "You want pure ambience with zero UI clutter"],
            ["Volume-Only", "Single circular mute/unmute button in the corner", "One-click mute / unmute toggle", "You want minimal UI while still letting visitors silence audio fast"],
            ["Mini", "Compact floating pill in the corner", "Cover thumbnail, track title, mini equalizer & mute/skip", "Clean everyday setup that shows what song is playing"],
            ["Dock", "Full frosted-glass player bar/card", "Cover art, title/artist, play/pause, timeline scrubber, next/prev track, volume slider & equalizer", "Multi-track queues or music-focused profiles"],
          ],
        },
        callout: {
          type: "tip",
          title: "60fps Audio-Reactive Glow (Premium)",
          body: "Lifetime Premium unlocks real-time 60fps Audio-Reactive Glow for uploaded tracks — your card border and ambient shadow pulse with the live frequencies of the song.",
        },
      },
      {
        id: "autoplay-rules",
        heading: "Autoplay Rules on Desktop & Mobile (Read This If Music Isn't Starting)",
        paragraphs: [
          "Browser autoplay policies are enforced by Chrome, Safari, Firefox, and Edge — no website can bypass them silently. Understanding how they work saves a lot of confusion:",
        ],
        bullets: [
          "Desktop browsers (Chrome, Edge, Firefox, Safari): Unmuted audio is blocked until the visitor clicks or taps somewhere on the page. Turning on Click-to-Enter in /interface guarantees that the very first click unlocks audio immediately.",
          "Mobile browsers (iOS Safari & Android Chrome): Mobile OSes are even stricter. Audio will NEVER autoplay on page load without a direct user tap, and iOS ignores JavaScript volume sliders (hardware volume buttons control loudness on iPhone/iPad).",
          "Using Invisible style without Click-to-Enter: Avoid this combo. If the browser blocks autoplay and there is no Click-to-Enter curtain or visible play button, visitors have no way to start the track.",
          "Recommended combo: Always enable Click-to-Enter in /interface whenever you use background audio, and use Volume-Only, Mini, or Dock if you want visitors to be able to pause or mute anytime.",
        ],
      },
    ],
  },
  {
    slug: "playlist-auto-import",
    title: "YouTube, Spotify & SoundCloud Playlist Auto-Import",
    category: "Music & Audio",
    readTime: "4 min read",
    description:
      "Automatically import single tracks or full public playlists from YouTube (audio-only), Spotify, and SoundCloud without using any storage quota.",
    sections: [
      {
        id: "external-playlist-import",
        heading: "How Playlist Auto-Import Works",
        paragraphs: [
          "If you want a 20-song queue without spending a single megabyte of your 10 MB / 25 MB storage quota, switch your Music Player source to External Links. Paste a single song link or a full public playlist URL and DEATHLOG imports the queue automatically.",
        ],
        image: {
          src: "/help-shots/music-embeds.png",
          caption: "Importing a full YouTube, Spotify, or SoundCloud playlist and selecting a Player Style in /music.",
        },
        steps: [
          "Open /music and switch the source tab to External Links.",
          "Copy a public track or playlist link from YouTube, Spotify, or SoundCloud.",
          "Paste it into the Import Playlist input and click Import.",
          "Wait a moment while tracks populate into your queue, reorder or remove any tracks you don't want, pick your Player Style (Invisible, Volume-Only, Mini, or Dock), and click Save & Publish.",
        ],
        table: {
          headers: ["Platform", "How It Plays on Your Profile", "Requirements & Notes"],
          rows: [
            ["YouTube", "100% audio-only playback — no bulky YouTube video player box", "Playlist/video must be Public or Unlisted (not Private or embed-disabled)"],
            ["Spotify", "Compact monochrome-styled Spotify player", "Playlist must be set to Public in Spotify; full track length depends on visitor's Spotify browser login"],
            ["SoundCloud", "Compact monochrome-styled SoundCloud player", "Tracks must be public and allow external embedding"],
          ],
        },
        faqs: [
          {
            q: "Why did a YouTube playlist fail to import or skip some songs?",
            a: "Private playlists cannot be read, and individual YouTube videos where the uploader disabled 'Allow embedding' or restricted playback by region won't play inside external players. Switch the playlist to Public or Unlisted and test with another upload of the track.",
          },
          {
            q: "Do imported playlists count against my 10 MB / 25 MB storage limit?",
            a: "No. External links and imported playlists stream from YouTube, Spotify, or SoundCloud and use 0 MB of your DEATHLOG storage.",
          },
        ],
      },
    ],
  },

  /* 5. WIDGETS & LIVE PRESENCE */
  {
    slug: "discord-live-presence",
    title: "Discord Live Presence (Powered by DEATHLOG's Own Bot)",
    category: "Widgets & Live Presence",
    readTime: "5 min read",
    description:
      "Display live Discord status, avatar decorations, custom status, active games, and Spotify listening — powered directly by DEATHLOG's bot with zero Lanyard dependency.",
    sections: [
      {
        id: "bot-powered-presence",
        heading: "Direct DEATHLOG Bot Sync (No Lanyard Needed)",
        paragraphs: [
          "Other bio sites force you to join a separate Lanyard server and hope a third-party API stays online. deathlog.lol runs its own dedicated Discord bot directly connected to our backend. As long as your Discord account is linked in /settings and you are in the official deathlog.lol server, your live status updates automatically.",
        ],
        image: {
          src: "/help-shots/discord-widget.png",
          caption: "Discord Live Presence widget configuration inside the studio.",
        },
        steps: [
          "Connect Discord in /settings (which automatically adds you to discord.gg/rJCVxDmkm).",
          "Open Widgets Studio (/widgets) and enable Discord Live Presence.",
          "Choose your widget style (Default, Minimal, or Anchor) and toggle which details to show (custom status, active game, avatar decoration).",
          "In Discord Desktop or Mobile, go to User Settings → Activity Privacy and turn ON 'Share your detected activities with others' so games and Spotify show up.",
          "Click Save & Publish in the studio.",
        ],
        bullets: [
          "What syncs live: Online / Idle / Do Not Disturb / Offline indicator, Discord display name, avatar & animated avatar decoration, custom status text/emoji, active game with elapsed time, and Spotify track when connected in Discord.",
          "Invisible status: If you set your Discord status to Invisible, Discord hides your presence from all bots. Your widget will respect that and display Offline until you switch back to Online, Idle, or DND.",
          "No third-party setup: You do NOT need to join Lanyard or run any Discord bot commands.",
        ],
        faqs: [
          {
            q: "My Online dot works, but my game or Spotify track isn't showing.",
            a: "Check two things in Discord: (1) User Settings → Activity Privacy → enable 'Share your detected activities with others', and (2) for Spotify, go to Discord Settings → Connections → Spotify and enable 'Display Spotify as your status'.",
          },
          {
            q: "My widget is stuck on Offline even though I'm Online in Discord.",
            a: "Make sure you didn't leave the official deathlog.lol server (discord.gg/rJCVxDmkm) and that you aren't set to Invisible. Also check /status to confirm the Discord Bot is operational.",
          },
        ],
      },
    ],
  },
  {
    slug: "widgets-studio",
    title: "Spotify Now Playing, Social Goal Tracker, Styles & Plans",
    category: "Widgets & Live Presence",
    readTime: "6 min read",
    description:
      "Complete guide to the Widgets Studio: Spotify Now Playing, auto-synced Social Goal Tracker, Free vs. Premium widgets, and Default / Minimal / Anchor widget styles.",
    sections: [
      {
        id: "widget-styles",
        heading: "Widget Styles: Default, Minimal & Anchor",
        paragraphs: [
          "Every widget in /widgets can be styled to match the rest of your card. Instead of clunky mismatched embeds, pick one of three unified widget styles:",
        ],
        table: {
          headers: ["Widget Style", "Visual Footprint", "Best Paired With"],
          rows: [
            ["Default", "Full frosted-glass module with subtle 1px border, padding, and full details", "Glass or Solid card presets with 1–3 widgets"],
            ["Minimal", "Slimmer, lower-height layout with reduced chrome and tighter spacing", "Compact or Minimal layouts where you want less vertical scrolling"],
            ["Anchor", "Docked/anchored strip that attaches cleanly to the edge of your card flow", "Borderless or Transparent setups where floating boxes feel too heavy"],
          ],
        },
      },
      {
        id: "spotify-and-goal-tracker",
        heading: "Spotify Now Playing & Social Goal Tracker",
        paragraphs: [
          "Two of the most popular live blocks in /widgets are Spotify Now Playing and the Social Goal Tracker:",
        ],
        steps: [
          "Spotify Now Playing: Connects through your Discord Spotify status (via DEATHLOG's bot) to show the live track title, artist, album art, and moving progress bar while you listen. When nothing is playing, it stays clean or shows your idle state.",
          "Social Goal Tracker: Pick a supported platform (YouTube subscribers, TikTok followers, GitHub stars, Discord server members, or deathlog.lol profile views), enter your handle/ID and target goal (for example, 10,000), and the widget renders an animated progress bar that syncs your live count automatically.",
          "Drag widgets in /widgets to control their vertical order, pick Default, Minimal, or Anchor style, and click Save & Publish.",
        ],
      },
      {
        id: "free-vs-premium-widgets",
        heading: "Free vs. Premium Widgets Breakdown",
        table: {
          headers: ["Category", "Included Free", "Included with Lifetime Premium"],
          rows: [
            ["Social & Presence", "Discord Live Presence, Discord Server Invite Card", "Social Goal Tracker (live follower/sub/member sync), Custom Bio Quote"],
            ["Music", "Built-in Audio Player (all 4 modes + playlist auto-import)", "Spotify Live Now Playing, Last.fm Scrobbler, Audio Visualizer"],
            ["Gaming", "Standard Steam / Roblox social links", "Live Steam Card, Valorant Rank, Minecraft / NameMC, Roblox Profile"],
            ["Utility & Dev", "Minimal Clock", "GitHub Contribution Stats, Live Countdown Timer, YouTube & Twitch Live Cards"],
          ],
        },
        callout: {
          type: "note",
          title: "Goal Tracker Sync Cadence",
          body: "External follower/subscriber counts are cached briefly to respect third-party rate limits, so a brand-new follower may take a few minutes to reflect on your Social Goal Tracker bar.",
        },
      },
    ],
  },

  /* 6. BADGES & ROLES */
  {
    slug: "official-badges",
    title: "Official Badges, Device Badge, Christmas Badge & Role Sync",
    category: "Badges & Roles",
    readTime: "6 min read",
    description:
      "Every official badge on deathlog.lol — including the Device Badge (iPhone OR Android, one at a time), Dec 23–31 Christmas badge, 10 Friends referral, and bidirectional Discord role sync.",
    sections: [
      {
        id: "all-official-badges",
        heading: "Complete List of Official Badges",
        paragraphs: [
          "Official badges are verified directly by deathlog.lol and cannot be faked via custom uploads. Most official badges are tied directly to your roles inside the official Discord server.",
        ],
        table: {
          headers: ["Badge", "How to Unlock / Availability"],
          rows: [
            ["Early", "Awarded to early adopters who joined deathlog.lol during the early era"],
            ["Verified", "Free via Discord verification ticket for 10k+ creators, or available via /upgrades"],
            ["Premium", "Synced automatically when you own Lifetime Premium"],
            ["Donador", "Awarded to users who support deathlog.lol via /upgrades"],
            ["Server Booster", "Synced automatically for as long as you boost the official Discord server (discord.gg/rJCVxDmkm)"],
            ["10 Friends", "Unlocks automatically once 10 real, email-verified accounts sign up using your referral link"],
            ["Device Badge (iPhone / Android)", "Pick iPhone OR Android in /badges — only ONE device badge can be active at a time"],
            ["Christmas", "Seasonal limited badge — ONLY available to claim/unlock between December 23 and December 31"],
            ["Developer", "Official deathlog.lol engineering team"],
            ["Staff Team", "Official deathlog.lol support & moderation team"],
            ["Founder", "Official founder of deathlog.lol"],
          ],
        },
      },
      {
        id: "device-and-christmas-rules",
        heading: "Device Badge & Christmas Badge Rules",
        bullets: [
          "Device Badge (iPhone vs. Android): You can choose either the iPhone badge or the Android badge inside /badges, but NEVER both at the same time. Selecting Android automatically replaces iPhone (and vice versa). You can switch between them whenever you change phones.",
          "Christmas Badge (Dec 23–31 only): This is a strictly seasonal badge. It can only be claimed during the December 23–31 window each year. Outside those dates, it cannot be unlocked or requested via tickets.",
        ],
      },
      {
        id: "bidirectional-role-sync",
        heading: "Automatic Bidirectional Discord Role Sync",
        paragraphs: [
          "Your deathlog.lol profile and your roles in the official Discord server stay in sync in both directions automatically:",
        ],
        bullets: [
          "Discord → Profile: When you boost the official Discord server or receive a Verified / Staff / Developer role in Discord, the DEATHLOG bot detects it and unlocks the matching badge on your profile automatically.",
          "Profile → Discord: When you purchase Lifetime Premium, Verified, or Donador on the site, the bot automatically assigns the matching role to your connected Discord account in the server.",
          "If a boost expires: If you stop boosting the official server, Discord removes the Server Booster role and the bot automatically removes the Booster badge until you boost again.",
        ],
      },
      {
        id: "referral-system",
        heading: "Unlocking the 10 Friends Badge",
        steps: [
          "Open /overview (or /referrals) and copy your personal referral link.",
          "Send it to real friends. When someone registers through your link and completes 6-digit email verification, your counter ticks up (0/10 → 10/10).",
          "Disposable emails and Gmail dot/plus duplicates are blocked automatically and do not count toward your 10 Friends total.",
          "As soon as you hit 10/10 verified referrals, the 10 Friends badge unlocks on your profile automatically.",
        ],
      },
    ],
  },
  {
    slug: "customize-badges",
    title: "Customize Badges: Wrap vs. Marquee, Order, Hover & Custom",
    category: "Badges & Roles",
    readTime: "4 min read",
    description:
      "Arrange your badge row with drag-and-drop, switch between Wrap and Marquee layouts, edit hover descriptions, upload custom badges, and toggle Premium Icon Shimmer.",
    sections: [
      {
        id: "badge-customization",
        heading: "Controlling Your Badge Row in /badges",
        paragraphs: [
          "Once you have several official, device, or custom badges, open /badges to control how they sit on your profile card.",
        ],
        steps: [
          "Drag-and-Drop Ordering: Grab any badge in the list and drag it to set the exact left-to-right display order on your profile.",
          "Layout Mode — Wrap vs. Marquee: Use Wrap if you want badges to break neatly onto a second row once they fill the card width. Use Marquee if you have lots of badges and want them to glide in a single smooth horizontal ticker without making your header taller.",
          "Hover Descriptions: Hovering over any badge shows a tooltip pill. Official badges come with standard descriptions, and you can write your own hover description for every custom badge you add.",
          "Hide Without Losing: Toggle any badge off if you want a cleaner look on your public page — you keep ownership of the badge and can re-enable it anytime.",
          "Icon Shimmer (Premium): Lifetime Premium lets you turn on a subtle metallic shimmer sweep across your badge row.",
        ],
      },
      {
        id: "custom-badges",
        heading: "Creating Custom Badges",
        paragraphs: [
          "Want to show a crew logo, game icon, or personal emblem alongside your official badges? Upload a custom badge inside /badges.",
        ],
        bullets: [
          "Accepted formats: PNG, WEBP, or SVG with a transparent background.",
          "Recommended size: Square 64×64 px or 128×128 px. Avoid tiny unreadable text inside the icon because badges render at ~18–22 px on the card.",
          "Custom tooltip: Give it a short title and hover description so visitors know what it represents when they mouse over it.",
        ],
      },
    ],
  },
  {
    slug: "creator-verification",
    title: "10k+ Creator Verification & Official Staff Team",
    category: "Badges & Roles",
    readTime: "4 min read",
    description:
      "How creators with 10,000+ followers get the Verified badge for free via Discord ticket, plus how to identify official DEATHLOG staff.",
    sections: [
      {
        id: "ticket-steps",
        heading: "Free Verification for 10k+ Creators",
        paragraphs: [
          "If you have 10,000+ real followers or subscribers on TikTok, Instagram, YouTube, or Twitch, you do not need to buy verification — you can claim the Verified badge and synced Discord role for free.",
        ],
        steps: [
          "Temporarily add your deathlog.lol/<your-handle> link to the bio of your 10k+ social account. This is how our Verification Team confirms you actually own the channel.",
          "Make sure your Discord account is connected in /settings and you are inside the official server.",
          "Join discord.gg/rJCVxDmkm and open a Verification Ticket.",
          "Include your deathlog.lol handle and the direct link to your 10k+ profile in the ticket.",
          "Once reviewed and approved, your Verified role is assigned in Discord and syncs to your profile badge automatically. You can remove the bio link afterward if you want.",
        ],
      },
      {
        id: "staff-overview",
        heading: "Official DEATHLOG Staff Team",
        paragraphs: [
          "Every official team member has a bot-synced role inside discord.gg/rJCVxDmkm and a matching Founder, Developer, or Staff Team badge on their public deathlog.lol profile.",
        ],
        showStaffShowcase: true,
        callout: {
          type: "important",
          title: "How to Spot Impersonators",
          body: "Official DEATHLOG staff will NEVER DM you asking for your password, your 6-digit email verification code, or browser cookies. All verification, billing, and account support happens strictly inside official tickets in discord.gg/rJCVxDmkm.",
        },
      },
    ],
  },

  /* 7. PREMIUM & PAYMENTS */
  {
    slug: "premium-and-payments",
    title: "Lifetime Premium, Storage Limits & Payment Methods",
    category: "Premium & Payments",
    readTime: "6 min read",
    description:
      "Exact Free (10 MB) vs. Lifetime Premium (25 MB) comparison, plus step-by-step instructions for Cash App ($lightopx), Crypto (BTC/LTC/ETH/SOL), and Discord Purchase Tickets.",
    sections: [
      {
        id: "free-vs-premium",
        heading: "Free Plan vs. Lifetime Premium",
        paragraphs: [
          "Lifetime Premium is a one-time payment — currently $3.99 (regularly $6.99). There is no monthly subscription, no auto-renewal, and no recurring charge.",
        ],
        table: {
          headers: ["Feature", "Free Plan ($0)", "Lifetime Premium ($3.99 one-time)"],
          rows: [
            ["Cloud Media Storage", "10 MB total (avatars, banners, videos, audio)", "25 MB total with automatic cleanup on delete"],
            ["Card Design & Fonts", "All 4 presets, opacity, blur, radius, 71+ fonts, shaders, ambient FX", "Everything in Free + 60fps Audio-Reactive Glow & animated bio modes"],
            ["Custom Metadata & Favicon", "Standard page title", "Full Metadata Studio: custom favicon, browser tab title, typewriter tab animation & OpenGraph embeds"],
            ["Widgets Studio", "Discord Live Presence, Server Invite, Minimal Clock", "All Exclusive Widgets: Spotify Live Now Playing, Social Goal Tracker, Gaming & Dev cards"],
            ["Badges", "Official synced badges, Device Badge, Wrap/Marquee, drag ordering", "Everything in Free + Premium badge, synced Discord Premium role & Badge Icon Shimmer"],
          ],
        },
      },
      {
        id: "payment-methods",
        heading: "How to Pay: Cash App, Crypto & Discord Tickets",
        paragraphs: [
          "Head to /upgrades to choose Lifetime Premium or individual supporter/verified upgrades. Three payment methods are supported:",
        ],
        steps: [
          "Cash App ($lightopx): Select Cash App on /upgrades and send the exact amount to $lightopx. Follow the on-screen note/reference instructions carefully so your payment matches your account without delay.",
          "Cryptocurrency (BTC, LTC, ETH, SOL): Select Crypto on /upgrades, pick Bitcoin (BTC), Litecoin (LTC), Ethereum (ETH), or Solana (SOL), and send the exact displayed amount on the matching network. Confirmation happens automatically on-chain — SOL and LTC usually confirm in under a minute; BTC and ETH depend on current network mempool speed.",
          "Discord Purchase Ticket: Want to use another payment method, gift Premium to a friend, or check on a Cash App transfer? Open a Purchase Ticket inside discord.gg/rJCVxDmkm with your deathlog.lol username and receipt screenshot.",
        ],
        callout: {
          type: "important",
          title: "Double-Check Network & Cash App Tag",
          body: "For Cash App, only send to $lightopx. For Crypto, make sure you send on the exact native network shown on screen (e.g., native SOL for Solana, native LTC for Litecoin — do not send wrapped tokens on a different chain). Once confirmed, your 25 MB storage, Premium perks, and Discord role activate automatically.",
        },
        faqs: [
          {
            q: "Is Lifetime Premium really one-time?",
            a: "Yes. You pay once and keep Lifetime Premium on your account permanently.",
          },
          {
            q: "My crypto transaction confirmed on-chain — when do my perks show up?",
            a: "Activation is automatic as soon as the required network confirmations land. Refresh /overview or /upgrades. If it hasn't updated after 15 minutes, open a Purchase Ticket in discord.gg/rJCVxDmkm with your transaction hash (TXID).",
          },
          {
            q: "What happens if I hit my 10 MB or 25 MB storage limit?",
            a: "New uploads will tell you your storage is full. Delete old unused audio tracks, videos, or banners from the studio — deleted files free your quota immediately.",
          },
        ],
      },
    ],
  },
  {
    slug: "metadata-and-favicon",
    title: "Custom Metadata, Typewriter Tab Title & Favicon",
    category: "Premium & Payments",
    readTime: "4 min read",
    description:
      "Customize your browser tab title, animated typewriter tab text, custom favicon icon, and OpenGraph preview cards for Discord, X, and iMessage.",
    sections: [
      {
        id: "customizing-tab",
        heading: "Setting Up /metadata",
        paragraphs: [
          "Open /metadata (Lifetime Premium) to control how your link looks in two places: inside the visitor's browser tab, and inside rich link previews when someone pastes deathlog.lol/<username> into Discord, X, Telegram, or iMessage.",
        ],
        steps: [
          "Open Metadata (/metadata) in your dashboard.",
          "Set your Browser Tab Title (for example: @alex // deathlog). Optionally toggle Animated Typewriter Tab Title so the browser tab cycles letter by letter.",
          "Upload a square PNG, WEBP, or ICO file under Custom Favicon (64×64 px or 128×128 px works best).",
          "Fill in your Link Preview Title and Link Preview Description for Discord and X embeds.",
          "Click Save & Publish.",
        ],
        bullets: [
          "Browser favicon caching: Chrome and Safari cache favicons aggressively. After uploading a new favicon, hard-refresh your page with Ctrl + F5 (Windows) or Cmd + Shift + R (Mac), or test in an incognito window.",
          "Discord embed caching: Discord caches OpenGraph link previews for a few hours. If you just updated your preview title or description, pasting your link with a dummy query like ?v=2 forces Discord to fetch the fresh card.",
        ],
      },
    ],
  },

  /* 8. ACCOUNT, SECURITY & CONNECTIONS */
  {
    slug: "connections-and-recovery",
    title: "Google & Discord Connections, 6-Digit Security & Password Reset",
    category: "Account, Security & Connections",
    readTime: "5 min read",
    description:
      "How 6-digit email verification protects changing or unlinking Google and Discord, how to reset a forgotten password, and how to revoke active sessions.",
    sections: [
      {
        id: "changing-connections",
        heading: "Changing or Removing Google or Discord (6-Digit Verification)",
        paragraphs: [
          "To stop anyone with a stolen browser session from swapping your Discord or Google login out from under you, changing or disconnecting Google or Discord always requires a fresh 6-digit verification code sent to your account email.",
        ],
        steps: [
          "Open Account Settings (/settings) and scroll to Connected Accounts.",
          "Click Change or Disconnect next to Google or Discord.",
          "Click Send 6-Digit Code. A one-time code is emailed straight to your registered account address.",
          "Enter the 6-digit code before it expires to confirm the unlink or switch to a different account.",
        ],
        callout: {
          type: "important",
          title: "Set a Password Before Unlinking Your Only OAuth Provider",
          body: "If you originally signed up with Google or Discord and never created an account password, set a password (10+ characters) in /settings BEFORE disconnecting that OAuth account so you don't lock yourself out.",
        },
      },
      {
        id: "password-and-sessions",
        heading: "Password Reset & Managing Active Sessions",
        steps: [
          "Forgot your password? Click Forgot Password on /login and enter your registered email address.",
          "Type the 6-digit recovery code from your inbox and pick a new password (at least 10 characters).",
          "To sign out of an old phone or shared PC, open /settings and revoke active sessions.",
        ],
        bullets: [
          "Passwords are stored with salted cryptographic hashing (we can never see or send your plain-text password).",
          "Login sessions use HTTP-only SameSite cookies so client-side scripts cannot read your session token.",
        ],
      },
    ],
  },
  {
    slug: "analytics-and-troubleshooting",
    title: "View Counter Anti-Spam, /status & Full Troubleshooting FAQ",
    category: "Account, Security & Connections",
    readTime: "6 min read",
    description:
      "How unique-IP view deduplication works, checking real-time service health on /status, and step-by-step fixes for every common issue.",
    sections: [
      {
        id: "view-counter-anti-spam",
        heading: "View Counter Anti-Spam & Visitor Analytics",
        paragraphs: [
          "Every new profile starts at 0 views. Your view counter uses unique IP deduplication, which means spamming F5 / refresh on your own page (or running a basic reload script) will NOT inflate your public view count.",
          "Open /analytics to inspect daily traffic, per-link outbound clicks, device types, and a country-level map. If you prefer not to show a view count publicly, toggle the public view counter off in /interface — your private stats in /analytics will keep tracking normally.",
        ],
      },
      {
        id: "system-status",
        heading: "Checking Live Service Health on /status",
        paragraphs: [
          "If something feels slow or isn't syncing, check /status first. The status page monitors live uptime and latency across every core component: Web App, API, Database, Discord Bot, Email Delivery, and Media Storage.",
        ],
        bullets: [
          "Discord presence or role sync delayed? Check the Discord Bot row on /status.",
          "6-digit verification code taking longer than 30 seconds? Check Email Delivery on /status.",
          "Uploads failing or images slow? Check Media Storage on /status.",
        ],
      },
      {
        id: "common-fixes",
        heading: "Quick Diagnostic Table",
        table: {
          headers: ["Problem", "Likely Cause", "How to Fix It"],
          rows: [
            ["Music doesn't start automatically", "Browser blocks unmuted autoplay before first click/tap", "Enable Click-to-Enter in /interface"],
            ["Music won't play on iPhone", "iOS Safari requires a direct tap and ignores JS volume sliders", "Enable Click-to-Enter and check physical volume buttons + silent switch"],
            ["YouTube playlist skips tracks", "Videos are Private or have embedding disabled", "Set playlist to Public/Unlisted and replace embed-blocked videos"],
            ["New favicon doesn't show", "Browser cached the old tab icon", "Hard refresh with Ctrl + F5 (Cmd + Shift + R) or test in incognito"],
            ["Discord game or Spotify missing", "Discord Activity Privacy or Spotify status is off", "Turn on Share detected activities & Display Spotify as status in Discord"],
            ["Public page says paused", "Account left the official Discord server", "Rejoin discord.gg/rJCVxDmkm to restore automatically"],
            ["6-digit email code missing", "Spam/Promotions folder or cooldown active", "Check Spam/Promotions, wait 60s, and click Resend once"],
            ["Can't pick both iPhone & Android badges", "Device Badge is mutually exclusive by design", "Pick one active Device Badge at a time in /badges"],
            ["Christmas badge not showing", "Outside seasonal claim window", "Christmas badge is only available Dec 23–31"],
            ["Upload rejected as full", "Hit 10 MB (Free) or 25 MB (Premium) quota", "Delete old unused files or compress video/audio to MP4/MP3"],
          ],
        },
      },
    ],
  },
  {
    slug: "privacy-and-policies",
    title: "Anti-Fake Email Rules, Privacy & Platform Guidelines",
    category: "Account, Security & Connections",
    readTime: "3 min read",
    description:
      "Why disposable emails and Gmail aliases are restricted, how your account data is protected, and what content is not allowed on deathlog.lol.",
    sections: [
      {
        id: "anti-fake-email",
        heading: "Why Disposable Emails & Duplicate Aliases Are Blocked",
        paragraphs: [
          "Disposable inbox providers and Gmail dot/plus tricks are the #1 way bots hoard short usernames and farm referral badges. Blocking them keeps handles available for real users and makes sure you can always receive 6-digit recovery and security codes.",
        ],
        bullets: [
          "Throwaway/temp mail domains are rejected at registration and email update.",
          "Gmail addresses are normalized (dots ignored, +tags stripped) so one Gmail inbox maps to one account.",
          "Always use an email you actually control — if you lose access to both your email and OAuth accounts, recovery requires verifying ownership through a Discord support ticket.",
        ],
      },
      {
        id: "privacy-and-rules",
        heading: "Privacy & Content Guidelines",
        steps: [
          "No NSFW / 18+ explicit nudity, gore, malware, phishing links, IP grabbers, or impersonation of other users or official staff.",
          "No automated view/click botting or referral farming.",
          "You can hide your public view counter anytime in /interface while keeping private analytics in /analytics.",
          "Full legal documentation is always available at /terms, /privacy, and /dmca.",
        ],
      },
    ],
  },
];

export const SIDEBAR_GROUPS: {
  label: Exclude<DocCategory, "Overview">;
  iconKey:
    | "rocket"
    | "layers"
    | "link"
    | "music"
    | "radio"
    | "award"
    | "credit-card"
    | "shield";
  items: { slug: string; title: string }[];
}[] = [
  {
    label: "Getting Started",
    iconKey: "rocket",
    items: [
      { slug: "introduction", title: "Signup, Email & Handle" },
      { slug: "dashboard-tour", title: "Dashboard & Publishing" },
      { slug: "discord-server-setup", title: "Discord OAuth & Server" },
    ],
  },
  {
    label: "Profile & Card Design",
    iconKey: "layers",
    items: [
      { slug: "card-presets-layouts", title: "Layouts, Presets & Opacity" },
      { slug: "banners-and-backgrounds", title: "Banners, Fade & FX" },
      { slug: "custom-fonts", title: "71+ Fonts & Username FX" },
      { slug: "mouse-effects-shaders", title: "Cursors, Shaders & Enter" },
    ],
  },
  {
    label: "Links & Socials",
    iconKey: "link",
    items: [{ slug: "social-links", title: "Links, Pills & Monochrome" }],
  },
  {
    label: "Music & Audio",
    iconKey: "music",
    items: [
      { slug: "audio-uploads-modes", title: "Uploads, 4 Styles & Autoplay" },
      { slug: "playlist-auto-import", title: "Playlist Auto-Import" },
    ],
  },
  {
    label: "Widgets & Live Presence",
    iconKey: "radio",
    items: [
      { slug: "discord-live-presence", title: "Discord Live Presence" },
      { slug: "widgets-studio", title: "Spotify, Goals & Styles" },
    ],
  },
  {
    label: "Badges & Roles",
    iconKey: "award",
    items: [
      { slug: "official-badges", title: "Badges, Device & Role Sync" },
      { slug: "customize-badges", title: "Wrap, Marquee & Custom" },
      { slug: "creator-verification", title: "10k+ Verification & Staff" },
    ],
  },
  {
    label: "Premium & Payments",
    iconKey: "credit-card",
    items: [
      { slug: "premium-and-payments", title: "Premium, Storage & Pay" },
      { slug: "metadata-and-favicon", title: "Metadata & Favicon" },
    ],
  },
  {
    label: "Account, Security & Connections",
    iconKey: "shield",
    items: [
      { slug: "connections-and-recovery", title: "Connections & 6-Digit Auth" },
      { slug: "analytics-and-troubleshooting", title: "Anti-Spam, Status & Fixes" },
      { slug: "privacy-and-policies", title: "Email Rules & Policies" },
    ],
  },
];

export const FEATURED_VISUAL_GUIDES = [
  {
    slug: "card-presets-layouts",
    tag: "PROFILE & DESIGN",
    title: "Card Presets, Opacity & Blur",
    desc: "Compare Glass, Transparent, Borderless, and Solid presets with 0–100% opacity and 0–36px corner radius.",
    img: "/help-shots/studio-preview.png",
  },
  {
    slug: "dashboard-tour",
    tag: "GETTING STARTED",
    title: "Account Dashboard Tour",
    desc: "Where every studio tab lives, how draft vs. publish works, and tracking storage & referrals.",
    img: "/help-shots/account-dashboard.png",
  },
  {
    slug: "playlist-auto-import",
    tag: "MUSIC & AUDIO",
    title: "Playlist Auto-Import & 4 Modes",
    desc: "Auto-import YouTube (audio-only), Spotify, and SoundCloud playlists with Invisible, Volume-Only, Mini, or Dock.",
    img: "/help-shots/music-embeds.png",
  },
  {
    slug: "discord-live-presence",
    tag: "WIDGETS & PRESENCE",
    title: "Discord Live Presence",
    desc: "Powered directly by DEATHLOG's own Discord bot — no Lanyard needed.",
    img: "/help-shots/discord-widget.png",
  },
  {
    slug: "mouse-effects-shaders",
    tag: "PROFILE & DESIGN",
    title: "Click-to-Enter & Cursors",
    desc: "Fix browser autoplay cleanly and layer custom .CUR/.PNG cursors, trails, and shaders.",
    img: "/help-shots/enter-curtain.png",
  },
  {
    slug: "banners-and-backgrounds",
    tag: "BACKGROUNDS & FX",
    title: "Ambient FX & Banner Fade",
    desc: "Layer free Particles, Stars, Snow, Rain, Embers, or Matrix Rain over images and looping videos.",
    img: "/help-shots/ambient-effects.png",
  },
];
