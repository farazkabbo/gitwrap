"use client";

/**
 * Records the story as a short vertical video (1080×1920) entirely in the browser:
 * server-rendered story cards → <canvas> with Ken-Burns zoom + crossfades →
 * MediaRecorder. MP4 where supported (Safari, recent Chrome), WebM otherwise.
 */

const CANDIDATES: { mime: string; ext: "mp4" | "webm" }[] = [
  { mime: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", ext: "mp4" },
  { mime: "video/mp4;codecs=avc1", ext: "mp4" },
  { mime: "video/mp4", ext: "mp4" },
  { mime: "video/webm;codecs=vp9,opus", ext: "webm" },
  { mime: "video/webm;codecs=vp8,opus", ext: "webm" },
  { mime: "video/webm", ext: "webm" },
];

export function pickVideoFormat(): { mime: string; ext: "mp4" | "webm" } | null {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") return null;
  if (!("captureStream" in HTMLCanvasElement.prototype)) return null;
  return CANDIDATES.find((c) => MediaRecorder.isTypeSupported(c.mime)) ?? null;
}

async function loadBitmap(url: string): Promise<ImageBitmap> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Card failed to render (${res.status})`);
  return createImageBitmap(await res.blob());
}

export async function recordStory({
  urls,
  audio,
  onProgress,
  perSlideMs = 2600,
  fadeMs = 450,
  fps = 30,
  signal,
}: {
  urls: string[];
  audio?: MediaStream | null;
  onProgress?: (phase: "loading" | "recording", value: number) => void;
  perSlideMs?: number;
  fadeMs?: number;
  fps?: number;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; ext: "mp4" | "webm"; mime: string }> {
  const format = pickVideoFormat();
  if (!format) throw new Error("Video recording isn't supported in this browser.");

  let loaded = 0;
  const frames = await Promise.all(
    urls.map((u) =>
      loadBitmap(u).then((b) => {
        onProgress?.("loading", ++loaded / urls.length);
        return b;
      }),
    ),
  );
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d")!;
  const stream = canvas.captureStream(fps);
  audio?.getAudioTracks().forEach((t) => stream.addTrack(t));

  const recorder = new MediaRecorder(stream, { mimeType: format.mime, videoBitsPerSecond: 8_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const stopped = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));

  const draw = (img: ImageBitmap, progress: number, alpha: number) => {
    const scale = 1 + 0.05 * progress;
    const w = canvas.width * scale;
    const h = canvas.height * scale;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    ctx.globalAlpha = 1;
  };

  const total = frames.length * perSlideMs;
  recorder.start(250);
  const start = performance.now();

  await new Promise<void>((resolve, reject) => {
    const tick = () => {
      if (signal?.aborted) {
        reject(new DOMException("Aborted", "AbortError"));
        return;
      }
      const t = performance.now() - start;
      if (t >= total) {
        resolve();
        return;
      }
      const i = Math.min(frames.length - 1, Math.floor(t / perSlideMs));
      const local = (t - i * perSlideMs) / perSlideMs;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      draw(frames[i], local, 1);
      const intoFade = t - (i + 1) * perSlideMs + fadeMs;
      if (i < frames.length - 1 && intoFade > 0) draw(frames[i + 1], 0, Math.min(1, intoFade / fadeMs));
      onProgress?.("recording", t / total);
      // rAF pauses in background tabs; fall back to a timer so recording finishes.
      if (document.visibilityState === "visible") requestAnimationFrame(tick);
      else setTimeout(tick, 1000 / fps);
    };
    tick();
  }).finally(() => {
    if (recorder.state !== "inactive") recorder.stop();
  });

  await stopped;
  frames.forEach((f) => f.close());
  stream.getVideoTracks().forEach((t) => t.stop());
  return { blob: new Blob(chunks, { type: format.mime.split(";")[0] }), ext: format.ext, mime: format.mime };
}
