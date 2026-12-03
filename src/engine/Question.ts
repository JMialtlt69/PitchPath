// Question.ts: the question shapes every game uses, as a discriminated union.
import type { PitchClass } from "./noteMath.js";

/** What the audio layer should play for a question. */
export type AudioCue =
  | { type: "sequence"; midis: number[] }   // notes one after another
  | { type: "chord"; midis: number[] }      // notes together
  | { type: "interval"; midis: [number, number] }; // melodic, then together

/** Pick one answer from a list of options. */
export interface ChoiceQuestion {
  kind: "choice";
  prompt: string;
  options: string[];
  answer: string;
  audio?: AudioCue;
  highlight?: PitchClass[];      // ladder steps to light up
  hideLabels?: boolean;          // hide ladder names for "name this step" questions
  explain: string;               // shown after answering
}

/** Tap ladder steps in the right order. */
export interface SequenceQuestion {
  kind: "sequence";
  prompt: string;
  given: PitchClass[];           // steps already filled in (e.g. the root)
  expected: PitchClass[];        // the full correct sequence, including given
  pattern?: string;              // e.g. "W-W-H-W-W-W-H"
  playback: AudioCue;            // played when the answer is checked
  explain: string;
}

export type Question = ChoiceQuestion | SequenceQuestion;

/** Answer a player gives: an option label, or a list of tapped steps. */
export type PlayerAnswer = string | PitchClass[];

export function checkAnswer(q: Question, given: PlayerAnswer): boolean {
  switch (q.kind) {
    case "choice":
      return typeof given === "string" && given === q.answer;
    case "sequence":
      return (
        Array.isArray(given) &&
        given.length === q.expected.length &&
        given.every((pc, i) => pc === q.expected[i])
      );
  }
}
