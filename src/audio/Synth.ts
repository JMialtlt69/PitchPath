// Synth.ts: plays notes with the Web Audio API (oscillator + gain envelope). No audio files.
import type { AudioCue } from "../engine/Question.js";
import { midiToFreq } from "../engine/noteMath.js";

export type Wave = "sine" | "triangle";

class Synth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private volume = 0.7;
  private muted = false;

  /** Browsers only allow audio after a click, so the context is made lazily. */
  private context(): { ctx: AudioContext; out: GainNode } {
    if (!this.ctx || !this.master) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.applyVolume();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return { ctx: this.ctx, out: this.master };
  }

  setVolume(v: number): void {
    this.volume = Math.min(1, Math.max(0, v));
    this.applyVolume();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    this.applyVolume();
  }

  private applyVolume(): void {
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
  }

  /** One soft note: quick attack, smooth release. */
  tone(midi: number, start: number, seconds: number, wave: Wave = "triangle", level = 0.25): void {
    const { ctx, out } = this.context();
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = midiToFreq(midi);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(level, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(out);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  /** Plays a question's cue and returns its length in seconds. */
  play(cue: AudioCue): number {
    switch (cue.type) {
      case "sequence": {
        const step = cue.midis.length > 2 ? 0.38 : 0.7;
        cue.midis.forEach((m, i) => this.tone(m, i * step, step * 0.95));
        return cue.midis.length * step;
      }
      case "chord": {
        cue.midis.forEach((m) => this.tone(m, 0, 1.4, "sine", 0.18));
        return 1.4;
      }
      case "interval": {
        const [a, b] = cue.midis;
        this.tone(a, 0, 0.65);
        this.tone(b, 0.7, 0.65);
        this.tone(a, 1.5, 1.1, "sine", 0.18);
        this.tone(b, 1.5, 1.1, "sine", 0.18);
        return 2.6;
      }
    }
  }

  /** Short feedback blips: a rising pair for correct, a soft low note for wrong. */
  feedback(correct: boolean): void {
    if (correct) {
      this.tone(76, 0, 0.18, "sine", 0.12);
      this.tone(83, 0.1, 0.25, "sine", 0.12);
    } else {
      this.tone(52, 0, 0.3, "sine", 0.12);
    }
  }
}

export const synth = new Synth();
