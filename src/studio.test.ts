import { describe, expect, it } from "vitest";
import { buildSchedule, sliceForExport, soundingEvents } from "./audio/schedule";
import { blobToBytes, encodeWavPcm16, type PcmBuffer } from "./audio/wav";
import { demoClips, demoLanes, demoNotes } from "./data/demoProject";
import { computeBarWidth } from "./lib/barWidth";
import { exportWindow } from "./lib/exportWindow";
import { clipHeaderClass } from "./lib/laneStyle";
import { chordName, clipLocalRatio, computerPitch, pitchesAtTime } from "./lib/notes";
import { formatTimecode, loopDurationSec, secondsPerBar } from "./lib/time";
import { MockMusicProvider } from "./providers/mockProvider";
import { StableAudioProvider } from "./providers/stableAudio";
import { createInitialState, studioReducer } from "./store/studioReducer";

describe("time", () => {
  it("formats the parked playhead and other tenths", () => {
    expect(formatTimecode(20.4)).toBe("00:20.4");
    expect(formatTimecode(0)).toBe("00:00.0");
    expect(formatTimecode(75.3)).toBe("01:15.3");
  });

  it("measures the 9–16 loop at 124 BPM as about 15.5 seconds", () => {
    expect(loopDurationSec(9, 16, 124)).toBeCloseTo(15.48387, 4);
  });

  it("keeps the playhead's bar when tempo changes", () => {
    const next = studioReducer(createInitialState(), { type: "set-bpm", bpm: 62 });
    expect(next.transport.currentTimeSec).toBeCloseTo(40.8, 4);
    expect(next.transport.bpm).toBe(62);
  });
});

describe("bar width", () => {
  it("divides the lane canvas by the bars in view", () => {
    expect(computeBarWidth(905, 17)).toBeCloseTo(53.235, 2);
  });

  it("falls back to the reference width when the canvas is not measurable", () => {
    expect(computeBarWidth(0, 17)).toBe(54);
    expect(computeBarWidth(-20, 17)).toBe(54);
  });
});

describe("notes", () => {
  const clips = demoClips();
  const notes = demoNotes(clips);
  const clip = clips.find((item) => item.id === "midi-c");
  if (!clip) throw new Error("missing midi-c");

  it("finds Fmaj7 under the 00:20.4 playhead", () => {
    const pitches = pitchesAtTime(notes, clip, 20.4, 124).sort((a, b) => a - b);
    expect(pitches).toEqual([53, 57, 60, 64]);
    expect(chordName(pitches)).toBe("Fmaj7");
    expect(clipLocalRatio(20.4, 124, clip)).toBeCloseTo(0.635, 2);
  });

  it("maps the computer keyboard at octave 4", () => {
    expect(computerPitch("KeyA", 4)).toBe(60);
    expect(computerPitch("KeyK", 4)).toBe(72);
    expect(computerPitch("KeyW", 4)).toBe(61);
  });
});

describe("export window", () => {
  it("repeats the active loop for social lengths and renders the full arrangement from bar 1", () => {
    const social = exportWindow({ length: "15s", bpm: 124, projectBars: 16, loopStartBar: 9, loopEndBar: 16 });
    expect(social.startSec).toBeCloseTo(15.48387, 4);
    expect(social.durationSec).toBe(15);
    expect(social.loop).toBe(true);

    const full = exportWindow({ length: "full", bpm: 124, projectBars: 16, loopStartBar: 9, loopEndBar: 16 });
    expect(full.startSec).toBe(0);
    expect(full.loop).toBe(false);
    expect(full.durationSec).toBeCloseTo(16 * secondsPerBar(124), 4);
  });
});

describe("wav", () => {
  it("writes a 16-bit stereo RIFF at 44.1 kHz", async () => {
    const buffer: PcmBuffer = {
      sampleRate: 44100,
      numberOfChannels: 2,
      length: 2,
      getChannelData: (channel) => Float32Array.from(channel === 0 ? [1, 0] : [-1, 0.5]),
    };
    const bytes = await blobToBytes(encodeWavPcm16(buffer));
    expect(bytes.length).toBe(52);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe("RIFF");
    expect(String.fromCharCode(...bytes.slice(8, 12))).toBe("WAVE");
    expect(view.getUint32(24, true)).toBe(44100);
    expect(view.getUint16(34, true)).toBe(16);
    expect(view.getInt16(44, true)).toBe(32767);
    expect(view.getInt16(46, true)).toBe(-32768);
    expect(view.getInt16(48, true)).toBe(0);
    expect(view.getInt16(50, true)).toBe(16384);
  });
});

describe("schedule", () => {
  const input = {
    bpm: 124,
    lanes: demoLanes(),
    clips: demoClips(),
    notes: demoNotes(),
  };

  it("places a kick on bar 1 and the Am7 Rhodes tone at bar 9", () => {
    const events = buildSchedule({ ...input, activeTake: "A" });
    expect(events.some((event) => event.voice === "kick" && event.seconds === 0)).toBe(true);
    const at = 8 * secondsPerBar(124);
    expect(
      events.some((event) => event.voice === "rhodes" && event.pitch === 57 && Math.abs(event.seconds - at) < 1e-6),
    ).toBe(true);
  });

  it("uses whole-note pads for Take A and eighth-note plucks for Take B", () => {
    const pads = buildSchedule({ ...input, activeTake: "A" }).filter((event) => event.voice === "pad");
    const plucks = buildSchedule({ ...input, activeTake: "B" }).filter((event) => event.voice === "pluck");
    expect(pads).toHaveLength(64);
    expect(plucks).toHaveLength(128);
  });

  it("catches Rhodes and pad notes already sounding at the parked 00:20.4 playhead", () => {
    const events = buildSchedule({ ...input, activeTake: "A" });
    const bar = secondsPerBar(124);
    expect(20.4 % bar).not.toBeCloseTo(0, 1);
    const held = soundingEvents(events, 20.4);
    const rhodes = held.filter((event) => event.voice === "rhodes").map((event) => event.pitch).sort((a, b) => (a ?? 0) - (b ?? 0));
    const pads = held.filter((event) => event.voice === "pad");
    expect(rhodes).toEqual([53, 57, 60, 64]);
    expect(pads).toHaveLength(4);
    expect(held.every((event) => event.remaining > 0.02 && event.remaining < event.duration)).toBe(true);
    expect(soundingEvents(events, 8 * bar).some((event) => event.voice === "rhodes")).toBe(false);
  });

  it("repeats a loop region to fill an export", () => {
    const sliced = sliceForExport(
      [
        {
          laneId: "backing",
          seconds: 0.2,
          duration: 0.1,
          velocity: 0.5,
          voice: "pad",
          pitch: 60,
        },
      ],
      0,
      2.5,
      true,
      1,
    );
    expect(sliced.map((event) => event.seconds)).toEqual([0.2, 1.2, 2.2]);
  });
});

describe("reducer", () => {
  it("toggles mute and allows more than one solo", () => {
    const muted = studioReducer(createInitialState(), { type: "toggle-mute", id: "drums" });
    expect(muted.lanes.find((lane) => lane.id === "drums")?.mute).toBe(true);
    const one = studioReducer(muted, { type: "toggle-solo", id: "drums" });
    const two = studioReducer(one, { type: "toggle-solo", id: "bass" });
    expect(two.lanes.filter((lane) => lane.solo).map((lane) => lane.id)).toEqual(["drums", "bass"]);
  });

  it("clamps the loop and deletes selected notes", () => {
    const looped = studioReducer(createInitialState(), { type: "set-loop-bars", start: 0, end: 99 });
    expect(looped.transport.loopStartBar).toBe(1);
    expect(looped.transport.loopEndBar).toBe(16);
    const seeded = studioReducer(looped, { type: "select-notes", ids: ["midi-c-b0-p57"] });
    const deleted = studioReducer(seeded, { type: "delete-notes", ids: ["midi-c-b0-p57"] });
    expect(deleted.notes.some((note) => note.id === "midi-c-b0-p57")).toBe(false);
  });

  it("nudges the selected clip by a sixteenth", () => {
    const start = createInitialState();
    const clip = start.clips.find((item) => item.id === "midi-c");
    const nudged = studioReducer(start, { type: "nudge-clip", steps: 1, resize: false });
    expect(nudged.clips.find((item) => item.id === "midi-c")?.startTick).toBe((clip?.startTick ?? 0) + 120);
  });

  it("toggles scale highlight independently of the musical key", () => {
    const start = createInitialState();
    expect(start.scaleHighlightOn).toBe(false);
    expect(start.transport.musicalKey).toBe("A min");
    const on = studioReducer(start, { type: "toggle-scale-highlight" });
    expect(on.scaleHighlightOn).toBe(true);
    const keyed = studioReducer(on, { type: "set-key", musicalKey: "C maj" });
    expect(keyed.scaleHighlightOn).toBe(true);
    expect(keyed.transport.musicalKey).toBe("C maj");
    const off = studioReducer(keyed, { type: "toggle-scale-highlight" });
    expect(off.scaleHighlightOn).toBe(false);
    expect(off.transport.musicalKey).toBe("C maj");
  });
});

describe("lane contrast", () => {
  it("paints MIDI clip headers with on-accent text on midi-solid", () => {
    const header = clipHeaderClass("midi");
    expect(header).toContain("bg-midi-solid");
    expect(header).toContain("text-ink-on");
    expect(header).not.toMatch(/#[0-9a-f]{3,8}/i);
  });
});

describe("providers", () => {
  it("returns two mock takes and reports progress", async () => {
    const provider = new MockMusicProvider(2, 0);
    const progress: string[] = [];
    const takes = await provider.generate(
      {
        prompt: "deep house",
        bpm: 124,
        musicalKey: "A min",
        durationSec: 15,
        seedMidi: true,
        midiNoteCount: 16,
        midiBars: 4,
        presetId: "deep-house",
      },
      { onProgress: (take, value) => progress.push(`${take}:${value}`) },
    );
    expect(takes).toHaveLength(2);
    expect(takes.map((take) => take.id)).toEqual(["A", "B"]);
    expect(progress.length).toBeGreaterThan(0);
    expect(provider.capabilities().variantsPerCall).toBe(2);
  });

  it("refuses to generate without a prompt", async () => {
    const provider = new MockMusicProvider(1, 0);
    await expect(
      provider.generate(
        {
          prompt: "   ",
          bpm: 124,
          musicalKey: "A min",
          durationSec: 15,
          seedMidi: false,
          midiNoteCount: 0,
          midiBars: 0,
          presetId: "deep-house",
        },
        { onProgress: () => undefined },
      ),
    ).rejects.toThrow(/groove prompt/i);
  });

  it("keeps Stable Audio behind a server key", async () => {
    const provider = new StableAudioProvider();
    expect(provider.capabilities().variantsPerCall).toBe(1);
    await expect(
      provider.generate(
        {
          prompt: "deep house",
          bpm: 124,
          musicalKey: "A min",
          durationSec: 15,
          seedMidi: false,
          midiNoteCount: 0,
          midiBars: 0,
          presetId: "deep-house",
        },
        { onProgress: () => undefined },
      ),
    ).rejects.toThrow(/STABILITY_API_KEY/);
  });
});
