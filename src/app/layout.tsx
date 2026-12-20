import type { Metadata } from "next";
import {
  Inter,
  JetBrains_Mono,
  Outfit,
  Plus_Jakarta_Sans,
  Space_Grotesk,
  Syne,
} from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-outfit",
  display: "swap",
});
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter-next",
  display: "swap",
});
const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "deathlog.lol",
  description: "Personal digital identity on deathlog.lol",
  icons: {
    icon: [{ url: "/favicon.png?v=6", type: "image/png" }],
    shortcut: "/favicon.png?v=6",
    apple: "/apple-touch-icon.png?v=6",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${outfit.variable} ${plusJakarta.variable} ${spaceGrotesk.variable} ${inter.variable} ${syne.variable} ${jetbrains.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://w.soundcloud.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://api-widget.soundcloud.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://cf-hls-media.sndcdn.com" />
        <link rel="dns-prefetch" href="https://cf-media.sndcdn.com" />
      </head>
      <body className="min-h-screen bg-black text-[#f4f4f6] antialiased">
        {children}
      </body>
    </html>
  );
}
