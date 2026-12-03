import type { LaneColor } from "../types";

/** Clip chrome uses tokens only. MIDI headers are on-accent on midi-solid (contrast fix). */
export function clipFrameClass(color: LaneColor, selected: boolean): string {
  if (color === "midi" && selected) {
    return "border-midi-border-selected bg-midi-fill-selected shadow-midi-selected";
  }
  if (color === "midi") return "border-midi-border bg-midi-fill";
  if (color === "drums") return "border-drums-border bg-drums-fill";
  if (color === "bass") return "border-bass-border bg-bass-fill";
  return "border-backing-border bg-backing-fill";
}

export function clipHeaderClass(color: LaneColor): string {
  if (color === "drums") return "bg-drums-solid text-ink-on";
  if (color === "bass") return "bg-bass-solid text-ink-on";
  if (color === "midi") return "bg-midi-solid text-ink-on";
  return "bg-backing-solid text-ink-on";
}

export function waveformVar(color: LaneColor): string {
  if (color === "drums") return "var(--color-drums-waveform)";
  if (color === "bass") return "var(--color-bass-waveform)";
  if (color === "midi") return "var(--color-midi-waveform)";
  return "var(--color-backing-waveform)";
}

export function stripClass(color: LaneColor): string {
  if (color === "drums") return "bg-drums-solid";
  if (color === "bass") return "bg-bass-solid";
  if (color === "midi") return "bg-midi-solid";
  return "bg-backing-solid";
}

export function gainVar(color: LaneColor): string {
  if (color === "drums") return "var(--color-drums-solid)";
  if (color === "bass") return "var(--color-bass-solid)";
  if (color === "midi") return "var(--color-midi-solid)";
  return "var(--color-backing-solid)";
}

export const KEYBOARD_LABELS = new Set([72, 67, 65, 64, 62, 60, 57, 53, 48]);
