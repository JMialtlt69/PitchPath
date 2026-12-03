// Settings.ts: user settings saved to localStorage, with safe defaults.
import { isDifficulty, type Difficulty } from "../engine/Difficulty.js";

export type ThemeChoice = "system" | "light" | "dark";

export interface SettingsData {
  theme: ThemeChoice;
  difficulty: Difficulty;
  volume: number;        // 0-1
  muted: boolean;
  reduceMotion: boolean;
  unlockAll: boolean;    // lets intermediate learners skip ahead
}

const STORAGE_KEY = "pitch-path.settings.v1";

export const DEFAULT_SETTINGS: SettingsData = {
  theme: "system",
  difficulty: "easy",
  volume: 0.7,
  muted: false,
  reduceMotion: false,
  unlockAll: false,
};

function isTheme(v: unknown): v is ThemeChoice {
  return v === "system" || v === "light" || v === "dark";
}

export function loadSettings(): SettingsData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const p = JSON.parse(raw) as Partial<Record<keyof SettingsData, unknown>>;
    return {
      theme: isTheme(p.theme) ? p.theme : DEFAULT_SETTINGS.theme,
      difficulty: isDifficulty(p.difficulty) ? p.difficulty : DEFAULT_SETTINGS.difficulty,
      volume: typeof p.volume === "number" ? p.volume : DEFAULT_SETTINGS.volume,
      muted: typeof p.muted === "boolean" ? p.muted : DEFAULT_SETTINGS.muted,
      reduceMotion: typeof p.reduceMotion === "boolean" ? p.reduceMotion : DEFAULT_SETTINGS.reduceMotion,
      unlockAll: typeof p.unlockAll === "boolean" ? p.unlockAll : DEFAULT_SETTINGS.unlockAll,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: SettingsData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* settings are optional; ignore storage failures */
  }
}
