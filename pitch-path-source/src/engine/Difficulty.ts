// Difficulty.ts: one config object per level. Games read it; they never check the level directly.
import type { NoteName } from "./noteMath.js";

export type Difficulty = "easy" | "medium" | "hard";

export interface DifficultyConfig {
  level: Difficulty;
  keys: readonly NoteName[];      // roots allowed for scales and chords
  optionCount: number;            // answer buttons per question
  timerSeconds: number | null;    // null = no timer
  replayLimit: number | null;     // null = unlimited audio replays
  minPitchGap: number;            // Unit 0: smallest gap between two tones
  xpMultiplier: number;
  accidentals: boolean;           // whether sharps/flats appear in note questions
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    level: "easy",
    keys: ["C", "F", "G"],
    optionCount: 3,
    timerSeconds: null,
    replayLimit: null,
    minPitchGap: 5,
    xpMultiplier: 1,
    accidentals: false,
  },
  medium: {
    level: "medium",
    keys: ["C", "F", "G", "D", "A", "Bb", "Eb"],
    optionCount: 4,
    timerSeconds: 20,
    replayLimit: 3,
    minPitchGap: 2,
    xpMultiplier: 1.25,
    accidentals: true,
  },
  hard: {
    level: "hard",
    keys: ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"],
    optionCount: 5,
    timerSeconds: 10,
    replayLimit: 1,
    minPitchGap: 1,
    xpMultiplier: 1.5,
    accidentals: true,
  },
};

export function getConfig(level: Difficulty): DifficultyConfig {
  return DIFFICULTY_CONFIGS[level];
}

export function isDifficulty(value: unknown): value is Difficulty {
  return value === "easy" || value === "medium" || value === "hard";
}
