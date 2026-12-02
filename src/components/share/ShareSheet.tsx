"use client";

import { motion } from "framer-motion";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { WrappedStats } from "@/lib/types";
import { SLIDE_IDS, SLIDES, altText, shareText, type SlideId } from "@/lib/slides";
import { THEMES, THEME_IDS, type ThemeId } from "@/lib/themes";
import { FORMATS, cardPath, siteUrl, wrappedPath, xIntentUrl, type CardFormat } from "@/lib/share";
import { getMusic } from "@/components/audio/synth";
import { pickVideoFormat, recordStory } from "./VideoExport";
import { Icon } from "@/components/Icon";

type ShareFormat = Extract<CardFormat, "story" | "x">;

// Publish once per page view (owner opts in to private-inclusive public cards).
let publishPromise: Promise<string> | null = null;
function ensurePublished(year: number): Promise<string> {
  publishPromise ??= fetch("/api/publish", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ year }),
  })
    .then((r) => (r.ok ? `p${Date.now().toString(36)}` : "public"))
    .catch(() => "public");
  return publishPromise;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function ShareSheet({
  stats,
  slide,
  theme,
  onThemeChange,
  isOwner,
  onClose,
}: {
  stats: WrappedStats;
  slide: SlideId;
  theme: ThemeId;
  onThemeChange: (t: ThemeId) => void;
  isOwner: boolean;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [format, setFormat] = useState<ShareFormat>("story");
  const [version, setVersion] = useState<string | null>(isOwner && stats.includesPrivate ? null : "public");
  const [image, setImage] = useState<{ url: string; blob: Blob; src: string } | null>(null);
  const [imageError, setImageError] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [video, setVideo] = useState<{ phase: "loading" | "recording"; value: number } | null>(null);
  const videoAbort = useRef<AbortController | null>(null);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const videoFormat = typeof window !== "undefined" ? pickVideoFormat() : null;

  const login = stats.user.login;
  const filename = `github-wrapped-${login}-${stats.year}-${slide}-${format}`;
  const pageUrl = `${siteUrl()}${wrappedPath(login, stats.year, slide, theme)}`;
  const text = shareText(slide, stats);
  const alt = altText(slide, stats);
  const { width, height } = FORMATS[format];

  // owner: publish private-inclusive snapshot before rendering public cards
  useEffect(() => {
    if (version) return;
    let alive = true;
    void ensurePublished(stats.year).then((v) => alive && setVersion(v));
    return () => {
      alive = false;
    };
  }, [version, stats.year]);

  const url = version ? cardPath(login, { year: stats.year, slide, format, theme, v: version }) : null;

  // prefetch the PNG so Share/Download happen inside the click (Safari needs that)
  useEffect(() => {
    if (!url) return;
    let alive = true;
    setImageError(false);
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.blob();
      })
      .then((blob) => {
        if (!alive) return;
        // the previous object URL is revoked by the cleanup effect below
        setImage({ url, blob, src: URL.createObjectURL(blob) });
      })
      .catch(() => alive && setImageError(true));
    return () => {
      alive = false;
    };
  }, [url]);
  useEffect(
    () => () => {
      if (image) URL.revokeObjectURL(image.src);
    },
    [image],
  );

  useEffect(() => {
    if (!image || typeof navigator.canShare !== "function") return setCanShareFiles(false);
    const file = new File([image.blob], `${filename}.png`, { type: "image/png" });
    setCanShareFiles(navigator.canShare({ files: [file] }));
  }, [image, filename]);

  // focus management + Escape
  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        videoAbort.current?.abort();
        onClose();
      }
      if (e.key === "Tab" && dialogRef.current) {
        const items = dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input");
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prevFocus?.focus?.();
    };
  }, [onClose]);

  const flash = (msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus(null), 2500);
  };

  const ready = image && image.url === url;

  const shareImage = useCallback(async () => {
    if (!ready) return;
    const file = new File([image.blob], `${filename}.png`, { type: "image/png" });
    try {
      await navigator.share({ files: [file], title: `My GitHub Wrapped ${stats.year}`, text: `${text} ${pageUrl}` });
    } catch (err) {
      if ((err as DOMException).name !== "AbortError") flash("Sharing failed. Try Download instead.");
    }
  }, [ready, image, filename, stats.year, text, pageUrl]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      flash("Link copied");
    } catch {
      flash(pageUrl);
    }
  };

  const makeVideo = async () => {
    if (!version) return;
    const ac = new AbortController();
    videoAbort.current = ac;
    setVideo({ phase: "loading", value: 0 });
    try {
      const music = getMusic();
      const urls = SLIDE_IDS.map((s) => cardPath(login, { year: stats.year, slide: s, format: "story", theme, v: version }));
      const out = await recordStory({
        urls,
        audio: music.playing ? music.stream : null,
        signal: ac.signal,
        onProgress: (phase, value) => setVideo({ phase, value }),
      });
      const name = `github-wrapped-${login}-${stats.year}.${out.ext}`;
      const file = new File([out.blob], name, { type: out.blob.type });
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `My GitHub Wrapped ${stats.year}` });
        } catch (err) {
          // user dismissed the share sheet → nothing to do; real failure → fall back to download
          if ((err as DOMException).name !== "AbortError") download(out.blob, name);
        }
      } else {
        download(out.blob, name);
      }
      flash(`Saved ${out.ext.toUpperCase()} video`);
    } catch (err) {
      if ((err as DOMException).name !== "AbortError") flash(err instanceof Error ? err.message : "Video export failed");
    } finally {
      setVideo(null);
      videoAbort.current = null;
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-2 border-[#0d0d0d] bg-[#f4f1ea] p-5 text-[#0d0d0d] md:shadow-[8px_8px_0_#3333ff] pb-[max(env(safe-area-inset-bottom),20px)] md:rounded-3xl"
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
      >
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="text-lg font-bold">
            Share “{SLIDES[slide].label}”
          </h2>
          <button type="button" onClick={onClose} aria-label="Close share sheet" className="h-9 w-9 rounded-full border-2 border-[#0d0d0d] hover:bg-[#0d0d0d] hover:text-white">
            <Icon name="close" size={18} strokeWidth={2.5} className="mx-auto" />
          </button>
        </div>

        {/* format */}
        <div role="radiogroup" aria-label="Image size" className="mt-4 grid grid-cols-2 gap-1 rounded-full border-2 border-[#0d0d0d] p-1">
          {(["story", "x"] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={format === f}
              onClick={() => setFormat(f)}
              className={`rounded-full py-2 text-sm font-semibold transition ${format === f ? "bg-[#0d0d0d] text-white" : "hover:bg-black/5"}`}
            >
              {f === "story" ? "Instagram Story" : "X / Twitter"}
              <span className="ml-1.5 font-mono text-[10px] opacity-70">
                {FORMATS[f].width}×{FORMATS[f].height}
              </span>
            </button>
          ))}
        </div>

        {/* theme */}
        <div role="radiogroup" aria-label="Card theme" className="mt-3 flex items-center gap-2">
          <span className="mr-1 font-mono text-[11px] tracking-wider text-[#0d0d0d]/70 uppercase">Theme</span>
          {THEME_IDS.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={theme === t}
              aria-label={THEMES[t].name}
              title={THEMES[t].name}
              onClick={() => onThemeChange(t)}
              className={`h-9 w-9 rounded-lg border-2 border-[#0d0d0d] transition ${theme === t ? "scale-110 shadow-[3px_3px_0_#0d0d0d]" : "opacity-75 hover:opacity-100"}`}
              style={{ background: `linear-gradient(135deg, ${THEMES[t].base} 55%, ${THEMES[t].bento.tiles[0].bg} 55%)` }}
            />
          ))}
          <span className="ml-auto text-sm text-[#0d0d0d]/80">{THEMES[theme].name}</span>
        </div>

        {/* preview */}
        <div className="mt-4 flex justify-center">
          <div
            className="relative overflow-hidden rounded-2xl bg-black/5 ring-2 ring-[#0d0d0d]"
            style={{ aspectRatio: `${width} / ${height}`, width: format === "story" ? "min(100%, 15rem)" : "100%" }}
          >
            {ready ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image.src} alt={alt} className="h-full w-full object-cover" />
            ) : imageError ? (
              <div className="flex h-full items-center justify-center p-4 text-center text-sm text-[#0d0d0d]/75">
                Couldn&apos;t render the card.
                <button type="button" onClick={() => setVersion((v) => (v ? `${v}r` : v))} className="ml-1 underline">
                  Retry
                </button>
              </div>
            ) : (
              <div className="h-full w-full animate-pulse bg-gradient-to-br from-black/10 to-black/5" aria-label="Rendering card" />
            )}
          </div>
        </div>

        {isOwner && stats.includesPrivate && (
          <p className="mt-3 text-xs text-[#0d0d0d]/70">
            Shared cards and your public link include your private contribution counts. Private repo names are always hidden.
          </p>
        )}

        {/* actions */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {canShareFiles && (
            <button
              type="button"
              onClick={shareImage}
              disabled={!ready}
              className="col-span-2 flex h-12 items-center justify-center gap-2 rounded-full border-2 border-[#0d0d0d] bg-[#0d0d0d] font-bold text-white disabled:opacity-50"
            >
              Share image…
            </button>
          )}
          <button
            type="button"
            disabled={!ready}
            onClick={() => ready && download(image.blob, `${filename}.png`)}
            className={`h-12 rounded-full font-bold disabled:opacity-50 ${canShareFiles ? "border-2 border-[#0d0d0d] bg-white" : "border-2 border-[#0d0d0d] bg-[#0d0d0d] text-white"}`}
          >
            Download PNG
          </button>
          <a
            href={xIntentUrl(text, pageUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center gap-2 rounded-full border-2 border-[#0d0d0d] bg-[#d7ff3a] font-bold"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            Post to X
          </a>
          <button type="button" onClick={copyLink} className="h-12 rounded-full border-2 border-[#0d0d0d] bg-white font-semibold">
            Copy link
          </button>
          {videoFormat ? (
            <button
              type="button"
              onClick={video ? () => videoAbort.current?.abort() : makeVideo}
              disabled={!version}
              className="relative h-12 overflow-hidden rounded-full border-2 border-[#0d0d0d] bg-[#ff4fb4] font-semibold disabled:opacity-50"
            >
              {video && (
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 bg-[#0d0d0d]/25"
                  style={{ width: `${(video.phase === "loading" ? video.value * 0.2 : 0.2 + video.value * 0.8) * 100}%` }}
                />
              )}
              <span className="relative flex items-center justify-center gap-2">
                {video ? (video.phase === "loading" ? "Rendering… (cancel)" : `Recording ${Math.round(video.value * 100)}%`) : <><Icon name="video" size={16} strokeWidth={2.4} /> Video ({videoFormat.ext.toUpperCase()})</>}
              </span>
            </button>
          ) : (
            <span className="flex h-12 items-center justify-center rounded-full border-2 border-dashed border-[#0d0d0d]/40 text-xs">
              Video not supported here
            </span>
          )}
        </div>
        <p className="mt-3 text-center text-xs text-[#0d0d0d]/65">
          X can&apos;t attach images from a link. Your post unfurls with this card, or download it and attach it yourself.
        </p>
        <p className="sr-only" aria-live="polite">
          {status ?? ""}
        </p>
        {status && <p className="mt-2 text-center text-sm font-semibold text-[#3333ff]">{status}</p>}
      </motion.div>
    </motion.div>
  );
}
