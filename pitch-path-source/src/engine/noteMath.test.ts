import { describe, expect, it } from "vitest";
import {
  buildScale,
  buildTriad,
  intervalName,
  intervalSemitones,
  midiToFreq,
  pcOf,
} from "./noteMath.js";
import type { NoteName } from "./noteMath.js";

describe("buildScale", () => {
  it("builds C major with one of each letter", () => {
    expect(buildScale("C", "major")).toEqual(["C", "D", "E", "F", "G", "A", "B"]);
  });

  it("spells F major with Bb, not A#", () => {
    expect(buildScale("F", "major")).toEqual(["F", "G", "A", "Bb", "C", "D", "E"]);
  });

  it("builds A minor from the natural minor pattern", () => {
    expect(buildScale("A", "minor")).toEqual(["A", "B", "C", "D", "E", "F", "G"]);
  });

  it("uses each letter exactly once in every scale", () => {
    const roots: NoteName[] = ["C", "G", "D", "F", "Bb", "Eb", "B", "F#"];
    for (const root of roots) {
      for (const kind of ["major", "minor"] as const) {
        const letters = buildScale(root, kind).map((n) => n[0]);
        expect(new Set(letters).size).toBe(7);
      }
    }
  });
});

describe("intervals", () => {
  it("maps names to semitones", () => {
    expect(intervalSemitones("Perfect 5th")).toBe(7);
    expect(intervalSemitones("P5")).toBe(7);
    expect(intervalSemitones("Tritone")).toBe(6);
  });

  it("maps semitones back to names", () => {
    expect(intervalName(4)).toBe("Major 3rd");
  });

  it("throws on unknown input", () => {
    expect(() => intervalSemitones("Nonsense")).toThrow(RangeError);
    expect(() => intervalName(13)).toThrow(RangeError);
  });
});

describe("buildTriad", () => {
  it("builds C major as C, E, G", () => {
    expect(buildTriad("C", "major")).toEqual([pcOf("C"), pcOf("E"), pcOf("G")]);
  });

  it("builds A minor as A, C, E", () => {
    expect(buildTriad("A", "minor")).toEqual([pcOf("A"), pcOf("C"), pcOf("E")]);
  });
});

describe("midiToFreq", () => {
  it("tunes A4 (MIDI 69) to 440 Hz", () => {
    expect(midiToFreq(69)).toBeCloseTo(440, 6);
  });
});
