import "server-only";
import { CARD_FONTS } from "./shared";

type Weight = 400 | 500 | 700 | 800;
export interface SatoriFont {
  name: string;
  data: ArrayBuffer;
  weight: Weight;
  style: "normal";
}

/**
 * Loads TTFs from Google Fonts for Satori. Requesting the CSS without a browser
 * User-Agent makes Google return truetype URLs (Satori can't read woff2), and it
 * serves static instances for variable-axis requests (e.g. Archivo at 125% width).
 */
async function loadFamily(family: string, axisSpec: string, registerAs = family): Promise<SatoriFont[]> {
  const css = await fetch(
    `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:${axisSpec}&display=swap`,
    { signal: AbortSignal.timeout(4000) },
  ).then((r) => (r.ok ? r.text() : ""));

  const faces = [...css.matchAll(/font-weight:\s*(\d+);[\s\S]*?src:\s*url\(([^)]+)\)\s*format\('(?:truetype|opentype)'\)/g)];
  const fonts = await Promise.all(
    faces.map(async ([, weight, url]) => {
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) return null;
      return { name: registerAs, data: await res.arrayBuffer(), weight: Number(weight) as Weight, style: "normal" as const };
    }),
  );
  return fonts.filter((f): f is SatoriFont => f !== null);
}

let pending: Promise<SatoriFont[]> | null = null;

/** Wide display + body + mono fonts, loaded once per instance; empty on failure (bundled font fallback). */
export function getCardFonts(): Promise<SatoriFont[]> {
  pending ??= Promise.all([
    loadFamily("Archivo", "wdth,wght@125,800", CARD_FONTS.wide),
    loadFamily("Space Grotesk", "wght@500;700"),
    loadFamily("JetBrains Mono", "wght@500;700"),
  ])
    .then((groups) => groups.flat())
    .catch((err) => {
      console.warn("[card] font load failed, using default font", err);
      pending = null;
      return [];
    });
  return pending;
}
