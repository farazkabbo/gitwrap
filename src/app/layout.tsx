import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { siteUrl } from "@/lib/share";
import "./globals.css";

const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });
// Variable width axis → used at 125% for the wide, heavy headlines
const wide = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "GitHub Wrapped — your year in code", template: "%s · GitHub Wrapped" },
  description:
    "Your year on GitHub as a story: contributions, streaks, languages, top repos, your developer personality and badges, ready to share.",
  openGraph: { siteName: "GitHub Wrapped", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0d0d0d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable} ${wide.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
