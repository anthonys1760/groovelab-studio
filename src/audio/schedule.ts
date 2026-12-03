import { BASS_ROOTS, CHORD_TEMPLATE } from "../data/chords";
import { secondsPerBar, secondsPerBeat, ticksToSeconds } from "../lib/time";
import { TICKS_PER_BAR, type Clip, type Lane, type MidiNote, type TakeId } from "../types";

export type VoiceName = "kick" | "snare" | "hat" | "openhat" | "bass" | "rhodes" | "pad" | "pluck";

export type ScheduledEvent = {
  laneId: string;
  seconds: number;
  duration: number;
  velocity: number;
  voice: VoiceName;
  pitch?: number;
};

export type ScheduleInput = {
  bpm: number;
  lanes: Lane[];
  clips: Clip[];
  notes: MidiNote[];
  activeTake: TakeId;
};

function laneByColor(lanes: Lane[], color: Lane["color"]): Lane | undefined {
  return lanes.find((lane) => lane.color === color);
}

function clipsFor(clips: Clip[], laneId: string | undefined): Clip[] {
  if (!laneId) return [];
  return clips.filter((clip) => clip.laneId === laneId);
}

export function buildSchedule(input: ScheduleInput): ScheduledEvent[] {
  const events: ScheduledEvent[] = [];
  const beat = secondsPerBeat(input.bpm);
  const bar = secondsPerBar(input.bpm);
  const drums = laneByColor(input.lanes, "drums");
  const bass = laneByColor(input.lanes, "bass");
  const midi = laneByColor(input.lanes, "midi");
  const backing = laneByColor(input.lanes, "backing");

  for (const clip of clipsFor(input.clips, drums?.id)) {
    const drop = clip.name.toLowerCase().includes("drop");
    const startBar = clip.startTick / TICKS_PER_BAR;
    const bars = clip.durationTicks / TICKS_PER_BAR;
    for (let index = 0; index < bars; index += 1) {
      const barIndex = startBar + index;
      for (let step = 0; step < 4; step += 1) {
        const at = (barIndex * 4 + step) * beat;
        if (drop || step % 2 === 0) {
          events.push({
            laneId: drums!.id,
            seconds: at,
            duration: 0.18,
            velocity: drop ? 0.95 : 0.5,
            voice: "kick",
          });
        }
        if (step === 1 || step === 3) {
          events.push({
            laneId: drums!.id,
            seconds: at,
            duration: 0.14,
            velocity: drop ? 0.72 : 0.38,
            voice: "snare",
          });
        }
        for (const half of [0, 0.5]) {
          const open = drop && half === 0.5;
          events.push({
            laneId: drums!.id,
            seconds: at + half * beat,
            duration: open ? 0.16 : 0.04,
            velocity: open ? 0.42 : 0.28,
            voice: open ? "openhat" : "hat",
          });
        }
      }
    }
  }

  for (const clip of clipsFor(input.clips, bass?.id)) {
    const build = clip.name.toLowerCase().includes("build");
    const startBar = clip.startTick / TICKS_PER_BAR;
    const bars = clip.durationTicks / TICKS_PER_BAR;
    const steps = build ? [0, 2] : [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
    for (let index = 0; index < bars; index += 1) {
      const barIndex = startBar + index;
      const pitch = BASS_ROOTS[Math.floor(barIndex) % BASS_ROOTS.length] ?? 33;
      for (const step of steps) {
        events.push({
          laneId: bass!.id,
          seconds: barIndex * bar + step * beat,
          duration: build ? beat * 0.9 : beat * 0.42,
          velocity: build ? 0.7 : 0.85,
          voice: "bass",
          pitch,
        });
      }
    }
  }

  if (midi) {
    for (const note of input.notes) {
      const clip = input.clips.find((item) => item.id === note.clipId && item.laneId === midi.id);
      if (!clip) continue;
      events.push({
        laneId: midi.id,
        seconds: ticksToSeconds(clip.startTick + note.startTick, input.bpm),
        duration: Math.max(0.05, ticksToSeconds(note.durationTicks, input.bpm) * 0.96),
        velocity: Math.max(0.15, Math.min(1, note.velocity / 127)),
        voice: "rhodes",
        pitch: note.pitch,
      });
    }
  }

  if (backing) {
    for (const clip of clipsFor(input.clips, backing.id)) {
      const startBar = clip.startTick / TICKS_PER_BAR;
      const bars = clip.durationTicks / TICKS_PER_BAR;
      for (let index = 0; index < bars; index += 1) {
        const barIndex = startBar + index;
        const chord = CHORD_TEMPLATE[Math.floor(barIndex) % CHORD_TEMPLATE.length] ?? [];
        if (input.activeTake === "A") {
          for (const pitch of chord) {
            events.push({
              laneId: backing.id,
              seconds: barIndex * bar,
              duration: bar * 0.92,
              velocity: 0.42,
              voice: "pad",
              pitch,
            });
          }
        } else {
          for (let step = 0; step < 8; step += 1) {
            const pitch = chord[step % chord.length];
            if (pitch == null) continue;
            events.push({
              laneId: backing.id,
              seconds: barIndex * bar + step * (beat / 2),
              duration: beat * 0.42,
              velocity: 0.55,
              voice: "pluck",
              pitch: pitch + (step % 2 === 0 ? 0 : 12),
            });
          }
        }
      }
    }
  }

  events.sort((a, b) => a.seconds - b.seconds);
  return events;
}

/** Slice project-time events into an export window, optionally looping the region. */
export function sliceForExport(
  events: ScheduledEvent[],
  startSec: number,
  durationSec: number,
  loop: boolean,
  loopDur: number,
): ScheduledEvent[] {
  if (!(durationSec > 0)) return [];
  if (!loop || !(loopDur > 0)) {
    return events
      .filter((event) => event.seconds >= startSec && event.seconds < startSec + durationSec)
      .map((event) => ({ ...event, seconds: event.seconds - startSec }));
  }
  const region = events.filter(
    (event) => event.seconds >= startSec - 1e-6 && event.seconds < startSec + loopDur - 1e-6,
  );
  const out: ScheduledEvent[] = [];
  const reps = Math.ceil(durationSec / loopDur);
  for (let rep = 0; rep < reps; rep += 1) {
    const shift = rep * loopDur;
    for (const event of region) {
      const rel = event.seconds - startSec + shift;
      if (rel >= -1e-6 && rel < durationSec - 1e-4) {
        out.push({ ...event, seconds: Math.max(0, rel) });
      }
    }
  }
  return out;
}

export function scheduleKey(input: ScheduleInput): string {
  const laneKey = input.lanes.map((lane) => `${lane.id}:${lane.color}`).join(",");
  const clipKey = input.clips
    .map((clip) => `${clip.id}:${clip.laneId}:${clip.startTick}:${clip.durationTicks}:${clip.name}`)
    .join(",");
  const noteKey = input.notes
    .map((note) => `${note.id}:${note.clipId}:${note.pitch}:${note.startTick}:${note.durationTicks}:${note.velocity}`)
    .join(",");
  return `${input.bpm}|${input.activeTake}|${laneKey}|${clipKey}|${noteKey}`;
}

export type SoundingEvent = ScheduledEvent & { remaining: number };

/**
 * Events whose note-on already passed `timeSec` but whose duration still covers it.
 * Tone.Part will not retrigger those if Transport starts in the middle of a bar.
 */
export function soundingEvents(events: ScheduledEvent[], timeSec: number): SoundingEvent[] {
  const sounding: SoundingEvent[] = [];
  for (const event of events) {
    const remaining = event.seconds + event.duration - timeSec;
    if (event.seconds < timeSec - 1e-4 && remaining > 0.02) {
      sounding.push({ ...event, remaining });
    }
  }
  return sounding;
}
