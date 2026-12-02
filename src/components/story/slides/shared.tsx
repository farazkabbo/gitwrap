"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import type { WrappedStats } from "@/lib/types";
import type { ThemeId } from "@/lib/themes";
import type { SlideMeta } from "@/lib/slides";

export interface SlideActions {
  share: () => void;
  replay: () => void;
  setTheme: (t: ThemeId) => void;
  isOwner: boolean;
  canSignIn: boolean;
}

export interface SlideProps {
  stats: WrappedStats;
  theme: ThemeId;
  actions: SlideActions;
}

/** Current slide's colours, provided by the StoryPlayer. */
export const SlideMetaContext = createContext<SlideMeta | null>(null);
export const useSlideMeta = () => useContext(SlideMetaContext)!;

/**
 * Font size that keeps a single line of wide text inside the story frame.
 * Uses container-query units (the frame is an inline-size container).
 */
export function fitWide(text: string, maxCqw: number, widthCqw = 86): CSSProperties {
  const len = Math.max(1, text.length);
  return { fontSize: `min(${maxCqw}cqw, ${(widthCqw / (len * 0.72)).toFixed(2)}cqw)` };
}

const ALIGN = {
  center: "justify-center pt-24 pb-20",
  start: "justify-start pt-28 pb-20",
  end: "justify-end pt-24 pb-28",
} as const;

/** Common slide layout: room for the chrome on top, a mono footer at the bottom. */
export function SlideShell({
  children,
  footer,
  align = "center",
  className = "",
}: {
  children: ReactNode;
  footer?: [string, string?];
  /** vertical placement of the content */
  align?: "center" | "start" | "end";
  className?: string;
}) {
  const meta = useSlideMeta();
  const footerRight = meta.deco.at === "bl";
  return (
    <div className="relative flex h-full w-full flex-col">
      <div
        className={`flex min-h-0 flex-1 flex-col gap-5 px-6 [@media(max-height:740px)]:gap-3.5 [@media(max-height:740px)]:pt-20 ${ALIGN[align]} ${className}`}
      >
        {children}
      </div>
      {footer && (
        <div
          className={`absolute bottom-0 z-10 px-6 pb-[max(env(safe-area-inset-bottom),22px)] font-mono text-[11px] leading-relaxed font-bold tracking-[0.14em] uppercase ${footerRight ? "right-0 text-right" : "left-0"}`}
        >
          <p>{footer[0]}</p>
          {footer[1] && <p className="opacity-75">{footer[1]}</p>}
        </div>
      )}
    </div>
  );
}

export function Kicker({ children, delay = 0.1 }: { children: ReactNode; delay?: number }) {
  return (
    <Rise delay={delay}>
      <p className="font-mono text-xs font-bold tracking-[0.2em] text-[var(--accent)] uppercase">{children}</p>
    </Rise>
  );
}

export function Rise({ delay = 0, children, ...rest }: { delay?: number; children: ReactNode } & HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function Pop({ delay = 0, children, className, rotate = 0 }: { delay?: number; children: ReactNode; className?: string; rotate?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, scale: 0.5, rotate: rotate - 14 }}
      animate={{ opacity: 1, scale: 1, rotate }}
      transition={{ delay, type: "spring", stiffness: 240, damping: 15 }}
    >
      {children}
    </motion.div>
  );
}

/** Flat tile with a hard ink border and offset shadow. */
export function Block({
  children,
  className = "",
  bg = "#f4f1ea",
  fg = "#0d0d0d",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  bg?: string;
  fg?: string;
  delay?: number;
}) {
  return (
    <Rise
      delay={delay}
      className={`rounded-2xl border-2 border-[#0d0d0d] p-3.5 shadow-[4px_4px_0_#0d0d0d] ${className}`}
      style={{ background: bg, color: fg }}
    >
      {children}
    </Rise>
  );
}

export function Tile({ label, children, delay = 0, bg, fg }: { label: string; children: ReactNode; delay?: number; bg?: string; fg?: string }) {
  return (
    <Block delay={delay} bg={bg} fg={fg}>
      <div className="font-mono text-[10px] font-bold tracking-wider uppercase">{label}</div>
      <div className="font-wide mt-1 text-2xl tabular-nums">{children}</div>
    </Block>
  );
}
