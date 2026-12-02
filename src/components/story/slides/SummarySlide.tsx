"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useLayoutEffect, useRef, useState } from "react";
import { BentoCard } from "@/cards/BentoCard";
import { Icon } from "@/components/Icon";
import { useConfetti } from "@/components/fx/confetti";
import { THEMES, THEME_IDS } from "@/lib/themes";
import { displayHost } from "@/lib/share";
import { Rise, type SlideProps } from "./shared";

const CARD_W = 360;
const CARD_H = 600;
const FONTS = { wide: "var(--font-wide)", body: "var(--font-display)", mono: "var(--font-mono)" };

/** Scales the fixed-size card to whatever space the frame has. */
function useFit(ref: React.RefObject<HTMLDivElement | null>) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(Math.min(1.15, el.clientWidth / CARD_W, el.clientHeight / CARD_H));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return scale;
}

export function SummarySlide({ stats, theme, actions }: SlideProps) {
  const t = THEMES[theme];
  const box = useRef<HTMLDivElement>(null);
  const scale = useFit(box);
  useConfetti(stats.percentile.top <= 5, "fireworks", 900);

  return (
    <div className="flex h-full w-full flex-col items-center gap-3 px-5 pt-20 pb-[max(env(safe-area-inset-bottom),16px)]">
      <div ref={box} className="flex min-h-0 w-full flex-1 items-center justify-center">
        <motion.div
          data-no-tap
          key={theme}
          initial={{ opacity: 0, y: 30, rotate: -3 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ type: "spring", stiffness: 140, damping: 16 }}
          style={{ width: CARD_W * scale, height: CARD_H * scale, borderRadius: 24 * scale }}
          className="shadow-[8px_8px_0_#0d0d0d]"
          role="img"
          aria-label={`Summary card: ${stats.totals.contributions} contributions, ${stats.streaks.longest.length}-day streak, ${stats.personality.title}`}
        >
          <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: CARD_W, height: CARD_H }}>
            <BentoCard stats={stats} theme={t} width={CARD_W} height={CARD_H} host={displayHost()} fonts={FONTS} radius={24} animate />
          </div>
        </motion.div>
      </div>

      <Rise delay={0.4} className="flex w-full max-w-[360px] flex-col gap-2.5" data-no-tap>
        <div role="radiogroup" aria-label="Card colours" className="flex items-center justify-center gap-2">
          {THEME_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={theme === id}
              aria-label={THEMES[id].name}
              title={THEMES[id].name}
              onClick={() => actions.setTheme(id)}
              className={`h-8 w-8 rounded-lg border-2 border-[#0d0d0d] transition ${theme === id ? "scale-110 shadow-[3px_3px_0_#0d0d0d]" : "opacity-80 hover:opacity-100"}`}
              style={{ background: `linear-gradient(135deg, ${THEMES[id].base} 55%, ${THEMES[id].bento.tiles[0].bg} 55%)` }}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={actions.share}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-[#0d0d0d] bg-[#0d0d0d] font-mono text-sm font-bold tracking-wider text-white uppercase shadow-[4px_4px_0_#ff4fb4] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
        >
          <Icon name="share" size={16} strokeWidth={2.5} /> Share your card
        </button>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={actions.replay}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-[#0d0d0d] bg-white font-mono text-xs font-bold tracking-wider text-[#0d0d0d] uppercase"
          >
            <Icon name="replay" size={15} strokeWidth={2.5} /> Replay
          </button>
          <Link
            href={actions.isOwner ? "/" : actions.canSignIn ? "/api/auth/signin?callbackUrl=%2Fwrapped%2Fme" : "/"}
            className="flex h-11 items-center justify-center rounded-xl border-2 border-[#0d0d0d] bg-[#d7ff3a] font-mono text-xs font-bold tracking-wider text-[#0d0d0d] uppercase"
          >
            {actions.isOwner ? "Look up a friend" : "Get your own"}
          </Link>
        </div>
      </Rise>
    </div>
  );
}
