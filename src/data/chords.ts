/** Am7 · Dm7 · Fmaj7 · Em7 — the locked Concept C progression. */
export const CHORD_TEMPLATE: readonly (readonly number[])[] = [
  [57, 60, 64, 67],
  [50, 57, 60, 65],
  [53, 57, 60, 64],
  [52, 55, 59, 62],
];

export const CHORD_NAMES = ["Am7", "Dm7", "Fmaj7", "Em7"] as const;

/** Sub roots, one per bar of the progression (A1 D1 F1 E1). */
export const BASS_ROOTS = [33, 26, 29, 28] as const;

export const DEFAULT_GROOVE_PROMPT =
  "Warm analog deep house backing, punchy 909 kick, rolling sub bass, lush Rhodes chords Am7-Dm7-Fmaj7-Em7, crisp hats, club-ready drop at bar 9";

export type VibePreset = {
  id: string;
  name: string;
  bpm: number;
  musicalKey: string;
  prompt: string;
};

export const VIBE_PRESETS: VibePreset[] = [
  {
    id: "deep-house",
    name: "Deep House",
    bpm: 124,
    musicalKey: "A min",
    prompt: DEFAULT_GROOVE_PROMPT,
  },
  {
    id: "popping-funk",
    name: "Popping Funk",
    bpm: 108,
    musicalKey: "D min",
    prompt:
      "Popping funk instrumental, 108 BPM, syncopated bass guitar, tight drums, Rhodes stabs, dry room, no vocals",
  },
  {
    id: "castlog-chill",
    name: "CastLog Chill",
    bpm: 92,
    musicalKey: "C maj",
    prompt:
      "CastLog chill instrumental, 92 BPM, soft electric piano, round sub, brushed kit, late-night and unhurried",
  },
];

export const KEY_OPTIONS = [
  "A min",
  "A# min",
  "B min",
  "C min",
  "C# min",
  "D min",
  "D# min",
  "E min",
  "F min",
  "F# min",
  "G min",
  "G# min",
  "C maj",
  "C# maj",
  "D maj",
  "Eb maj",
  "E maj",
  "F maj",
  "F# maj",
  "G maj",
  "Ab maj",
  "A maj",
  "Bb maj",
  "B maj",
] as const;
