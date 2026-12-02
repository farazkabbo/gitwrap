"use client";

/**
 * Instagram-style progress bars. The active bar is a CSS animation, so pausing
 * is just `animation-play-state` and completion is `onAnimationEnd` — no timers.
 */
export function ProgressBars({
  count,
  index,
  duration,
  running,
  epoch,
  onDone,
}: {
  count: number;
  index: number;
  duration: number;
  running: boolean;
  epoch: number;
  onDone: () => void;
}) {
  return (
    <div className="flex gap-1" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-current/25">
          {i < index && <div className="h-full w-full bg-current" />}
          {i === index && (
            <div
              key={`${index}-${epoch}`}
              className="story-progress h-full w-full bg-current"
              style={{ animationDuration: `${duration}ms`, animationPlayState: running ? "running" : "paused" }}
              onAnimationEnd={onDone}
            />
          )}
        </div>
      ))}
    </div>
  );
}
