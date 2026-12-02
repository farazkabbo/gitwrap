"use client";

import { motion } from "framer-motion";
import { Icon } from "@/components/Icon";
import { useConfetti } from "@/components/fx/confetti";
import { RARITY_COLORS, RARITY_INK } from "@/cards/shared";
import type { Badge } from "@/lib/types";
import { Kicker, Rise, SlideShell, type SlideProps } from "./shared";

function BadgeCard({ badge, delay, extra }: { badge: Badge; delay: number; extra: boolean }) {
  const bg = badge.unlocked ? RARITY_COLORS[badge.rarity] : "#1d1d1f";
  const fg = badge.unlocked ? RARITY_INK[badge.rarity] : "rgba(255,255,255,0.7)";
  return (
    // the last row is dropped on short screens so the slide never overflows
    <div className={`aspect-square ${extra ? "[@media(max-height:760px)]:hidden" : ""}`} style={{ perspective: 800 }}>
      <motion.div
        className="relative h-full w-full"
        style={{ transformStyle: "preserve-3d" }}
        initial={{ rotateY: 180 }}
        animate={{ rotateY: 0 }}
        transition={{ delay, duration: 0.8, ease: [0.3, 0.9, 0.3, 1] }}
      >
        {/* front */}
        <div
          className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-2xl p-2.5"
          style={{ background: bg, color: fg, boxShadow: badge.unlocked ? "4px 4px 0 #ffffff" : undefined }}
        >
          <Icon name={badge.icon} size={26} strokeWidth={2.3} />
          <div>
            <p className="text-[12px] leading-tight font-bold">{badge.name}</p>
            <p className="mt-0.5 font-mono text-[9px] font-bold tracking-wider uppercase opacity-80">
              {badge.unlocked ? badge.rarity : `${Math.round(badge.progress * 100)}%`}
            </p>
            {!badge.unlocked && (
              <span className="mt-1 block h-1 w-full overflow-hidden rounded-full bg-white/15" aria-hidden>
                <span className="block h-full rounded-full bg-[#d7ff3a]" style={{ width: `${badge.progress * 100}%` }} />
              </span>
            )}
          </div>
          <span className="sr-only">
            {badge.unlocked ? `Unlocked ${badge.rarity} badge: ${badge.description}` : `Locked: ${badge.description}, ${Math.round(badge.progress * 100)}% there`}
          </span>
        </div>
        {/* back */}
        <div
          aria-hidden
          className="backface-hidden font-wide absolute inset-0 flex items-center justify-center rounded-2xl bg-[#d7ff3a] text-4xl text-[#0d0d0d]"
          style={{ transform: "rotateY(180deg)" }}
        >
          ?
        </div>
      </motion.div>
    </div>
  );
}

export function BadgesSlide({ stats }: SlideProps) {
  const unlocked = stats.badges.filter((b) => b.unlocked);
  const shown = stats.badges.slice(0, 9);
  const hasLegendary = unlocked.some((b) => b.rarity === "legendary");
  const hasEpic = unlocked.some((b) => b.rarity === "epic");
  useConfetti(hasLegendary || hasEpic, hasLegendary ? "fireworks" : "burst", 400 + shown.length * 150);

  return (
    <SlideShell footer={unlocked[0] ? [`Rarest: ${unlocked[0].name}`, unlocked[0].rarity] : ["Your first badge", "is closer than you think"]}>
      <Kicker>Achievements</Kicker>
      <Rise delay={0.15}>
        <h2 className="font-wide text-[10cqw] leading-[0.95]">
          <span className="text-[var(--accent)]">{unlocked.length}</span> badge{unlocked.length === 1 ? "" : "s"} unlocked.
        </h2>
      </Rise>
      <div className="grid grid-cols-3 gap-2.5">
        {shown.map((b, i) => (
          <BadgeCard key={b.id} badge={b} delay={0.4 + i * 0.15} extra={i >= 6} />
        ))}
      </div>
    </SlideShell>
  );
}
