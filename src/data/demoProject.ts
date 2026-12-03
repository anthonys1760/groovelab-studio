import { CHORD_TEMPLATE } from "./chords";
import { waveformPeaks } from "../lib/waveform";
import {
  PROJECT_BARS,
  TICKS_PER_BAR,
  type Clip,
  type HistoryEntry,
  type Lane,
  type MidiNote,
  type Take,
} from "../types";

const BAR = TICKS_PER_BAR;

function midiClip(id: string, startBar: number): Clip {
  return {
    id,
    laneId: "midi",
    name: "Am7 · Dm7 · Fmaj7 · Em7",
    startTick: startBar * BAR,
    durationTicks: 4 * BAR,
    waveformSeed: 1,
    waveformAmp: 1,
  };
}

export function demoLanes(): Lane[] {
  return [
    {
      id: "drums",
      name: "Drums · 909",
      subtitle: "Audio · stem",
      color: "drums",
      kind: "audio",
      mute: false,
      solo: false,
      gainDb: -3.2,
    },
    {
      id: "bass",
      name: "Sub Bass",
      subtitle: "Audio · stem",
      color: "bass",
      kind: "audio",
      mute: false,
      solo: false,
      gainDb: -5.8,
    },
    {
      id: "midi",
      name: "MIDI Chords · Rhodes",
      subtitle: "MIDI · Rhodes",
      color: "midi",
      kind: "midi",
      mute: false,
      solo: false,
      gainDb: -7,
    },
    {
      id: "backing",
      name: "AI Backing",
      subtitle: "Audio · AI · 2 takes",
      color: "backing",
      kind: "audio",
      mute: false,
      solo: false,
      gainDb: -4.4,
    },
  ];
}

export function demoClips(): Clip[] {
  return [
    {
      id: "drums-intro",
      laneId: "drums",
      name: "909 · Intro",
      startTick: 0,
      durationTicks: 8 * BAR,
      waveformSeed: 3,
      waveformAmp: 0.5,
    },
    {
      id: "drums-drop",
      laneId: "drums",
      name: "909 · Drop",
      startTick: 8 * BAR,
      durationTicks: 8 * BAR,
      waveformSeed: 5,
      waveformAmp: 0.95,
    },
    {
      id: "bass-build",
      laneId: "bass",
      name: "Sub · Build",
      startTick: 4 * BAR,
      durationTicks: 4 * BAR,
      waveformSeed: 11,
      waveformAmp: 0.55,
    },
    {
      id: "bass-drop",
      laneId: "bass",
      name: "Sub Bass · Drop",
      startTick: 8 * BAR,
      durationTicks: 8 * BAR,
      waveformSeed: 13,
      waveformAmp: 0.9,
    },
    midiClip("midi-a", 0),
    midiClip("midi-b", 4),
    midiClip("midi-c", 8),
    midiClip("midi-d", 12),
    {
      id: "backing-bed",
      laneId: "backing",
      name: "AI Backing",
      startTick: 0,
      durationTicks: PROJECT_BARS * BAR,
      waveformSeed: 7,
      waveformAmp: 0.85,
    },
  ];
}

export function demoNotes(clips: Clip[] = demoClips()): MidiNote[] {
  const notes: MidiNote[] = [];
  for (const clip of clips) {
    if (clip.laneId !== "midi") continue;
    const bars = Math.round(clip.durationTicks / BAR);
    for (let bar = 0; bar < bars; bar += 1) {
      const chord = CHORD_TEMPLATE[bar % CHORD_TEMPLATE.length] ?? [];
      for (const pitch of chord) {
        notes.push({
          id: `${clip.id}-b${bar}-p${pitch}`,
          clipId: clip.id,
          pitch,
          startTick: bar * BAR,
          durationTicks: BAR,
          velocity: 96,
        });
      }
    }
  }
  return notes;
}

export function demoTakes(): Record<"A" | "B", Take> {
  return {
    A: { id: "A", durationSec: 108, seed: 7, peaks: waveformPeaks(7, 6, 1, true), starred: true },
    B: { id: "B", durationSec: 112, seed: 19, peaks: waveformPeaks(19, 6, 1, true), starred: false },
  };
}

export function demoHistory(): HistoryEntry[] {
  return [{ id: "hist-funk-2", label: "Popping Funk #2 · 108 BPM", takes: 2 }];
}
