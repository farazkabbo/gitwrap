"use client";

import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ComponentType } from "react";
import type { WrappedStats } from "@/lib/types";
import { SLIDES, SLIDE_IDS, altText, type SlideId, type SlideMeta } from "@/lib/slides";
import { DEFAULT_THEME, THEME_IDS, type ThemeId } from "@/lib/themes";
import { wrappedPath } from "@/lib/share";
import { getMusic } from "@/components/audio/synth";
import { Icon } from "@/components/Icon";
import { ProgressBars } from "./ProgressBars";
import { ShareSheet } from "@/components/share/ShareSheet";
import { SlideMetaContext, type SlideActions, type SlideProps } from "./slides/shared";
import { BreakdownSlide, HeatmapSlide, IntroSlide, StreaksSlide, TotalSlide } from "./slides/Opening";
import { ImpactSlide, LanguagesSlide, PersonalitySlide, ReposSlide, RhythmSlide } from "./slides/Middle";
import { BadgesSlide } from "./slides/BadgesSlide";
import { SummarySlide } from "./slides/SummarySlide";

const COMPONENTS: Record<SlideId, ComponentType<SlideProps>> = {
  intro: IntroSlide,
  total: TotalSlide,
  breakdown: BreakdownSlide,
  heatmap: HeatmapSlide,
  streaks: StreaksSlide,
  rhythm: RhythmSlide,
  languages: LanguagesSlide,
  repos: ReposSlide,
  impact: ImpactSlide,
  personality: PersonalitySlide,
  badges: BadgesSlide,
  summary: SummarySlide,
};

const THEME_STORAGE = "gw-theme";
const HOLD_MS = 200;

const variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 40 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -40 }),
};

// Top squares are smaller and sit just under the header so they clear the headlines.
const DECO_POS: Record<SlideMeta["deco"]["at"], { style: CSSProperties; rot: string; size: string }> = {
  br: { style: { right: "-9cqw", bottom: "13%" }, rot: "-8deg", size: "34cqw" },
  bl: { style: { left: "-11cqw", bottom: "6%" }, rot: "9deg", size: "34cqw" },
  tr: { style: { right: "-9cqw", top: "12%" }, rot: "10deg", size: "22cqw" },
  tl: { style: { left: "-9cqw", top: "12%" }, rot: "-9deg", size: "22cqw" },
};

/** Tilted flat square with a hard shadow — the story's signature shape. */
function Deco({ meta }: { meta: SlideMeta }) {
  const p = DECO_POS[meta.deco.at];
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute z-0"
      style={p.style}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.25, type: "spring", stiffness: 160, damping: 14 }}
    >
      <div
        className="deco-float rounded-[5cqw] shadow-[8px_8px_0_#0d0d0d]"
        style={{ width: p.size, height: p.size, background: meta.deco.color, ["--deco-rot" as string]: p.rot, transform: `rotate(${p.rot})` }}
      />
    </motion.div>
  );
}

/** Tiny animated equalizer for the sound pill. */
function Equalizer({ playing }: { playing: boolean }) {
  return (
    <span className="flex h-3 items-end gap-[2px]" aria-hidden>
      {[0.6, 1, 0.45].map((h, i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-[1px] bg-current"
          animate={playing ? { height: ["30%", "100%", "45%", "85%", "30%"] } : { height: `${h * 100}%` }}
          transition={playing ? { repeat: Infinity, duration: 0.9 + i * 0.2, ease: "easeInOut" } : { duration: 0.2 }}
        />
      ))}
    </span>
  );
}

export function StoryPlayer({
  stats,
  isOwner,
  initialSlide,
  initialTheme,
  canSignIn,
}: {
  stats: WrappedStats;
  isOwner: boolean;
  initialSlide: SlideId;
  initialTheme: ThemeId;
  canSignIn: boolean;
}) {
  const [index, setIndex] = useState(() => Math.max(0, SLIDE_IDS.indexOf(initialSlide)));
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [muted, setMuted] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [theme, setThemeState] = useState<ThemeId>(initialTheme);
  const [epoch, setEpoch] = useState(0);
  const frameRef = useRef<HTMLElement>(null);
  const shareButtonRef = useRef<HTMLButtonElement>(null);
  const press = useRef<{ x: number; y: number; held: boolean } | null>(null);
  const holdTimer = useRef<number | undefined>(undefined);

  const id = SLIDE_IDS[index];
  const meta = SLIDES[id];
  const last = SLIDE_IDS.length - 1;
  const running = !paused && !holding && !hidden && !shareOpen;
  const Slide = COMPONENTS[id];

  // ---- navigation ----------------------------------------------------------
  const go = useCallback(
    (to: number) => {
      setIndex((cur) => {
        const next = Math.max(0, Math.min(last, to));
        if (next !== cur) setDirection(next > cur ? 1 : -1);
        return next;
      });
    },
    [last],
  );
  const next = useCallback(
    () =>
      setIndex((cur) => {
        if (cur >= last) return cur;
        setDirection(1);
        return cur + 1;
      }),
    [last],
  );
  const prev = useCallback(() => {
    setIndex((cur) => {
      if (cur <= 0) {
        setEpoch((e) => e + 1); // restart the first slide
        return 0;
      }
      setDirection(-1);
      return cur - 1;
    });
  }, []);
  const replay = useCallback(() => {
    setDirection(-1);
    setIndex(0);
    setEpoch((e) => e + 1);
    setPaused(false);
  }, []);

  // ---- theme (persisted) -----------------------------------------------------
  useEffect(() => {
    if (initialTheme !== DEFAULT_THEME) return;
    const saved = window.localStorage.getItem(THEME_STORAGE) as ThemeId | null;
    if (saved && THEME_IDS.includes(saved)) setThemeState(saved);
  }, [initialTheme]);
  const setTheme = useCallback((t: ThemeId) => {
    setThemeState(t);
    window.localStorage.setItem(THEME_STORAGE, t);
  }, []);

  // ---- keep ?slide= in the URL so the current slide can be linked ---------------
  useEffect(() => {
    window.history.replaceState(null, "", wrappedPath(stats.user.login, stats.year, id === "intro" ? undefined : id, theme));
  }, [id, theme, stats.user.login, stats.year]);

  // ---- pause when tab hidden ---------------------------------------------------
  useEffect(() => {
    const onVis = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // ---- music -------------------------------------------------------------
  const toggleMute = useCallback(() => {
    setMuted((m) => {
      if (m) void getMusic().start();
      else getMusic().stop();
      return !m;
    });
  }, []);
  useEffect(() => () => getMusic().stop(), []);

  // ---- keyboard ----------------------------------------------------------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (shareOpen) return; // ShareSheet handles its own keys
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      } else if (e.key === " " || e.key === "k") {
        if (tag === "BUTTON" && e.key === " ") return;
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === "m") {
        toggleMute();
      } else if (e.key === "s") {
        setShareOpen(true);
      } else if (e.key === "Home") {
        go(0);
      } else if (e.key === "End") {
        go(last);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shareOpen, next, prev, go, last, toggleMute]);

  // ---- pointer: tap left/right, swipe, hold to pause ---------------------------
  const isInteractive = (el: EventTarget | null) =>
    el instanceof Element && !!el.closest("[data-no-tap], button, a, input, select, label, [role='dialog']");

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || isInteractive(e.target)) return;
    press.current = { x: e.clientX, y: e.clientY, held: false };
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => {
      if (press.current) {
        press.current.held = true;
        setHolding(true);
      }
    }, HOLD_MS);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const p = press.current;
    if (p && !p.held && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12) window.clearTimeout(holdTimer.current);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    window.clearTimeout(holdTimer.current);
    const p = press.current;
    press.current = null;
    if (!p) return;
    if (p.held) {
      setHolding(false);
      return;
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next();
      else prev();
      return;
    }
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
      const rect = frameRef.current?.getBoundingClientRect();
      if (!rect) return;
      if (e.clientX - rect.left < rect.width * 0.3) prev();
      else next();
    }
  };
  const onPointerCancel = () => {
    window.clearTimeout(holdTimer.current);
    press.current = null;
    setHolding(false);
  };

  const openShare = useCallback(() => setShareOpen(true), []);
  const closeShare = useCallback(() => {
    setShareOpen(false);
    shareButtonRef.current?.focus();
  }, []);

  const actions: SlideActions = { share: openShare, replay, setTheme, isOwner, canSignIn };
  const frameStyle = { color: meta.ink, ["--ink" as string]: meta.ink, ["--accent" as string]: meta.accent, ["--bg" as string]: meta.bg } as CSSProperties;

  return (
    <MotionConfig reducedMotion="user">
      <main className="fixed inset-0 flex items-center justify-center overflow-hidden bg-[#0d0d0d]">
        <NavArrow side="left" onClick={prev} disabled={index === 0} />
        <NavArrow side="right" onClick={next} disabled={index === last} />

        <section
          ref={frameRef}
          aria-roledescription="carousel"
          aria-label={`GitHub Wrapped ${stats.year} for @${stats.user.login}`}
          className="@container relative h-dvh w-full touch-none overflow-hidden select-none md:aspect-[9/16] md:h-[min(92dvh,860px)] md:w-auto md:rounded-[30px] md:ring-1 md:ring-white/15"
          style={frameStyle}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onPointerLeave={(e) => press.current && e.pointerType === "mouse" && onPointerCancel()}
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* flat background crossfade */}
          <AnimatePresence initial={false}>
            <motion.div
              key={`bg-${id}-${meta.bg}`}
              aria-hidden
              className="absolute inset-0"
              style={{ background: meta.bg }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
            />
          </AnimatePresence>

          {/* slide */}
          <SlideMetaContext.Provider value={meta}>
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              <motion.div
                key={`${id}-${epoch}`}
                data-slide={id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${SLIDE_IDS.length}: ${meta.label}`}
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
                className="absolute inset-0 overflow-hidden"
              >
                {id !== "summary" && <Deco meta={meta} />}
                <div className="relative z-[1] h-full">
                  <Slide stats={stats} theme={theme} actions={actions} />
                </div>
              </motion.div>
            </AnimatePresence>
          </SlideMetaContext.Provider>

          {/* chrome: progress + header */}
          <div className="absolute inset-x-0 top-0 z-20 px-4 pt-[max(env(safe-area-inset-top),12px)]">
            <ProgressBars count={SLIDE_IDS.length} index={index} duration={meta.duration} running={running} epoch={epoch} onDone={() => index < last && next()} />
            <div className="mt-3.5 flex items-center gap-2">
              <Link href="/" data-no-tap className="flex min-w-0 items-center gap-2" aria-label="GitHub Wrapped home">
                <span aria-hidden className="h-4 w-4 shrink-0 rounded-[4px] bg-current" />
                <span className="truncate font-mono text-[11px] font-bold tracking-[0.14em] uppercase">GitHub Wrapped</span>
              </Link>
              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label={paused ? "Play" : "Pause"}
                  aria-pressed={paused}
                  onClick={() => setPaused((p) => !p)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-current"
                >
                  <Icon name={paused ? "play" : "pause"} size={12} />
                </button>
                <button
                  type="button"
                  aria-label={muted ? "Turn music on" : "Mute music"}
                  aria-pressed={!muted}
                  onClick={toggleMute}
                  className="flex h-8 items-center gap-1.5 rounded-full border-2 border-current px-2.5 font-mono text-[10px] font-bold tracking-wider uppercase"
                >
                  <Equalizer playing={!muted} />
                  <span className="hidden min-[360px]:inline">{muted ? "Sound off" : "Lo-fi loop"}</span>
                </button>
                {id !== "summary" && (
                  <button
                    ref={shareButtonRef}
                    type="button"
                    onClick={openShare}
                    className="flex h-8 items-center gap-1.5 rounded-full bg-current px-3"
                  >
                    <Icon name="share" size={13} strokeWidth={2.6} color={meta.bg} />
                    <span className="font-mono text-[10px] font-bold tracking-wider uppercase" style={{ color: meta.bg }}>
                      Share
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {(holding || paused) && (
            <div aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <span className="rounded-full bg-[#0d0d0d] px-4 py-2 font-mono text-xs font-bold tracking-widest text-white uppercase">Paused</span>
            </div>
          )}
        </section>

        {/* announces slide content to screen readers */}
        <p className="sr-only" aria-live="polite">
          {`Slide ${index + 1} of ${SLIDE_IDS.length}. ${altText(id, stats)}`}
        </p>

        <AnimatePresence>
          {shareOpen && <ShareSheet stats={stats} slide={id} theme={theme} onThemeChange={setTheme} isOwner={isOwner} onClose={closeShare} />}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}

function NavArrow({ side, onClick, disabled }: { side: "left" | "right"; onClick: () => void; disabled: boolean }) {
  const pos = side === "left" ? "left-[calc(50%-min(92dvh,860px)*0.28125-5rem)]" : "right-[calc(50%-min(92dvh,860px)*0.28125-5rem)]";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={side === "left" ? "Previous slide" : "Next slide"}
      className={`absolute ${pos} z-10 hidden h-12 w-12 items-center justify-center rounded-full border-2 border-white/70 text-white transition hover:bg-white hover:text-[#0d0d0d] disabled:opacity-25 md:flex`}
    >
      <Icon name={side === "left" ? "arrowLeft" : "arrowRight"} size={20} strokeWidth={2} />
    </button>
  );
}
