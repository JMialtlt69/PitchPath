// glossary.ts: each term is defined once and linked from the lessons.

export interface GlossaryEntry {
  term: string;
  definition: string;
}

export const GLOSSARY: readonly GlossaryEntry[] = [
  { term: "Accidental", definition: "A sharp (#) or flat (b) that raises or lowers a note by a half step." },
  { term: "Beat", definition: "The steady pulse of music; what you tap your foot to." },
  { term: "Enharmonic", definition: "Two names for the same pitch, such as C# and Db." },
  { term: "Flat", definition: "Lowers a note by one half step (b)." },
  { term: "Half step", definition: "The smallest distance between two notes; one semitone." },
  { term: "Interval", definition: "The distance between two notes, counted in semitones." },
  { term: "Major scale", definition: "A scale with the step pattern W-W-H-W-W-W-H." },
  { term: "Minor scale", definition: "The natural minor scale, with the step pattern W-H-W-W-H-W-W." },
  { term: "Natural", definition: "One of the seven lettered notes A-G with no sharp or flat." },
  { term: "Octave", definition: "The distance to the next note with the same name; 12 semitones." },
  { term: "Pitch", definition: "How high or low a sound is." },
  { term: "Scale", definition: "A set of notes in order, starting from the tonic." },
  { term: "Semitone", definition: "Another name for a half step." },
  { term: "Sharp", definition: "Raises a note by one half step (#)." },
  { term: "Tonic", definition: "The starting note of a scale; its home." },
  { term: "Triad", definition: "A three-note chord built from two stacked thirds." },
  { term: "Whole step", definition: "Two half steps." },
];
