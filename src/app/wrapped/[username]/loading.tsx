export default function Loading() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-[#38d45a] text-[#0d0d0d]" aria-busy="true" aria-live="polite">
      <div className="grid grid-cols-7 gap-1.5" aria-hidden>
        {Array.from({ length: 35 }, (_, i) => (
          <span
            key={i}
            className="heat-cell h-5 w-5 rounded-[5px] bg-[#0d0d0d]"
            style={{ animationDelay: `${(i % 7) * 60 + Math.floor(i / 7) * 90}ms`, animationIterationCount: "infinite", animationDirection: "alternate" }}
          />
        ))}
      </div>
      <p className="font-mono text-sm font-bold tracking-[0.3em] uppercase">Wrapping your year…</p>
    </main>
  );
}
