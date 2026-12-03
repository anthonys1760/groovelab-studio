import { VIBE_PRESETS } from "../data/chords";
import { demoClips, demoHistory, demoLanes, demoNotes, demoTakes } from "../data/demoProject";
import { DEFAULT_GROOVE_PROMPT } from "../data/chords";
import { clamp } from "../lib/math";
import { secondsPerBar, secondsToBarFloat, ticksPerStep } from "../lib/time";
import {
  PROJECT_BARS,
  TICKS_PER_BAR,
  type Clip,
  type ExportLength,
  type HistoryEntry,
  type Lane,
  type LaneColor,
  type MidiNote,
  type MidiStatus,
  type ProviderId,
  type Quantize,
  type Take,
  type TakeId,
  type TransportState,
} from "../types";

export const DEFAULT_SPLIT = 462 / (462 + 406);
const GAIN_MIN = -12;
const GAIN_MAX = 0;
const MAX_TICK = PROJECT_BARS * TICKS_PER_BAR;

export type StudioState = {
  projectName: string;
  transport: TransportState;
  exportLength: ExportLength;
  exporting: boolean;
  exportMessage: string | null;
  composerOpen: boolean;
  lanes: Lane[];
  clips: Clip[];
  notes: MidiNote[];
  selectedLaneId: string;
  selectedClipId: string;
  selectedNoteIds: string[];
  activeTake: TakeId;
  takes: Record<TakeId, Take>;
  prompt: string;
  lyrics: string;
  lyricsOpen: boolean;
  instrumental: boolean;
  seedFromMidi: boolean;
  seedTakeId: TakeId | null;
  presetId: string;
  providerId: ProviderId;
  generating: boolean;
  generateProgress: Record<TakeId, number>;
  generateError: string | null;
  history: HistoryEntry[];
  computerPianoOn: boolean;
  /** Highlight in-scale / root lanes on the piano roll for the project key. */
  scaleHighlightOn: boolean;
  octave: number;
  quantize: Quantize;
  /** When on, transport loop follows the selected MIDI clip. */
  clipLoopOn: boolean;
  arrangementLoop: { start: number; end: number };
  midiStatus: MidiStatus;
  heldPitches: number[];
  split: number;
};

export function createInitialState(composerOpen = true): StudioState {
  const clips = demoClips();
  return {
    projectName: "Midnight Deep House #4",
    transport: {
      isPlaying: false,
      isRecording: false,
      bpm: 124,
      musicalKey: "A min",
      currentTimeSec: 20.4,
      loopOn: true,
      loopStartBar: 9,
      loopEndBar: 16,
    },
    exportLength: "15s",
    exporting: false,
    exportMessage: null,
    composerOpen,
    lanes: demoLanes(),
    clips,
    notes: demoNotes(clips),
    selectedLaneId: "midi",
    selectedClipId: "midi-c",
    selectedNoteIds: [],
    activeTake: "A",
    takes: demoTakes(),
    prompt: DEFAULT_GROOVE_PROMPT,
    lyrics: "",
    lyricsOpen: false,
    instrumental: true,
    seedFromMidi: true,
    seedTakeId: null,
    presetId: "deep-house",
    providerId: "mock",
    generating: false,
    generateProgress: { A: 0, B: 0 },
    generateError: null,
    history: demoHistory(),
    computerPianoOn: true,
    scaleHighlightOn: false,
    octave: 4,
    quantize: "1/16",
    clipLoopOn: false,
    arrangementLoop: { start: 9, end: 16 },
    midiStatus: "ready",
    heldPitches: [],
    split: DEFAULT_SPLIT,
  };
}

export type StudioAction =
  | { type: "set-project-name"; name: string }
  | { type: "set-playing"; playing: boolean }
  | { type: "toggle-record" }
  | { type: "toggle-loop" }
  | { type: "set-loop-bars"; start: number; end: number }
  | { type: "set-time"; seconds: number }
  | { type: "set-bpm"; bpm: number }
  | { type: "set-key"; musicalKey: string }
  | { type: "set-composer"; open: boolean }
  | { type: "toggle-composer" }
  | { type: "set-export-length"; length: ExportLength }
  | { type: "export-start" }
  | { type: "export-done"; message: string }
  | { type: "export-error"; message: string }
  | { type: "select-lane"; id: string }
  | { type: "select-clip"; id: string }
  | { type: "toggle-mute"; id: string }
  | { type: "toggle-solo"; id: string }
  | { type: "set-gain"; id: string; gainDb: number }
  | { type: "move-clip"; id: string; startTick: number }
  | { type: "resize-clip"; id: string; durationTicks: number }
  | { type: "nudge-clip"; steps: number; resize: boolean }
  | { type: "set-take"; take: TakeId }
  | { type: "set-prompt"; prompt: string }
  | { type: "set-lyrics"; lyrics: string }
  | { type: "toggle-lyrics" }
  | { type: "toggle-instrumental" }
  | { type: "toggle-seed" }
  | { type: "set-preset"; id: string }
  | { type: "set-provider"; id: ProviderId }
  | { type: "generate-start" }
  | { type: "generate-progress"; take: TakeId; progress: number }
  | { type: "generate-success"; takes: Take[]; historyLabel: string }
  | { type: "generate-error"; message: string }
  | { type: "star-take"; take: TakeId }
  | { type: "extend-take"; take: TakeId }
  | { type: "use-seed"; take: TakeId }
  | { type: "set-octave"; octave: number }
  | { type: "toggle-computer-piano" }
  | { type: "toggle-scale-highlight" }
  | { type: "cycle-quantize" }
  | { type: "toggle-clip-loop" }
  | { type: "add-note"; note: MidiNote }
  | { type: "delete-notes"; ids: string[] }
  | { type: "update-notes"; notes: MidiNote[] }
  | { type: "select-notes"; ids: string[] }
  | { type: "nudge-notes"; tickSteps: number; pitchSteps: number; resize: boolean }
  | { type: "hold-pitch"; pitch: number }
  | { type: "release-pitch"; pitch: number }
  | { type: "release-all-pitches" }
  | { type: "set-midi-status"; status: MidiStatus }
  | { type: "set-split"; split: number }
  | { type: "add-lane" };

const QUANTIZE_CYCLE: Quantize[] = ["1/4", "1/8", "1/16", "1/32"];
const LANE_COLORS: LaneColor[] = ["drums", "bass", "midi", "backing"];

function withTransport(state: StudioState, patch: Partial<TransportState>): StudioState {
  return { ...state, transport: { ...state.transport, ...patch } };
}

function clampLoop(start: number, end: number): { start: number; end: number } {
  const safeStart = clamp(Math.round(start), 1, PROJECT_BARS);
  const safeEnd = clamp(Math.round(end), safeStart, PROJECT_BARS);
  return { start: safeStart, end: safeEnd };
}

function applyBpm(state: StudioState, bpm: number): StudioState {
  const next = Math.round(clamp(bpm, 40, 240) * 10) / 10;
  const bar = secondsToBarFloat(state.transport.currentTimeSec, state.transport.bpm);
  return withTransport(state, { bpm: next, currentTimeSec: bar * secondsPerBar(next) });
}

export function studioReducer(state: StudioState, action: StudioAction): StudioState {
  switch (action.type) {
    case "set-project-name": {
      const name = action.name.trim();
      if (!name) return state;
      return { ...state, projectName: name.slice(0, 80) };
    }
    case "set-playing":
      return withTransport(state, { isPlaying: action.playing });
    case "toggle-record":
      return withTransport(state, { isRecording: !state.transport.isRecording });
    case "toggle-loop":
      return withTransport(state, { loopOn: !state.transport.loopOn });
    case "set-loop-bars": {
      const loop = clampLoop(action.start, action.end);
      return {
        ...withTransport(state, { loopOn: true, loopStartBar: loop.start, loopEndBar: loop.end }),
        arrangementLoop: state.clipLoopOn ? state.arrangementLoop : loop,
      };
    }
    case "set-time":
      return withTransport(state, { currentTimeSec: Math.max(0, action.seconds) });
    case "set-bpm":
      return applyBpm(state, action.bpm);
    case "set-key":
      return withTransport(state, { musicalKey: action.musicalKey });
    case "set-composer":
      return { ...state, composerOpen: action.open };
    case "toggle-composer":
      return { ...state, composerOpen: !state.composerOpen };
    case "set-export-length":
      return { ...state, exportLength: action.length, exportMessage: null };
    case "export-start":
      return { ...state, exporting: true, exportMessage: null };
    case "export-done":
      return { ...state, exporting: false, exportMessage: action.message };
    case "export-error":
      return { ...state, exporting: false, exportMessage: action.message };
    case "select-lane":
      return { ...state, selectedLaneId: action.id };
    case "select-clip":
      return {
        ...state,
        selectedClipId: action.id,
        selectedLaneId: state.clips.find((clip) => clip.id === action.id)?.laneId ?? state.selectedLaneId,
        selectedNoteIds: action.id === state.selectedClipId ? state.selectedNoteIds : [],
      };
    case "toggle-mute":
      return {
        ...state,
        lanes: state.lanes.map((lane) => (lane.id === action.id ? { ...lane, mute: !lane.mute } : lane)),
      };
    case "toggle-solo":
      return {
        ...state,
        lanes: state.lanes.map((lane) => (lane.id === action.id ? { ...lane, solo: !lane.solo } : lane)),
      };
    case "set-gain":
      return {
        ...state,
        lanes: state.lanes.map((lane) =>
          lane.id === action.id ? { ...lane, gainDb: clamp(action.gainDb, GAIN_MIN, GAIN_MAX) } : lane,
        ),
      };
    case "move-clip":
      return {
        ...state,
        clips: state.clips.map((clip) => {
          if (clip.id !== action.id) return clip;
          const step = ticksPerStep("1/16");
          const startTick = clamp(Math.round(action.startTick / step) * step, 0, MAX_TICK - step);
          return { ...clip, startTick };
        }),
      };
    case "resize-clip":
      return {
        ...state,
        clips: state.clips.map((clip) => {
          if (clip.id !== action.id) return clip;
          const step = ticksPerStep("1/16");
          const durationTicks = clamp(Math.round(action.durationTicks / step) * step, step, MAX_TICK);
          return { ...clip, durationTicks };
        }),
      };
    case "nudge-clip": {
      const clip = state.clips.find((item) => item.id === state.selectedClipId);
      if (!clip) return state;
      const step = ticksPerStep("1/16");
      if (action.resize) {
        return studioReducer(state, {
          type: "resize-clip",
          id: clip.id,
          durationTicks: clip.durationTicks + action.steps * step,
        });
      }
      return studioReducer(state, {
        type: "move-clip",
        id: clip.id,
        startTick: clip.startTick + action.steps * step,
      });
    }
    case "set-take":
      return { ...state, activeTake: action.take };
    case "set-prompt":
      return { ...state, prompt: action.prompt.slice(0, 400) };
    case "set-lyrics":
      return { ...state, lyrics: action.lyrics.slice(0, 800) };
    case "toggle-lyrics":
      return { ...state, lyricsOpen: !state.lyricsOpen };
    case "toggle-instrumental": {
      const instrumental = !state.instrumental;
      return { ...state, instrumental, lyricsOpen: instrumental ? false : true };
    }
    case "toggle-seed":
      return { ...state, seedFromMidi: !state.seedFromMidi };
    case "set-preset": {
      const preset = VIBE_PRESETS.find((item) => item.id === action.id);
      if (!preset) return state;
      const previous = VIBE_PRESETS.find((item) => item.id === state.presetId);
      const keepPrompt = state.prompt !== previous?.prompt && state.prompt.trim().length > 0;
      return {
        ...applyBpm(state, preset.bpm),
        presetId: preset.id,
        prompt: keepPrompt ? state.prompt : preset.prompt,
        transport: {
          ...applyBpm(state, preset.bpm).transport,
          musicalKey: preset.musicalKey,
        },
      };
    }
    case "set-provider":
      return { ...state, providerId: action.id, generateError: null };
    case "generate-start":
      return {
        ...state,
        generating: true,
        generateError: null,
        generateProgress: { A: 0, B: 0 },
      };
    case "generate-progress":
      return {
        ...state,
        generateProgress: { ...state.generateProgress, [action.take]: action.progress },
      };
    case "generate-success": {
      const takes = { ...state.takes };
      for (const take of action.takes) takes[take.id] = take;
      const entry: HistoryEntry = {
        id: `hist-${action.takes[0]?.seed ?? "x"}-${state.history.length}`,
        label: action.historyLabel,
        takes: action.takes.length,
      };
      return {
        ...state,
        generating: false,
        generateProgress: { A: 1, B: 1 },
        takes,
        activeTake: "A",
        history: [entry, ...state.history].slice(0, 6),
      };
    }
    case "generate-error":
      return { ...state, generating: false, generateError: action.message };
    case "star-take":
      return {
        ...state,
        takes: {
          ...state.takes,
          [action.take]: { ...state.takes[action.take], starred: !state.takes[action.take].starred },
        },
      };
    case "extend-take":
      return {
        ...state,
        takes: {
          ...state.takes,
          [action.take]: {
            ...state.takes[action.take],
            durationSec: state.takes[action.take].durationSec + 8,
          },
        },
        exportMessage: `Extend queued for Take ${action.take}`,
      };
    case "use-seed":
      return {
        ...state,
        seedTakeId: action.take,
        seedFromMidi: true,
        exportMessage: `Next generate seeds from Take ${action.take}`,
      };
    case "set-octave":
      return { ...state, octave: clamp(Math.round(action.octave), 1, 6) };
    case "toggle-computer-piano":
      return { ...state, computerPianoOn: !state.computerPianoOn, heldPitches: [] };
    case "toggle-scale-highlight":
      return { ...state, scaleHighlightOn: !state.scaleHighlightOn };
    case "cycle-quantize": {
      const index = QUANTIZE_CYCLE.indexOf(state.quantize);
      const quantize = QUANTIZE_CYCLE[(index + 1) % QUANTIZE_CYCLE.length] ?? "1/16";
      return { ...state, quantize };
    }
    case "toggle-clip-loop": {
      if (state.clipLoopOn) {
        const loop = state.arrangementLoop;
        return {
          ...withTransport(state, { loopStartBar: loop.start, loopEndBar: loop.end, loopOn: true }),
          clipLoopOn: false,
        };
      }
      const clip = state.clips.find((item) => item.id === state.selectedClipId);
      if (!clip) return { ...state, clipLoopOn: true };
      const start = Math.floor(clip.startTick / TICKS_PER_BAR) + 1;
      const end = Math.max(start, Math.ceil((clip.startTick + clip.durationTicks) / TICKS_PER_BAR));
      const loop = clampLoop(start, end);
      return {
        ...withTransport(state, { loopOn: true, loopStartBar: loop.start, loopEndBar: loop.end }),
        clipLoopOn: true,
        arrangementLoop: { start: state.transport.loopStartBar, end: state.transport.loopEndBar },
      };
    }
    case "add-note":
      return { ...state, notes: [...state.notes, action.note], selectedNoteIds: [action.note.id] };
    case "delete-notes": {
      const ids = new Set(action.ids);
      return {
        ...state,
        notes: state.notes.filter((note) => !ids.has(note.id)),
        selectedNoteIds: state.selectedNoteIds.filter((id) => !ids.has(id)),
      };
    }
    case "update-notes": {
      const map = new Map(action.notes.map((note) => [note.id, note]));
      return { ...state, notes: state.notes.map((note) => map.get(note.id) ?? note) };
    }
    case "select-notes":
      return { ...state, selectedNoteIds: action.ids };
    case "nudge-notes": {
      const clip = state.clips.find((item) => item.id === state.selectedClipId);
      if (!clip || state.selectedNoteIds.length === 0) return state;
      const step = ticksPerStep(state.quantize);
      const ids = new Set(state.selectedNoteIds);
      const notes = state.notes.map((note) => {
        if (!ids.has(note.id) || note.clipId !== clip.id) return note;
        if (action.resize) {
          return {
            ...note,
            durationTicks: clamp(note.durationTicks + action.tickSteps * step, step, clip.durationTicks),
          };
        }
        return {
          ...note,
          startTick: clamp(note.startTick + action.tickSteps * step, 0, Math.max(0, clip.durationTicks - step)),
          pitch: clamp(note.pitch + action.pitchSteps, 48, 72),
        };
      });
      return { ...state, notes };
    }
    case "hold-pitch":
      if (state.heldPitches.includes(action.pitch)) return state;
      return { ...state, heldPitches: [...state.heldPitches, action.pitch] };
    case "release-pitch":
      return { ...state, heldPitches: state.heldPitches.filter((pitch) => pitch !== action.pitch) };
    case "release-all-pitches":
      return state.heldPitches.length === 0 ? state : { ...state, heldPitches: [] };
    case "set-midi-status":
      return { ...state, midiStatus: action.status };
    case "set-split":
      return { ...state, split: clamp(action.split, 0.2, 0.8) };
    case "add-lane": {
      const color = LANE_COLORS[state.lanes.length % LANE_COLORS.length] ?? "backing";
      const id = `lane-${state.lanes.length + 1}`;
      const lane: Lane = {
        id,
        name: `Layer ${state.lanes.length + 1}`,
        subtitle: "Audio · empty",
        color,
        kind: "audio",
        mute: false,
        solo: false,
        gainDb: -6,
      };
      return { ...state, lanes: [...state.lanes, lane], selectedLaneId: id };
    }
    default:
      return state;
  }
}
