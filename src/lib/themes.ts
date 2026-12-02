export type ThemeId = "electric" | "neon" | "terminal" | "pastel" | "minimal";

export interface Swatch {
  bg: string;
  fg: string;
}

export interface CardTheme {
  id: ThemeId;
  name: string;
  /** CSS background for cards (Satori supports linear-gradient) */
  background: string;
  /** flat base colour of the background */
  base: string;
  fg: string;
  muted: string;
  accent: string;
  accent2: string;
  /** text colour on top of `accent` */
  onAccent: string;
  panel: string;
  border: string;
  /** heatmap levels 0..4 */
  heat: [string, string, string, string, string];
  font: "display" | "mono";
  /** colours used for tilted decoration squares */
  deco: [string, string];
  /** bento card: five stat tiles, the rank pill and language colours */
  bento: {
    tiles: [Swatch, Swatch, Swatch, Swatch, Swatch];
    pill: Swatch;
    langs: [string, string, string, string, string];
  };
}

const INK = "#0d0d0d";
const CREAM = "#f4f1ea";

export const THEMES: Record<ThemeId, CardTheme> = {
  electric: {
    id: "electric",
    name: "Electric",
    background: "linear-gradient(160deg, #3a3aff 0%, #2b2bf0 100%)",
    base: "#3333ff",
    fg: "#ffffff",
    muted: "rgba(255,255,255,0.78)",
    accent: "#d7ff3a",
    accent2: "#ff4fb4",
    onAccent: INK,
    panel: "rgba(255,255,255,0.12)",
    border: "rgba(255,255,255,0.45)",
    heat: ["rgba(255,255,255,0.14)", "#8584ff", "#c7b8ff", "#ff9ad6", "#d7ff3a"],
    font: "display",
    deco: ["#ff4fb4", "#ff6a1a"],
    bento: {
      tiles: [
        { bg: "#ff4fb4", fg: INK },
        { bg: CREAM, fg: INK },
        { bg: "#c7b8ff", fg: INK },
        { bg: "#ff6a1a", fg: INK },
        { bg: INK, fg: "#ffffff" },
      ],
      pill: { bg: CREAM, fg: INK },
      langs: ["#ff4fb4", CREAM, "#c7b8ff", "#ff6a1a", "#d7ff3a"],
    },
  },
  neon: {
    id: "neon",
    name: "Neon Pink",
    background: "linear-gradient(160deg, #ff55bd 0%, #ff3aa8 100%)",
    base: "#ff4fb4",
    fg: INK,
    muted: "rgba(13,13,13,0.72)",
    accent: INK,
    accent2: "#3333ff",
    onAccent: "#ffffff",
    panel: "rgba(255,255,255,0.3)",
    border: "rgba(13,13,13,0.55)",
    heat: ["rgba(13,13,13,0.12)", "#ff9ad6", "#ff6a1a", "#3333ff", INK],
    font: "display",
    deco: ["#ff6a1a", "#3333ff"],
    bento: {
      tiles: [
        { bg: "#ff6a1a", fg: INK },
        { bg: "#d7ff3a", fg: INK },
        { bg: CREAM, fg: INK },
        { bg: "#3333ff", fg: "#ffffff" },
        { bg: "#c7b8ff", fg: INK },
      ],
      pill: { bg: INK, fg: "#ffffff" },
      langs: ["#ff6a1a", "#d7ff3a", "#3333ff", INK, CREAM],
    },
  },
  terminal: {
    id: "terminal",
    name: "Retro Terminal",
    background: "linear-gradient(180deg, #03110a 0%, #062014 100%)",
    base: "#04150c",
    fg: "#3dff7a",
    muted: "#2bb35a",
    accent: "#3dff7a",
    accent2: "#ffd23f",
    onAccent: "#03110a",
    panel: "rgba(61,255,122,0.07)",
    border: "rgba(61,255,122,0.45)",
    heat: ["#0b2414", "#0e4429", "#006d32", "#26a641", "#3dff7a"],
    font: "mono",
    deco: ["#3dff7a", "#ffd23f"],
    bento: {
      tiles: [
        { bg: "#3dff7a", fg: "#03110a" },
        { bg: "#ffd23f", fg: "#03110a" },
        { bg: "#0e2a18", fg: "#3dff7a" },
        { bg: "#ff6b3d", fg: "#03110a" },
        { bg: "#0e2a18", fg: "#ffd23f" },
      ],
      pill: { bg: "#3dff7a", fg: "#03110a" },
      langs: ["#3dff7a", "#ffd23f", "#ff6b3d", "#7cc7ff", "#e5e5e5"],
    },
  },
  pastel: {
    id: "pastel",
    name: "Pastel",
    background: "linear-gradient(160deg, #ffd6ee 0%, #e6dcff 55%, #cff4ff 100%)",
    base: "#ffd6ee",
    fg: "#2b1a4a",
    muted: "#6e5d8f",
    accent: "#7a5cff",
    accent2: "#ff5fa2",
    onAccent: "#ffffff",
    panel: "rgba(255,255,255,0.6)",
    border: "rgba(43,26,74,0.35)",
    heat: ["#efe7ff", "#dccbff", "#bea2ff", "#9b74ff", "#7a5cff"],
    font: "display",
    deco: ["#7a5cff", "#ffb38a"],
    bento: {
      tiles: [
        { bg: "#7a5cff", fg: "#ffffff" },
        { bg: "#fff3b0", fg: "#2b1a4a" },
        { bg: "#bdf0ff", fg: "#2b1a4a" },
        { bg: "#ffb38a", fg: "#2b1a4a" },
        { bg: "#2b1a4a", fg: "#ffffff" },
      ],
      pill: { bg: "#2b1a4a", fg: "#ffffff" },
      langs: ["#7a5cff", "#ff5fa2", "#ffb38a", "#5cc9ff", "#2b1a4a"],
    },
  },
  minimal: {
    id: "minimal",
    name: "Dark Minimal",
    background: "linear-gradient(180deg, #0b0b0b 0%, #121212 100%)",
    base: "#0b0b0b",
    fg: "#fafafa",
    muted: "#a1a1aa",
    accent: "#d7ff3a",
    accent2: "#fafafa",
    onAccent: INK,
    panel: "#1a1a1c",
    border: "#3a3a40",
    heat: ["#1c1c1f", "#3a4a12", "#6f8f1c", "#a8d42a", "#d7ff3a"],
    font: "display",
    deco: ["#d7ff3a", "#fafafa"],
    bento: {
      tiles: [
        { bg: "#d7ff3a", fg: INK },
        { bg: "#f4f4f5", fg: INK },
        { bg: "#232326", fg: "#fafafa" },
        { bg: "#232326", fg: "#fafafa" },
        { bg: "#f4f4f5", fg: INK },
      ],
      pill: { bg: "#d7ff3a", fg: INK },
      langs: ["#d7ff3a", "#fafafa", "#a1a1aa", "#52525b", "#d4d4d8"],
    },
  },
};

export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
export const DEFAULT_THEME: ThemeId = "electric";

export function parseTheme(v: unknown): ThemeId {
  return typeof v === "string" && v in THEMES ? (v as ThemeId) : DEFAULT_THEME;
}
