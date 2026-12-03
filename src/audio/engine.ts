import * as Tone from "tone";
import { buildSchedule, scheduleKey, sliceForExport, soundingEvents, type ScheduledEvent } from "./schedule";
import { unlockAudioContext } from "./unlock";
import { encodeWavPcm16 } from "./wav";
import type { ExportWindow } from "../lib/exportWindow";
import type { Lane, LaneColor, TakeId } from "../types";

export type EngineSnapshot = {
  bpm: number;
  loopOn: boolean;
  loopStartSec: number;
  loopEndSec: number;
  lanes: Lane[];
  clips: Parameters<typeof buildSchedule>[0]["clips"];
  notes: Parameters<typeof buildSchedule>[0]["notes"];
  activeTake: TakeId;
};

type Connect = (color: LaneColor, node: Tone.ToneAudioNode) => void;

type InstrumentRack = {
  trigger: (event: ScheduledEvent, time: number, laneOf: (color: LaneColor) => string | undefined) => void;
};

function createInstruments(connect: Connect): InstrumentRack {
  const kick = new Tone.MembraneSynth({
    pitchDecay: 0.05,
    octaves: 5,
    oscillator: { type: "sine" },
    envelope: { attack: 0.001, decay: 0.24, sustain: 0, release: 0.08 },
  });
  kick.volume.value = -3;
  connect("drums", kick);

  const snare = new Tone.NoiseSynth({
    noise: { type: "white" },
    envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.04 },
  });
  snare.volume.value = -8;
  connect("drums", snare);

  const hatFilter = new Tone.Filter({ type: "highpass", frequency: 7000, Q: 0.7 });
  connect("drums", hatFilter);
  const hat = new Tone.NoiseSynth({
    noise: { type: "white" },
    envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.01 },
  });
  hat.volume.value = -11;
  hat.connect(hatFilter);

  const openFilter = new Tone.Filter({ type: "highpass", frequency: 4500, Q: 0.5 });
  connect("drums", openFilter);
  const openHat = new Tone.NoiseSynth({
    noise: { type: "white" },
    envelope: { attack: 0.001, decay: 0.16, sustain: 0.02, release: 0.08 },
  });
  openHat.volume.value = -14;
  openHat.connect(openFilter);

  const bass = new Tone.Synth({
    oscillator: { type: "sine" },
    envelope: { attack: 0.005, decay: 0.18, sustain: 0.35, release: 0.12 },
  });
  bass.volume.value = -4;
  connect("bass", bass);

  const rhodes = new Tone.PolySynth(Tone.FMSynth, {
    harmonicity: 3.01,
    modulationIndex: 12,
    oscillator: { type: "sine" },
    envelope: { attack: 0.002, decay: 0.4, sustain: 0.18, release: 0.7 },
    modulation: { type: "square" },
    modulationEnvelope: { attack: 0.002, decay: 0.18, sustain: 0, release: 0.2 },
  });
  rhodes.volume.value = -6;
  connect("midi", rhodes);

  const pad = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "triangle" },
    envelope: { attack: 0.06, decay: 0.3, sustain: 0.55, release: 0.5 },
  });
  pad.volume.value = -11;
  connect("backing", pad);

  const pluck = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "square" },
    envelope: { attack: 0.005, decay: 0.16, sustain: 0.05, release: 0.12 },
  });
  pluck.volume.value = -18;
  connect("backing", pluck);

  return {
    trigger(event, time, laneOf) {
      const velocity = Math.max(0.05, Math.min(1, event.velocity));
      if (event.laneId === laneOf("drums")) {
        if (event.voice === "kick") kick.triggerAttackRelease("C2", event.duration, time, velocity);
        else if (event.voice === "snare") snare.triggerAttackRelease(event.duration, time, velocity);
        else if (event.voice === "hat") hat.triggerAttackRelease(event.duration, time, velocity);
        else if (event.voice === "openhat") openHat.triggerAttackRelease(event.duration, time, velocity);
        return;
      }
      if (event.pitch == null) return;
      const note = Tone.Frequency(event.pitch, "midi").toNote();
      if (event.laneId === laneOf("bass") && event.voice === "bass") {
        bass.triggerAttackRelease(note, event.duration, time, velocity);
      } else if (event.laneId === laneOf("midi") && event.voice === "rhodes") {
        rhodes.triggerAttackRelease(note, event.duration, time, velocity);
      } else if (event.laneId === laneOf("backing") && event.voice === "pad") {
        pad.triggerAttackRelease(note, event.duration, time, velocity);
      } else if (event.laneId === laneOf("backing") && event.voice === "pluck") {
        pluck.triggerAttackRelease(note, Math.min(event.duration, 0.22), time, velocity);
      }
    },
  };
}

function laneOf(lanes: Lane[], color: LaneColor): string | undefined {
  return lanes.find((lane) => lane.color === color)?.id;
}

/**
 * One Transport for the arrangement, the piano roll, and take auditioning.
 * Nodes are built on the first gesture. WAV bounce rebuilds the rack offline.
 */
export class StudioEngine {
  private ready = false;
  private snapshot: EngineSnapshot | null = null;
  private limiter: Tone.Limiter | null = null;
  private meter: Tone.Meter | null = null;
  private channels = new Map<string, Tone.Channel>();
  private rack: InstrumentRack | null = null;
  private preview: Tone.PolySynth | null = null;
  private parts: Tone.Part[] = [];
  private partKey = "";
  private loopBound = false;

  isReady(): boolean {
    return this.ready;
  }

  update(snapshot: EngineSnapshot): void {
    this.snapshot = snapshot;
    if (this.ready) this.apply(snapshot);
  }

  async resume(): Promise<void> {
    await unlockAudioContext();
    if (!this.ready) {
      this.limiter = new Tone.Limiter(-3).connect(Tone.getDestination());
      this.meter = new Tone.Meter({ normalRange: true, smoothing: 0.2 });
      this.limiter.connect(this.meter);
      this.bindLoopCatchUp();
      this.ready = true;
    }
    if (this.snapshot) this.apply(this.snapshot);
    this.ensurePreview();
  }

  contextState(): AudioContextState {
    return Tone.getContext().state;
  }

  /** Peak magnitude on the master bus, 0–1. */
  getOutputPeak(): number {
    if (!this.meter) return 0;
    const value = this.meter.getValue();
    if (Array.isArray(value)) return Math.max(0, ...value.map((sample) => Math.abs(sample)));
    return Math.abs(value);
  }

  currentSeconds(): number {
    if (!this.ready) return 0;
    return Tone.getTransport().seconds;
  }

  seek(seconds: number): void {
    if (!this.ready) return;
    const next = Math.max(0, seconds);
    Tone.getTransport().seconds = next;
    if (Tone.getTransport().state === "started") this.triggerSoundingAt(next);
  }

  play(): void {
    if (!this.ready) return;
    const transport = Tone.getTransport();
    const seconds = Math.max(0, transport.seconds);
    transport.start();
    this.triggerSoundingAt(seconds);
  }

  pause(): void {
    if (!this.ready) return;
    Tone.getTransport().pause();
  }

  noteOn(pitch: number, velocity = 0.85): void {
    if (!this.preview) return;
    this.preview.triggerAttack(Tone.Frequency(pitch, "midi").toNote(), Tone.now(), velocity);
  }

  noteOff(pitch: number): void {
    if (!this.preview) return;
    this.preview.triggerRelease(Tone.Frequency(pitch, "midi").toNote(), Tone.now());
  }

  async exportWav(snapshot: EngineSnapshot, exportWindow: ExportWindow): Promise<Blob> {
    const schedule = buildSchedule({
      bpm: snapshot.bpm,
      lanes: snapshot.lanes,
      clips: snapshot.clips,
      notes: snapshot.notes,
      activeTake: snapshot.activeTake,
    });
    const events = sliceForExport(
      schedule,
      exportWindow.startSec,
      exportWindow.durationSec,
      exportWindow.loop,
      exportWindow.loopDur,
    );
    const duration = Math.max(0.5, exportWindow.durationSec);
    const rendered = await Tone.Offline(
      () => {
        const limiter = new Tone.Limiter(-3).toDestination();
        const channels = this.makeChannels(limiter, snapshot.lanes);
        const rack = createInstruments((color, node) => {
          const id = laneOf(snapshot.lanes, color);
          const channel = id ? channels.get(id) : undefined;
          if (channel) node.connect(channel);
        });
        const start = Tone.now();
        for (const event of events) {
          rack.trigger(event, start + event.seconds, (color) => laneOf(snapshot.lanes, color));
        }
      },
      duration,
      2,
      44100,
    );
    const audioBuffer = rendered.get();
    if (!audioBuffer) throw new Error("Bounce produced an empty buffer.");
    return encodeWavPcm16(audioBuffer);
  }

  private apply(snapshot: EngineSnapshot): void {
    const transport = Tone.getTransport();
    transport.bpm.value = snapshot.bpm;
    const loopStart = Math.max(0, snapshot.loopStartSec);
    const loopEnd = Math.max(loopStart + 0.05, snapshot.loopEndSec);
    transport.loop = snapshot.loopOn;
    transport.loopStart = loopStart;
    transport.loopEnd = loopEnd;
    if (!this.limiter) return;
    this.syncMix(snapshot.lanes);
    this.ensureRack();
    this.ensurePreview();
    const key = scheduleKey({
      bpm: snapshot.bpm,
      lanes: snapshot.lanes,
      clips: snapshot.clips,
      notes: snapshot.notes,
      activeTake: snapshot.activeTake,
    });
    if (key === this.partKey) return;
    this.partKey = key;
    this.rearm(snapshot);
  }

  private makeChannels(destination: Tone.InputNode, lanes: Lane[]): Map<string, Tone.Channel> {
    const anySolo = lanes.some((lane) => lane.solo);
    const channels = new Map<string, Tone.Channel>();
    for (const lane of lanes) {
      const channel = new Tone.Channel({ volume: lane.gainDb });
      channel.mute = lane.mute || (anySolo && !lane.solo);
      channel.connect(destination);
      channels.set(lane.id, channel);
    }
    return channels;
  }

  private syncMix(lanes: Lane[]): void {
    if (!this.limiter) return;
    const anySolo = lanes.some((lane) => lane.solo);
    for (const lane of lanes) {
      let channel = this.channels.get(lane.id);
      if (!channel) {
        channel = new Tone.Channel({ volume: lane.gainDb });
        channel.connect(this.limiter);
        this.channels.set(lane.id, channel);
      }
      channel.volume.value = lane.gainDb;
      channel.mute = lane.mute || (anySolo && !lane.solo);
    }
  }

  private ensureRack(): void {
    if (this.rack || !this.limiter) return;
    this.rack = createInstruments((color, node) => {
      const id = this.snapshot ? laneOf(this.snapshot.lanes, color) : undefined;
      const channel = id ? this.channels.get(id) : undefined;
      if (channel) node.connect(channel);
      else if (this.limiter) node.connect(this.limiter);
    });
  }

  private ensurePreview(): void {
    if (this.preview || !this.limiter || !this.snapshot) return;
    this.preview = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3.01,
      modulationIndex: 12,
      oscillator: { type: "sine" },
      envelope: { attack: 0.002, decay: 0.35, sustain: 0.15, release: 0.45 },
      modulation: { type: "square" },
      modulationEnvelope: { attack: 0.002, decay: 0.16, sustain: 0, release: 0.15 },
    });
    this.preview.volume.value = -8;
    const midiId = laneOf(this.snapshot.lanes, "midi");
    const midiChannel = midiId ? this.channels.get(midiId) : undefined;
    this.preview.connect(midiChannel ?? this.limiter);
  }

  private bindLoopCatchUp(): void {
    if (this.loopBound) return;
    Tone.getTransport().on("loop", this.onTransportLoop);
    this.loopBound = true;
  }

  private onTransportLoop = (): void => {
    const snapshot = this.snapshot;
    if (!snapshot?.loopOn) return;
    this.triggerSoundingAt(snapshot.loopStartSec);
  };

  /**
   * Tone.Part only fires note-ons. Starting at 00:20.4 sits inside bar-length
   * Rhodes / pad notes whose attacks already passed, so catch them up.
   */
  triggerSoundingAt(seconds: number): void {
    const snapshot = this.snapshot;
    const rack = this.rack;
    if (!snapshot || !rack) return;
    const held = soundingEvents(
      buildSchedule({
        bpm: snapshot.bpm,
        lanes: snapshot.lanes,
        clips: snapshot.clips,
        notes: snapshot.notes,
        activeTake: snapshot.activeTake,
      }),
      seconds,
    );
    if (held.length === 0) return;
    const now = Tone.now();
    for (const event of held) {
      rack.trigger({ ...event, duration: event.remaining }, now, (color) => laneOf(snapshot.lanes, color));
    }
  }

  private rearm(snapshot: EngineSnapshot): void {
    for (const part of this.parts) part.dispose();
    this.parts = [];
    const rack = this.rack;
    if (!rack) return;
    const events = buildSchedule({
      bpm: snapshot.bpm,
      lanes: snapshot.lanes,
      clips: snapshot.clips,
      notes: snapshot.notes,
      activeTake: snapshot.activeTake,
    });
    if (events.length === 0) return;
    const part = new Tone.Part((time, event: ScheduledEvent) => {
      rack.trigger(event, time, (color) => laneOf(snapshot.lanes, color));
    }, events.map((event) => ({ ...event, time: event.seconds })));
    part.start(0);
    this.parts = [part];
  }
}

const globalEngine = globalThis as typeof globalThis & { __groovelabEngine?: StudioEngine };

export function getEngine(): StudioEngine {
  if (!globalEngine.__groovelabEngine) globalEngine.__groovelabEngine = new StudioEngine();
  return globalEngine.__groovelabEngine;
}
