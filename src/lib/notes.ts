import type { Clip, MidiNote } from "../types";
import { HIGH_PITCH, LOW_PITCH } from "../types";
import { secondsToTicks } from "./time";

const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
const BLACK = new Set([1, 3, 6, 8, 10]);

export function isBlackPitch(pitch: number): boolean {
  return BLACK.has(((pitch % 12) + 12) % 12);
}

export function noteName(pitch: number): string {
  const pc = ((pitch % 12) + 12) % 12;
  const octave = Math.floor(pitch / 12) - 1;
  return `${NAMES[pc]}${octave}`;
}

const CHORD_TABLE: { name: string; pcs: number[] }[] = [
  { name: "Am7", pcs: [9, 0, 4, 7] },
  { name: "Dm7", pcs: [2, 9, 0, 5] },
  { name: "Fmaj7", pcs: [5, 9, 0, 4] },
  { name: "Em7", pcs: [4, 7, 11, 2] },
  { name: "Cmaj7", pcs: [0, 4, 7, 11] },
  { name: "G7", pcs: [7, 11, 2, 5] },
  { name: "Am", pcs: [9, 0, 4] },
  { name: "Dm", pcs: [2, 5, 9] },
  { name: "F", pcs: [5, 9, 0] },
  { name: "Em", pcs: [4, 7, 11] },
  { name: "C", pcs: [0, 4, 7] },
];

export function pitchClass(pitch: number): number {
  return ((pitch % 12) + 12) % 12;
}

export function chordName(pitches: number[]): string | null {
  if (pitches.length < 3) return null;
  const set = new Set(pitches.map(pitchClass));
  for (const chord of CHORD_TABLE) {
    if (chord.pcs.length === set.size && chord.pcs.every((pc) => set.has(pc))) return chord.name;
  }
  return null;
}

export function soundingCaption(pitches: number[]): string {
  if (pitches.length === 0) return "Keys idle";
  const unique = [...new Set(pitches)].sort((a, b) => a - b);
  const name = chordName(unique);
  const notes = unique.map(noteName).join(" ");
  return name ? `${name} · ${notes} held` : `${notes} held`;
}

/** Pitches in `clip` sounding at the project playhead. */
export function pitchesAtTime(notes: MidiNote[], clip: Clip, timeSec: number, bpm: number): number[] {
  const tick = secondsToTicks(timeSec, bpm);
  const local = tick - clip.startTick;
  if (local < 0 || local >= clip.durationTicks) return [];
  return notes
    .filter(
      (note) =>
        note.clipId === clip.id &&
        local >= note.startTick &&
        local < note.startTick + note.durationTicks,
    )
    .map((note) => note.pitch);
}

export function pitchesInBar(notes: MidiNote[], barIndex: number, ticksPerBar: number): number[] {
  const start = barIndex * ticksPerBar;
  const end = start + ticksPerBar;
  return notes
    .filter((note) => note.startTick < end && note.startTick + note.durationTicks > start)
    .map((note) => note.pitch);
}

export function clipLocalRatio(timeSec: number, bpm: number, clip: Clip): number {
  const tick = secondsToTicks(timeSec, bpm);
  const local = (tick - clip.startTick) / clip.durationTicks;
  if (local < 0) return 0;
  if (local > 1) return 1;
  return local;
}

export function clampPitch(pitch: number): number {
  return Math.min(HIGH_PITCH, Math.max(LOW_PITCH, pitch));
}

/** Computer-key semitone offsets from C of the current octave. */
export const COMPUTER_KEY_OFFSETS: Record<string, number> = {
  KeyA: 0,
  KeyW: 1,
  KeyS: 2,
  KeyE: 3,
  KeyD: 4,
  KeyF: 5,
  KeyT: 6,
  KeyG: 7,
  KeyY: 8,
  KeyH: 9,
  KeyU: 10,
  KeyJ: 11,
  KeyK: 12,
};

export function computerPitch(code: string, octave: number): number | null {
  const offset = COMPUTER_KEY_OFFSETS[code];
  if (offset == null) return null;
  return (octave + 1) * 12 + offset;
}

export const WHITE_KEY_CAPS: { code: string; label: string; offset: number }[] = [
  { code: "A", label: "C", offset: 0 },
  { code: "S", label: "D", offset: 2 },
  { code: "D", label: "E", offset: 4 },
  { code: "F", label: "F", offset: 5 },
  { code: "G", label: "G", offset: 7 },
  { code: "H", label: "A", offset: 9 },
  { code: "J", label: "B", offset: 11 },
  { code: "K", label: "C", offset: 12 },
];

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}
