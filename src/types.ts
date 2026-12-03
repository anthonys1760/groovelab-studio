export const PPQ = 480;
export const TICKS_PER_BAR = PPQ * 4;
export const PROJECT_BARS = 16;
export const BARS_IN_VIEW = 17;
export const LOW_PITCH = 48;
export const HIGH_PITCH = 72;
export const ROLL_ROWS = HIGH_PITCH - LOW_PITCH + 1;

export type TakeId = "A" | "B";
export type ExportLength = "15s" | "30s" | "60s" | "full";
export type Quantize = "1/4" | "1/8" | "1/16" | "1/32";
export type LaneColor = "drums" | "bass" | "midi" | "backing";
export type MidiStatus = "ready" | "connected" | "disconnected" | "no-permission";
export type ProviderId = "mock" | "stable-audio" | "mureka" | "ace-step";

export type Lane = {
  id: string;
  name: string;
  subtitle: string;
  color: LaneColor;
  kind: "audio" | "midi";
  mute: boolean;
  solo: boolean;
  /** Fader position in dB, typically −24…0. */
  gainDb: number;
};

export type Clip = {
  id: string;
  laneId: string;
  name: string;
  startTick: number;
  durationTicks: number;
  waveformSeed: number;
  waveformAmp: number;
};

export type MidiNote = {
  id: string;
  clipId: string;
  pitch: number;
  /** Ticks from the start of the clip. */
  startTick: number;
  durationTicks: number;
  velocity: number;
};

export type Take = {
  id: TakeId;
  durationSec: number;
  seed: number;
  peaks: number[];
  starred: boolean;
};

export type HistoryEntry = {
  id: string;
  label: string;
  takes: number;
};

export type TransportState = {
  isPlaying: boolean;
  isRecording: boolean;
  bpm: number;
  musicalKey: string;
  /** Parked or live transport time, seconds from bar 1. */
  currentTimeSec: number;
  loopOn: boolean;
  /** 1-based inclusive. */
  loopStartBar: number;
  /** 1-based inclusive. */
  loopEndBar: number;
};
