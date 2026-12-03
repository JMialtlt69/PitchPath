// lessons.ts: all lesson content lives here as data. Adding a unit = adding an entry.
import type { GameKind } from "../engine/generators.js";

export interface Lesson {
  id: string;
  number: string;
  title: string;
  summary: string;
  game: GameKind;
  gameTitle: string;
  article: string[];   // paragraphs; **word** marks a glossary term
  requires: string | null;
}

export const LESSONS: readonly Lesson[] = [
  {
    id: "u0",
    number: "0",
    title: "What is music?",
    summary: "Pitch, high and low, and the beat",
    game: "higher-lower",
    gameTitle: "Higher or Lower?",
    requires: null,
    article: [
      "Music is sound arranged in time. Two ideas carry almost everything: how high or low a sound is, and when it happens.",
      "**Pitch** is how high or low a sound is. A bird's chirp has a high pitch; a bass drum has a low one. Pitch comes from how fast the air vibrates: faster vibration, higher pitch.",
      "Music also has a steady pulse called the **beat**: the thing you tap your foot to. Silence matters too. The gaps between sounds give music its shape.",
      "In this game you will hear two tones. Listen closely and decide which one is higher or lower. You can replay the sound as you learn.",
    ],
  },
  {
    id: "u1",
    number: "1",
    title: "Musical alphabet",
    summary: "The naturals A to G and octaves",
    game: "note-name",
    gameTitle: "Name the Note",
    requires: "u0",
    article: [
      "Notes are named with just seven letters: A, B, C, D, E, F and G. These are the **natural** notes.",
      "After G the alphabet starts again at A, only higher. The distance from one note to the next note with the same name is an **octave**. Two notes an octave apart sound like the same note in different sizes.",
      "On the pitch ladder, low notes sit at the bottom and high notes at the top. Naturals sit in the main column. The ladder starts at C, the usual starting point in music.",
      "In this game you will name naturals by their order in the alphabet and by their place on the ladder.",
    ],
  },
  {
    id: "u2",
    number: "2",
    title: "Accidentals and steps",
    summary: "Sharps, flats, half and whole steps",
    game: "steps",
    gameTitle: "Sharp or Flat?",
    requires: "u1",
    article: [
      "Between most naturals there is one more note. It is named with an **accidental**: a **sharp** (#) raises a note by a half step, and a **flat** (b) lowers it by a half step.",
      "That gives 12 different notes in each octave. The smallest distance between two of them is a **half step** (also called a **semitone**). Two half steps make a **whole step**.",
      "There is no note between E and F, or between B and C. Those pairs are already a half step apart.",
      "One pitch can have two names. C# and Db are the same sound. Names like these are **enharmonic**.",
    ],
  },
  {
    id: "u3",
    number: "3",
    title: "Major and minor scales",
    summary: "Step patterns and building from any note",
    game: "build-scale",
    gameTitle: "Build the Scale",
    requires: "u2",
    article: [
      "A **scale** is a set of notes played in order from a starting note called the **tonic**.",
      "The **major scale** follows the pattern W-W-H-W-W-W-H (W = whole step, H = half step). From C it gives C D E F G A B, using only naturals.",
      "The natural **minor scale** follows W-H-W-W-H-W-W. From A it gives A B C D E F G. Minor often sounds darker than major.",
      "Because a scale is a pattern, you can start it on any note. The ladder wraps around, so after B comes C again. On Easy you build major scales; Medium and Hard add minor.",
    ],
  },
  {
    id: "u4",
    number: "4",
    title: "Intervals",
    summary: "Distances between two notes",
    game: "ear-interval",
    gameTitle: "Ear Pick",
    requires: "u3",
    article: [
      "An **interval** is the distance between two notes, counted in semitones.",
      "Common ones: a minor 3rd is 3 semitones, a major 3rd is 4, a perfect 4th is 5, a perfect 5th is 7, and an octave is 12.",
      "Each interval has its own color. A major 3rd sounds bright. A minor 3rd sounds softer. A perfect 5th sounds open and stable.",
      "In Ear Pick you hear two notes, one after the other and then together. Name the interval. Some rounds ask for the semitone count instead.",
    ],
  },
  {
    id: "u5",
    number: "5",
    title: "Triads",
    summary: "Major, minor, diminished and augmented chords",
    game: "triads",
    gameTitle: "Build the Chord",
    requires: "u4",
    article: [
      "A **triad** is a three-note chord made by stacking two thirds: a root, a 3rd above it, and a 5th above the root.",
      "Major = root + 4 + 7 semitones. Minor = root + 3 + 7. Diminished = root + 3 + 6. Augmented = root + 4 + 8.",
      "Major sounds bright, minor sounds darker, diminished sounds tense, and augmented sounds unsettled.",
      "In this game you either build a triad on the ladder or hear one and name its quality.",
    ],
  },
];

export function getLesson(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}
