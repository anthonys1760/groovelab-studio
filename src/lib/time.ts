import { PPQ, TICKS_PER_BAR } from "../types";

/** Seconds occupied by one 4/4 bar at `bpm`. */
export function secondsPerBar(bpm: number): number {
  return (60 / bpm) * 4;
}

export function secondsPerBeat(bpm: number): number {
  return 60 / bpm;
}

/** 0-based bar position (bar 1 starts at 0). */
export function secondsToBarFloat(seconds: number, bpm: number): number {
  return seconds / secondsPerBar(bpm);
}

export function ticksToSeconds(ticks: number, bpm: number, ppq = PPQ): number {
  return (ticks / ppq) * (60 / bpm);
}

export function secondsToTicks(seconds: number, bpm: number, ppq = PPQ): number {
  return seconds * (bpm / 60) * ppq;
}

/**
 * `mm:ss.d` with tabular-friendly zero padding.
 * Tenths are rounded so 20.4 stays `00:20.4` despite binary floats.
 */
export function formatTimecode(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const totalTenths = Math.round(safe * 10);
  const minutes = Math.floor(totalTenths / 600);
  const secs = Math.floor(totalTenths / 10) % 60;
  const tenth = totalTenths % 10;
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenth}`;
}

/** One-decimal seconds, e.g. 15.5s. */
export function formatSeconds(seconds: number): string {
  const rounded = Math.round(seconds * 10) / 10;
  return `${rounded.toFixed(1)}s`;
}

/** `m:ss` for take cards. */
export function formatTakeDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

/** Unicode minus so the label matches the studio mock (`−3.2 dB`). */
export function formatDb(db: number): string {
  const rounded = Math.round(db * 10) / 10;
  const abs = Math.abs(rounded).toFixed(1);
  if (rounded < 0) return `−${abs} dB`;
  if (rounded > 0) return `+${abs} dB`;
  return "0.0 dB";
}

/** Inclusive 1-based bars → duration in seconds. */
export function loopDurationSec(startBar: number, endBar: number, bpm: number): number {
  const bars = Math.max(0, endBar - startBar + 1);
  return bars * secondsPerBar(bpm);
}

export function loopStartSeconds(startBar: number, bpm: number): number {
  return (startBar - 1) * secondsPerBar(bpm);
}

export function barRangeLabel(startTick: number, durationTicks: number): string {
  const start = Math.floor(startTick / TICKS_PER_BAR) + 1;
  const end = Math.max(start, Math.ceil((startTick + durationTicks) / TICKS_PER_BAR));
  return `bars ${start}–${end}`;
}

export function ticksPerStep(quantize: "1/4" | "1/8" | "1/16" | "1/32", ppq = PPQ): number {
  const denom = Number(quantize.slice(2));
  return (ppq * 4) / denom;
}

export function floorToStep(tick: number, step: number): number {
  if (step <= 0) return tick;
  return Math.floor(tick / step) * step;
}

export function quantizeTick(tick: number, step: number): number {
  if (step <= 0) return tick;
  return Math.round(tick / step) * step;
}
