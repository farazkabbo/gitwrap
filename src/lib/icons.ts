/**
 * Line icon set (24×24, stroke-based, a few filled). Plain data so the same
 * icons render in the browser and inside Satori share cards.
 */
export type IconShape =
  | { d: string }
  | { circle: [cx: number, cy: number, r: number] }
  | { rect: [x: number, y: number, w: number, h: number, rx: number] };

export interface IconDef {
  shapes: IconShape[];
  /** filled glyph instead of a stroked outline */
  filled?: boolean;
}

export const ICONS = {
  flame: {
    shapes: [
      {
        d: "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z",
      },
    ],
  },
  star: { filled: true, shapes: [{ d: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" }] },
  sparkle: { filled: true, shapes: [{ d: "M12 1.5l2.4 7.6 7.6 2.9-7.6 2.9L12 22.5l-2.4-7.6L2 12l7.6-2.9L12 1.5z" }] },
  moon: { shapes: [{ d: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" }] },
  sun: {
    shapes: [
      { circle: [12, 12, 4] },
      { d: "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" },
    ],
  },
  sunrise: {
    shapes: [{ d: "M12 2v8M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0" }],
  },
  calendar: { shapes: [{ rect: [3, 4, 18, 18, 2] }, { d: "M16 2v4M8 2v4M3 10h18" }] },
  commit: { shapes: [{ circle: [12, 12, 3] }, { d: "M3 12h6M15 12h6" }] },
  pr: { shapes: [{ circle: [18, 18, 3] }, { circle: [6, 6, 3] }, { d: "M13 6h3a2 2 0 0 1 2 2v7M6 9v12" }] },
  merge: { shapes: [{ circle: [18, 18, 3] }, { circle: [6, 6, 3] }, { d: "M6 21V9a9 9 0 0 0 9 9" }] },
  eye: { shapes: [{ d: "M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" }, { circle: [12, 12, 3] }] },
  bug: {
    shapes: [{ d: "M8 10a4 4 0 0 1 8 0v4a4 4 0 0 1-8 0v-4zM12 10v8M4 11h4M16 11h4M4 17l4-1.5M20 17l-4-1.5M9.5 6.5L8 4M14.5 6.5L16 4" }],
  },
  globe: {
    shapes: [{ circle: [12, 12, 10] }, { d: "M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" }],
  },
  zap: { shapes: [{ d: "M13 2L3 14h9l-1 8 10-12h-9l1-8z" }] },
  trophy: { shapes: [{ d: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" }] },
  rocket: {
    shapes: [
      {
        d: "M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09zM12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2zM9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5",
      },
    ],
  },
  mountain: { shapes: [{ d: "M8 3l4 8 5-5 5 15H2L8 3z" }] },
  lock: { shapes: [{ rect: [3, 11, 18, 11, 2] }, { d: "M7 11V7a5 5 0 0 1 10 0v4" }] },
  users: {
    shapes: [{ circle: [9, 7, 4] }, { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" }],
  },
  sprout: { shapes: [{ d: "M12 22V11M12 11C12 7 9 5 5 5c0 4 3 6 7 6zM12 14c0-3 2.5-5 6-5 0 3-2.5 5-6 5z" }] },
  box: { shapes: [{ d: "M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8" }] },
  repeat: { shapes: [{ d: "M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3" }] },
  clock: { shapes: [{ circle: [12, 12, 10] }, { d: "M12 6v6l4 2" }] },
  code: { shapes: [{ d: "M16 18l6-6-6-6M8 6l-6 6 6 6" }] },
  fork: { shapes: [{ circle: [6, 5, 2.5] }, { circle: [18, 5, 2.5] }, { circle: [12, 19, 2.5] }, { d: "M6 7.5v1.5a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V7.5M12 12v4.5" }] },
  volume: { shapes: [{ d: "M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" }] },
  mute: { shapes: [{ d: "M11 5L6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6" }] },
  play: { filled: true, shapes: [{ d: "M7 4l13 8-13 8V4z" }] },
  pause: { filled: true, shapes: [{ rect: [6, 4, 4, 16, 1] }, { rect: [14, 4, 4, 16, 1] }] },
  close: { shapes: [{ d: "M18 6L6 18M6 6l12 12" }] },
  left: { shapes: [{ d: "M15 18l-6-6 6-6" }] },
  arrowLeft: { shapes: [{ d: "M19 12H5M11 18l-6-6 6-6" }] },
  arrowRight: { shapes: [{ d: "M5 12h14M13 6l6 6-6 6" }] },
  right: { shapes: [{ d: "M9 18l6-6-6-6" }] },
  search: { shapes: [{ circle: [11, 11, 8] }, { d: "M21 21l-4.3-4.3" }] },
  key: { shapes: [{ circle: [7.5, 15.5, 5.5] }, { d: "M21 2l-9.6 9.6M15.5 7.5l3 3L22 7l-3-3" }] },
  alert: { shapes: [{ d: "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01" }] },
  video: { shapes: [{ rect: [2, 6, 14, 12, 2] }, { d: "M22 8l-6 4 6 4V8z" }] },
  external: { shapes: [{ d: "M7 17L17 7M9 7h8v8" }] },
  share: { shapes: [{ d: "M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" }] },
  replay: { shapes: [{ d: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" }] },
} satisfies Record<string, IconDef>;

export type IconName = keyof typeof ICONS;
