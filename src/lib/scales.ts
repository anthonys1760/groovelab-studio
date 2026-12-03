/** Project key/scale membership for piano-roll highlighting. Pure music theory. */

export const SCALE_QUALITIES = ["maj", "min"] as const;
export type ScaleQuality = (typeof SCALE_QUALITIES)[number];

/** Ionian (major) and Aeolian (natural minor) intervals from the tonic. */
export const SCALE_INTERVALS: Record<ScaleQuality, readonly number[]> = {
  maj: [0, 2, 4, 5, 7, 9, 11],
  min: [0, 2, 3, 5, 7, 8, 10],
};

export type ParsedMusicalKey = {
  /** Written tonic, e.g. `F#` or `Bb`. */
  root: string;
  rootPc: number;
  quality: ScaleQuality;
  /** Normalized label matching the key selector, e.g. `A min`. */
  label: string;
};

export type ScaleMembership = "root" | "in" | "out";

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"] as const;
type Letter = (typeof LETTERS)[number];

const LETTER_PC: Record<Letter, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

export function pitchClass(pitch: number): number {
  return ((pitch % 12) + 12) % 12;
}

function parseAccidental(raw: string): string {
  if (raw === "#") return "#";
  if (raw === "b") return "b";
  return "";
}

function spellAccidental(semitones: number): string {
  if (semitones === 0) return "";
  if (semitones > 0) return "#".repeat(semitones);
  return "b".repeat(-semitones);
}

/**
 * Parse a selector label such as `A min`, `C maj`, `F# min`, or `Bb maj`.
 * Returns null when the string is not a supported key/scale.
 */
export function parseMusicalKey(musicalKey: string): ParsedMusicalKey | null {
  const match = /^([A-Ga-g])([#b]?)(?:\s+|-)(maj|min|major|minor)$/i.exec(musicalKey.trim());
  if (!match) return null;
  const letter = match[1]?.toUpperCase() as Letter | undefined;
  if (!letter || !(letter in LETTER_PC)) return null;
  const accidental = parseAccidental(match[2] ?? "");
  const qualityRaw = (match[3] ?? "").toLowerCase();
  const quality: ScaleQuality = qualityRaw.startsWith("maj") ? "maj" : "min";
  const root = `${letter}${accidental}`;
  const accidentalDelta = accidental === "#" ? 1 : accidental === "b" ? -1 : 0;
  const rootPc = pitchClass(LETTER_PC[letter] + accidentalDelta);
  return { root, rootPc, quality, label: `${root} ${quality}` };
}

export function scalePitchClasses(musicalKey: string): number[] {
  const parsed = parseMusicalKey(musicalKey);
  if (!parsed) return [];
  return SCALE_INTERVALS[parsed.quality].map((interval) => pitchClass(parsed.rootPc + interval));
}

/**
 * Spell the seven scale degrees with accidentals that match the written tonic
 * (so F# minor is F# G# A B C# D E, not Gb Ab A B Db D E).
 */
export function scaleDegreeNames(musicalKey: string): string[] {
  const parsed = parseMusicalKey(musicalKey);
  if (!parsed) return [];
  const rootLetter = parsed.root[0] as Letter;
  const rootLetterIndex = LETTERS.indexOf(rootLetter);
  return SCALE_INTERVALS[parsed.quality].map((interval, degree) => {
    const letter = LETTERS[(rootLetterIndex + degree) % 7] ?? "C";
    const naturalPc = LETTER_PC[letter];
    const targetPc = pitchClass(parsed.rootPc + interval);
    let delta = targetPc - naturalPc;
    if (delta > 6) delta -= 12;
    if (delta < -6) delta += 12;
    return `${letter}${spellAccidental(delta)}`;
  });
}

export function scaleMembership(pitch: number, musicalKey: string): ScaleMembership {
  const parsed = parseMusicalKey(musicalKey);
  if (!parsed) return "out";
  const pc = pitchClass(pitch);
  if (pc === parsed.rootPc) return "root";
  return SCALE_INTERVALS[parsed.quality].some((interval) => pitchClass(parsed.rootPc + interval) === pc)
    ? "in"
    : "out";
}

export function isScalePitch(pitch: number, musicalKey: string): boolean {
  const membership = scaleMembership(pitch, musicalKey);
  return membership === "root" || membership === "in";
}

export function isScaleRoot(pitch: number, musicalKey: string): boolean {
  return scaleMembership(pitch, musicalKey) === "root";
}

export function scalePitchesInRange(musicalKey: string, low: number, high: number): number[] {
  const pitches: number[] = [];
  for (let pitch = low; pitch <= high; pitch += 1) {
    if (isScalePitch(pitch, musicalKey)) pitches.push(pitch);
  }
  return pitches;
}

export function rootPitchesInRange(musicalKey: string, low: number, high: number): number[] {
  const pitches: number[] = [];
  for (let pitch = low; pitch <= high; pitch += 1) {
    if (isScaleRoot(pitch, musicalKey)) pitches.push(pitch);
  }
  return pitches;
}
