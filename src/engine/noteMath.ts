// noteMath.ts: pure music math (pitch classes, spelling, scales, intervals, triads).
// No DOM code here, so it stays easy to test.

export type Letter = "C" | "D" | "E" | "F" | "G" | "A" | "B";
export type NoteName =
  | "C" | "C#" | "Db" | "D" | "D#" | "Eb" | "E" | "F" | "F#" | "Gb"
  | "G" | "G#" | "Ab" | "A" | "A#" | "Bb" | "B";

/** A pitch class is a number 0-11 (C = 0, C# = 1, ... B = 11). */
export type PitchClass = number;

export const SEMITONES_PER_OCTAVE = 12;
export const LETTERS: readonly Letter[] = ["C", "D", "E", "F", "G", "A", "B"];
export const NATURALS: readonly NoteName[] = ["C", "D", "E", "F", "G", "A", "B"];

const LETTER_PC: Record<Letter, PitchClass> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Ladder labels: one per pitch class. */
export const LADDER_LABELS: readonly string[] = [
  "C", "C#/Db", "D", "D#/Eb", "E", "F", "F#/Gb", "G", "G#/Ab", "A", "A#/Bb", "B",
];

export function mod12(n: number): PitchClass {
  return ((n % SEMITONES_PER_OCTAVE) + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE;
}

export function isNatural(pc: PitchClass): boolean {
  return Object.values(LETTER_PC).includes(mod12(pc));
}

/** Pitch class of a spelled note name, e.g. "Bb" -> 10. */
export function pcOf(name: NoteName): PitchClass {
  const letter = name[0] as Letter;
  const accidental = name.slice(1);
  const shift = accidental === "#" ? 1 : accidental === "b" ? -1 : 0;
  return mod12(LETTER_PC[letter] + shift);
}

/** Spell a pitch class on a given letter; throws if it needs a double accidental. */
export function spellOnLetter(pc: PitchClass, letter: Letter): NoteName {
  const diff = mod12(pc - LETTER_PC[letter]);
  if (diff === 0) return letter as NoteName;
  if (diff === 1) return (letter + "#") as NoteName;
  if (diff === 11) return (letter + "b") as NoteName;
  throw new RangeError(`Cannot spell pitch class ${pc} on letter ${letter}`);
}

/** Both common spellings of a pitch class (one name for naturals). */
export function spellingsOf(pc: PitchClass): NoteName[] {
  const p = mod12(pc);
  const names: NoteName[] = [];
  for (const letter of LETTERS) {
    try {
      const n = spellOnLetter(p, letter);
      if (n.length <= 2) names.push(n);
    } catch {
      /* letter cannot carry this pitch */
    }
  }
  // Keep only single-accidental names, drop odd ones like "Cb" or "E#".
  return names.filter((n) => !["Cb", "Fb", "E#", "B#"].includes(n));
}

export function semitonesBetween(a: NoteName, b: NoteName): number {
  return mod12(pcOf(b) - pcOf(a));
}

// ---- Scales -------------------------------------------------------------

export type ScaleKind = "major" | "minor";

/** Step patterns in semitones (W = 2, H = 1). */
export const SCALE_STEPS: Record<ScaleKind, readonly number[]> = {
  major: [2, 2, 1, 2, 2, 2, 1],
  minor: [2, 1, 2, 2, 1, 2, 2],
};

export function stepPattern(kind: ScaleKind): string {
  return SCALE_STEPS[kind].map((s) => (s === 2 ? "W" : "H")).join("-");
}

/** Builds a correctly spelled 7-note scale (each letter used once). */
export function buildScale(root: NoteName, kind: ScaleKind): NoteName[] {
  const startLetter = LETTERS.indexOf(root[0] as Letter);
  const notes: NoteName[] = [root];
  let pc = pcOf(root);
  const steps = SCALE_STEPS[kind];
  for (let i = 0; i < 6; i++) {
    pc = mod12(pc + (steps[i] ?? 0));
    const letter = LETTERS[(startLetter + i + 1) % 7] as Letter;
    notes.push(spellOnLetter(pc, letter));
  }
  return notes;
}

export function buildMajorScale(root: NoteName): NoteName[] {
  return buildScale(root, "major");
}

/** Pitch classes of a scale, in order from the root. */
export function scalePitchClasses(root: NoteName, kind: ScaleKind): PitchClass[] {
  return buildScale(root, kind).map(pcOf);
}

// ---- Intervals ----------------------------------------------------------

export interface IntervalInfo {
  semitones: number;
  name: string;
  short: string;
}

export const INTERVALS: readonly IntervalInfo[] = [
  { semitones: 0, name: "Unison", short: "P1" },
  { semitones: 1, name: "Minor 2nd", short: "m2" },
  { semitones: 2, name: "Major 2nd", short: "M2" },
  { semitones: 3, name: "Minor 3rd", short: "m3" },
  { semitones: 4, name: "Major 3rd", short: "M3" },
  { semitones: 5, name: "Perfect 4th", short: "P4" },
  { semitones: 6, name: "Tritone", short: "TT" },
  { semitones: 7, name: "Perfect 5th", short: "P5" },
  { semitones: 8, name: "Minor 6th", short: "m6" },
  { semitones: 9, name: "Major 6th", short: "M6" },
  { semitones: 10, name: "Minor 7th", short: "m7" },
  { semitones: 11, name: "Major 7th", short: "M7" },
  { semitones: 12, name: "Octave", short: "P8" },
];

export function intervalName(semitones: number): string {
  const found = INTERVALS.find((i) => i.semitones === semitones);
  if (!found) throw new RangeError(`No simple interval has ${semitones} semitones`);
  return found.name;
}

export function intervalSemitones(name: string): number {
  const found = INTERVALS.find((i) => i.name === name || i.short === name);
  if (!found) throw new RangeError(`Unknown interval: ${name}`);
  return found.semitones;
}

// ---- Triads -------------------------------------------------------------

export type TriadQuality = "major" | "minor" | "diminished" | "augmented";

/** Each triad as [third, fifth] in semitones above the root. */
export const TRIAD_RECIPES: Record<TriadQuality, readonly [number, number]> = {
  major: [4, 7],
  minor: [3, 7],
  diminished: [3, 6],
  augmented: [4, 8],
};

export function buildTriad(root: NoteName, quality: TriadQuality): PitchClass[] {
  const [third, fifth] = TRIAD_RECIPES[quality];
  const r = pcOf(root);
  return [r, mod12(r + third), mod12(r + fifth)];
}

// ---- Frequencies --------------------------------------------------------

/** MIDI note number to frequency in Hz (A4 = 69 = 440 Hz). */
export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** MIDI number for a pitch class in the octave starting at C4 (60). */
export function midiOf(pc: PitchClass, octaveBase = 60): number {
  return octaveBase + mod12(pc);
}
