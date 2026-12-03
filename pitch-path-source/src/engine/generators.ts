// generators.ts: builds a round of questions for each game from the difficulty config.
import type { DifficultyConfig } from "./Difficulty.js";
import type { ChoiceQuestion, Question, SequenceQuestion } from "./Question.js";
import {
  INTERVALS, LADDER_LABELS, NATURALS, TRIAD_RECIPES,
  buildScale, buildTriad, intervalName, midiOf, mod12, pcOf, spellingsOf, stepPattern,
  type NoteName, type PitchClass, type ScaleKind, type TriadQuality,
} from "./noteMath.js";

export type GameKind =
  | "higher-lower" | "note-name" | "steps" | "build-scale" | "ear-interval" | "triads";

export const ROUNDS_PER_GAME = 6;

// ---- small random helpers ----

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pick<T>(items: readonly T[]): T {
  const item = items[Math.floor(Math.random() * items.length)];
  if (item === undefined) throw new Error("pick() called on an empty list");
  return item;
}

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

/** The answer plus (count - 1) distinct wrong options, shuffled. */
export function makeOptions(answer: string, pool: readonly string[], count: number): string[] {
  const wrong = shuffle(pool.filter((p) => p !== answer)).slice(0, Math.max(1, count - 1));
  return shuffle([answer, ...wrong]);
}

/** Ascending MIDI notes for a list of pitch classes, starting at a root MIDI note. */
function ascendingMidis(pcs: readonly PitchClass[], startMidi: number): number[] {
  const out: number[] = [];
  let prev = startMidi - 1;
  for (const pc of pcs) {
    let m = startMidi - mod12(startMidi) + pc;
    while (m <= prev) m += 12;
    out.push(m);
    prev = m;
  }
  return out;
}

// ---- Unit 0: Higher or Lower? ----

function higherLower(cfg: DifficultyConfig): ChoiceQuestion {
  const gap = randInt(cfg.minPitchGap, cfg.minPitchGap + 6);
  const low = randInt(55, 72 - gap);
  const firstIsHigher = Math.random() < 0.5;
  const midis: number[] = firstIsHigher ? [low + gap, low] : [low, low + gap];
  const askHigher = cfg.level === "easy" || Math.random() < 0.6;
  const answer = askHigher === firstIsHigher ? "First" : "Second";
  return {
    kind: "choice",
    prompt: `Two tones play. Which one is ${askHigher ? "higher" : "lower"}?`,
    options: ["First", "Second"],
    answer,
    audio: { type: "sequence", midis },
    explain: `The ${firstIsHigher ? "first" : "second"} tone was higher, by ${gap} semitone${gap > 1 ? "s" : ""}.`,
  };
}

// ---- Unit 1: Musical alphabet ----

function noteName(cfg: DifficultyConfig): ChoiceQuestion {
  const naturals = NATURALS as readonly string[];
  const variant = randInt(0, 2);
  const i = randInt(0, 6);
  const note = NATURALS[i] as NoteName;
  if (variant === 0) {
    const next = NATURALS[(i + 1) % 7] as string;
    return {
      kind: "choice",
      prompt: `Which natural note comes right after ${note}?`,
      options: makeOptions(next, naturals, cfg.optionCount),
      answer: next,
      highlight: [pcOf(note)],
      explain: `The alphabet runs A-B-C-D-E-F-G, then repeats. After ${note} comes ${next}.`,
    };
  }
  if (variant === 1) {
    const prev = NATURALS[(i + 6) % 7] as string;
    return {
      kind: "choice",
      prompt: `Which natural note comes right before ${note}?`,
      options: makeOptions(prev, naturals, cfg.optionCount),
      answer: prev,
      explain: `Going down the alphabet, the note before ${note} is ${prev}.`,
    };
  }
  return {
    kind: "choice",
    prompt: "Listen and look at the lit step. Which note is it?",
    options: makeOptions(note, naturals, cfg.optionCount),
    answer: note,
    audio: { type: "sequence", midis: [midiOf(pcOf(note))] },
    highlight: [pcOf(note)],
    hideLabels: true,
    explain: `That step is ${note}. Naturals sit in the main column of the ladder.`,
  };
}

// ---- Unit 2: Accidentals and steps ----

function steps(cfg: DifficultyConfig): ChoiceQuestion {
  const variant = cfg.accidentals ? randInt(0, 2) : randInt(0, 1);
  if (variant === 0) {
    const size = pick([1, 2]);
    const start = randInt(0, 11);
    const end = mod12(start + size);
    const a = LADDER_LABELS[start] as string;
    const b = LADDER_LABELS[end] as string;
    const answer = size === 1 ? "Half step" : "Whole step";
    return {
      kind: "choice",
      prompt: `From ${a} up to ${b}: half step or whole step?`,
      options: ["Half step", "Whole step"],
      answer,
      audio: { type: "sequence", midis: [midiOf(start), midiOf(start) + size] },
      highlight: [start, end],
      explain: `${a} to ${b} is ${size} semitone${size > 1 ? "s" : ""}, so it is a ${answer.toLowerCase()}.`,
    };
  }
  if (variant === 1) {
    const naturalsPc = NATURALS.map(pcOf);
    const start = pick(naturalsPc);
    const up = Math.random() < 0.5;
    const target = mod12(start + (up ? 1 : -1));
    const answer = LADDER_LABELS[target] as string;
    const startName = LADDER_LABELS[start] as string;
    return {
      kind: "choice",
      prompt: `What is a half step ${up ? "above" : "below"} ${startName}?`,
      options: makeOptions(answer, LADDER_LABELS, cfg.optionCount),
      answer,
      audio: { type: "sequence", midis: [midiOf(start), midiOf(start) + (up ? 1 : -1)] },
      highlight: [start],
      explain: `One step ${up ? "up" : "down"} the ladder from ${startName} is ${answer}. E-F and B-C have no note between them.`,
    };
  }
  // Enharmonics
  const blacks = [1, 3, 6, 8, 10];
  const pc = pick(blacks);
  const [sharp, flat] = spellingsOf(pc).sort((x, y) => (x.includes("#") ? -1 : y.includes("#") ? 1 : 0));
  const shown = Math.random() < 0.5 ? sharp : flat;
  const answer = (shown === sharp ? flat : sharp) as string;
  const pool = ["C#", "Db", "D#", "Eb", "F#", "Gb", "G#", "Ab", "A#", "Bb"].filter(
    (n) => n !== shown,
  );
  return {
    kind: "choice",
    prompt: `Which note sounds the same as ${shown}?`,
    options: makeOptions(answer, pool, cfg.optionCount),
    answer,
    audio: { type: "sequence", midis: [midiOf(pc)] },
    explain: `${shown} and ${answer} are enharmonic: two names for the same pitch.`,
  };
}

// ---- Unit 3: Build the Scale ----

function buildScaleQuestion(cfg: DifficultyConfig): SequenceQuestion {
  const kind: ScaleKind = cfg.level === "easy" ? "major" : pick(["major", "minor"] as const);
  const root = pick(kind === "minor" ? minorRoots(cfg) : cfg.keys);
  const notes = buildScale(root, kind);
  const pcs = notes.map(pcOf);
  const rootPc = pcs[0] as PitchClass;
  return {
    kind: "sequence",
    prompt: `Build the ${root} ${kind} scale. Tap the next 6 steps in order.`,
    given: [rootPc],
    expected: pcs,
    pattern: stepPattern(kind),
    playback: { type: "sequence", midis: [...ascendingMidis(pcs, midiOf(rootPc)), midiOf(rootPc) + 12] },
    explain: `${root} ${kind}: ${notes.join(" ")}.`,
  };
}

/** Minor roots that avoid awkward spellings for each level. */
function minorRoots(cfg: DifficultyConfig): NoteName[] {
  return cfg.level === "hard" ? ["A", "E", "B", "D", "G", "C", "F", "F#", "C#"] : ["A", "E", "D"];
}

// ---- Unit 4: Ear Pick (intervals) ----

function earInterval(cfg: DifficultyConfig): ChoiceQuestion {
  const pools: Record<DifficultyConfig["level"], number[]> = {
    easy: [3, 4, 7, 12],
    medium: [2, 3, 4, 5, 7, 12],
    hard: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  };
  const pool = pools[cfg.level];
  const semis = pick(pool);
  const answer = intervalName(semis);
  if (Math.random() < 0.3) {
    // Theory question: semitone count
    return {
      kind: "choice",
      prompt: `How many semitones are in a ${answer.toLowerCase()}?`,
      options: makeOptions(String(semis), pool.map(String), cfg.optionCount),
      answer: String(semis),
      explain: `A ${answer.toLowerCase()} spans ${semis} semitones.`,
    };
  }
  const low = randInt(57, 67);
  return {
    kind: "choice",
    prompt: "Listen to the two notes. Which interval is it?",
    options: makeOptions(answer, pool.map(intervalName), cfg.optionCount),
    answer,
    audio: { type: "interval", midis: [low, low + semis] },
    explain: `${semis} semitones apart: that is a ${answer.toLowerCase()}.`,
  };
}

// ---- Unit 5: Triads ----

function triadQuestion(cfg: DifficultyConfig): Question {
  const qualities: Record<DifficultyConfig["level"], TriadQuality[]> = {
    easy: ["major", "minor"],
    medium: ["major", "minor", "diminished"],
    hard: ["major", "minor", "diminished", "augmented"],
  };
  const pool = qualities[cfg.level];
  const quality = pick(pool);
  const root = pick(cfg.keys);
  const pcs = buildTriad(root, quality);
  const rootPc = pcs[0] as PitchClass;
  const midis = ascendingMidis(pcs, midiOf(rootPc, 55));
  const [third, fifth] = TRIAD_RECIPES[quality];
  if (Math.random() < 0.5) {
    return {
      kind: "sequence",
      prompt: `Build a ${root} ${quality} triad. Tap its 3rd, then its 5th.`,
      given: [rootPc],
      expected: pcs,
      playback: { type: "chord", midis },
      explain: `${quality[0]?.toUpperCase()}${quality.slice(1)} = root + ${third} + ${fifth} semitones: ${pcs
        .map((p) => LADDER_LABELS[p])
        .join(", ")}.`,
    };
  }
  return {
    kind: "choice",
    prompt: "Listen to the chord. What is its quality?",
    options: makeOptions(quality, pool, Math.min(cfg.optionCount, pool.length)),
    answer: quality,
    audio: { type: "chord", midis },
    explain: `That was ${root} ${quality}: a ${third}-semitone third and a ${fifth}-semitone fifth.`,
  };
}

const GENERATORS: Record<GameKind, (cfg: DifficultyConfig) => Question> = {
  "higher-lower": higherLower,
  "note-name": noteName,
  steps,
  "build-scale": buildScaleQuestion,
  "ear-interval": earInterval,
  triads: triadQuestion,
};

/** One full round of questions for a game. */
export function generateRound(kind: GameKind, cfg: DifficultyConfig, count = ROUNDS_PER_GAME): Question[] {
  return Array.from({ length: count }, () => GENERATORS[kind](cfg));
}

// Exported for completeness in docs and tests.
export const ALL_INTERVAL_NAMES = INTERVALS.map((i) => i.name);
