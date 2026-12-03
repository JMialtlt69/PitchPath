// Minigame.ts: the shared game contract and the one session class every unit uses.
import type { DifficultyConfig } from "./Difficulty.js";
import { checkAnswer, type PlayerAnswer, type Question } from "./Question.js";
import { generateRound, type GameKind } from "./generators.js";

/** Every minigame follows the same life cycle: start, answer, score, end. */
export interface Minigame<TQuestion> {
  start(config: DifficultyConfig): TQuestion[];
  answer(q: TQuestion, choice: PlayerAnswer): boolean;
  score(): number;
  end(): GameResult;
}

export interface GameResult {
  correct: number;
  total: number;
  xp: number;
  passed: boolean;
}

export const PASS_RATIO = 0.6;
export const XP_PER_CORRECT = 10;

export class GameSession implements Minigame<Question> {
  private questions: Question[] = [];
  private correctCount = 0;
  private answered = 0;
  private config: DifficultyConfig | null = null;

  constructor(public readonly kind: GameKind) {}

  start(config: DifficultyConfig): Question[] {
    this.config = config;
    this.correctCount = 0;
    this.answered = 0;
    this.questions = generateRound(this.kind, config);
    return this.questions;
  }

  answer(q: Question, choice: PlayerAnswer): boolean {
    if (!this.questions.includes(q)) throw new Error("Question is not part of this session");
    const ok = checkAnswer(q, choice);
    this.answered++;
    if (ok) this.correctCount++;
    return ok;
  }

  score(): number {
    return this.correctCount;
  }

  get total(): number {
    return this.questions.length;
  }

  get progress(): number {
    return this.answered;
  }

  end(): GameResult {
    if (!this.config) throw new Error("end() called before start()");
    const total = this.questions.length;
    return {
      correct: this.correctCount,
      total,
      xp: Math.round(this.correctCount * XP_PER_CORRECT * this.config.xpMultiplier),
      passed: total > 0 && this.correctCount / total >= PASS_RATIO,
    };
  }
}
