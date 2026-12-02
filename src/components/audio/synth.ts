"use client";

/**
 * Tiny procedural lo-fi loop built on Web Audio — no audio files, no licensing.
 * Am – F – C – G at 92 BPM: soft pad, plucked arpeggio, kick and hats.
 * Exposes a MediaStream so the video export can record the music too.
 */

const BPM = 92;
const STEP = 60 / BPM / 2; // eighth notes
const CHORDS = [
  [57, 60, 64], // Am
  [53, 57, 60], // F
  [48, 52, 55], // C
  [55, 59, 62], // G
];
const ARP = [0, 1, 2, 1, 2, 0, 2, 1];

const midiToHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

class MusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private dest: MediaStreamAudioDestinationNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  playing = false;

  private ensure() {
    if (this.ctx) return this.ctx;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ctx.destination);
    const dest = ctx.createMediaStreamDestination();
    comp.connect(dest);

    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this.ctx = ctx;
    this.master = master;
    this.dest = dest;
    this.noise = buf;
    return ctx;
  }

  async start() {
    const ctx = this.ensure();
    if (ctx.state === "suspended") await ctx.resume();
    if (this.playing) return;
    this.playing = true;
    this.nextTime = ctx.currentTime + 0.05;
    this.master!.gain.cancelScheduledValues(ctx.currentTime);
    this.master!.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.8);
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  stop() {
    if (!this.ctx || !this.playing) return;
    this.playing = false;
    const t = this.ctx.currentTime;
    this.master!.gain.cancelScheduledValues(t);
    this.master!.gain.setValueAtTime(this.master!.gain.value, t);
    this.master!.gain.linearRampToValueAtTime(0, t + 0.4);
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
  }

  /** Audio track for MediaRecorder (null until music has been started once). */
  get stream(): MediaStream | null {
    return this.dest?.stream ?? null;
  }

  private schedule() {
    const ctx = this.ctx!;
    while (this.nextTime < ctx.currentTime + 0.12) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += STEP;
      this.step = (this.step + 1) % (CHORDS.length * 8);
    }
  }

  private playStep(step: number, t: number) {
    const chord = CHORDS[Math.floor(step / 8)];
    const inBar = step % 8;
    if (inBar === 0) this.pad(chord, t, STEP * 8);
    this.pluck(midiToHz(chord[ARP[inBar]] + 12), t);
    if (inBar === 0 || inBar === 4) this.kick(t);
    if (inBar % 2 === 1) this.hat(t);
  }

  private pad(chord: number[], t: number, dur: number) {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.6);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    filter.connect(g);
    g.connect(this.master!);
    for (const note of chord) {
      for (const detune of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = midiToHz(note);
        o.detune.value = detune;
        o.connect(filter);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
    }
  }

  private pluck(freq: number, t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g);
    g.connect(this.master!);
    o.start(t);
    o.stop(t + 0.4);
  }

  private kick(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g);
    g.connect(this.master!);
    o.start(t);
    o.stop(t + 0.32);
  }

  private hat(t: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.master!);
    src.start(t);
    src.stop(t + 0.08);
  }
}

let engine: MusicEngine | null = null;
export function getMusic(): MusicEngine {
  engine ??= new MusicEngine();
  return engine;
}
