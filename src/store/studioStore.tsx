import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { getEngine, type EngineSnapshot } from "../audio/engine";
import { VIBE_PRESETS } from "../data/chords";
import { downloadBlob, safeFilename } from "../lib/download";
import { exportWindow } from "../lib/exportWindow";
import { floorToStep, loopDurationSec, loopStartSeconds, secondsPerBar, secondsToTicks, ticksPerStep } from "../lib/time";
import { TICKS_PER_BAR, type TakeId } from "../types";
import { computerPitch, isTypingTarget } from "../lib/notes";
import { getProvider } from "../providers/registry";
import { createInitialState, studioReducer, type StudioAction, type StudioState } from "./studioReducer";

export type StudioApi = {
  state: StudioState;
  dispatch: (action: StudioAction) => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  exportMix: () => void;
  generate: () => void;
  enableMidi: () => void;
  noteOn: (pitch: number, fromComputer?: boolean) => void;
  noteOff: (pitch: number) => void;
};

const StudioContext = createContext<StudioApi | null>(null);

function toSnapshot(state: StudioState): EngineSnapshot {
  const { transport } = state;
  return {
    bpm: transport.bpm,
    loopOn: transport.loopOn,
    loopStartSec: loopStartSeconds(transport.loopStartBar, transport.bpm),
    loopEndSec: loopStartSeconds(transport.loopEndBar, transport.bpm) + secondsPerBar(transport.bpm),
    lanes: state.lanes,
    clips: state.clips,
    notes: state.notes,
    activeTake: state.activeTake,
  };
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(
    studioReducer,
    undefined,
    () => createInitialState(typeof window !== "undefined" && window.matchMedia("(min-width: 1280px)").matches),
  );
  const stateRef = useRef(state);
  stateRef.current = state;
  const playLatch = useRef(false);
  const pendingNotes = useRef(new Map<number, { id: string; clipId: string; pitch: number; startTick: number; durationTicks: number; velocity: number; startedAt: number }>());

  const snapshotKey = useMemo(
    () =>
      [
        state.transport.bpm,
        state.transport.loopOn,
        state.transport.loopStartBar,
        state.transport.loopEndBar,
        state.activeTake,
        state.lanes.map((lane) => `${lane.id}:${lane.mute}:${lane.solo}:${lane.gainDb}`).join(),
        state.clips.map((clip) => `${clip.id}:${clip.startTick}:${clip.durationTicks}:${clip.laneId}`).join(),
        state.notes.map((note) => `${note.id}:${note.pitch}:${note.startTick}:${note.durationTicks}:${note.velocity}`).join(),
      ].join("|"),
    [state],
  );

  useEffect(() => {
    getEngine().update(toSnapshot(stateRef.current));
  }, [snapshotKey]);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const current = stateRef.current;
      if (!current.transport.isPlaying || !getEngine().isReady()) return;
      const seconds = getEngine().currentSeconds();
      if (Math.abs(seconds - current.transport.currentTimeSec) > 0.0005) {
        dispatch({ type: "set-time", seconds });
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const api = useMemo<StudioApi>(() => {
    const noteOn = (pitch: number, fromComputer = false) => {
      const current = stateRef.current;
      if (fromComputer && !current.computerPianoOn) return;
      void getEngine()
        .resume()
        .then(() => getEngine().noteOn(pitch));
      dispatch({ type: "hold-pitch", pitch });
      if (!current.transport.isRecording) return;
      const clip = current.clips.find((item) => item.id === current.selectedClipId);
      const lane = current.lanes.find((item) => item.id === clip?.laneId);
      if (!clip || lane?.kind !== "midi" || pitch < 48 || pitch > 72) return;
      const step = ticksPerStep(current.quantize);
      const local = floorToStep(secondsToTicks(current.transport.currentTimeSec, current.transport.bpm) - clip.startTick, step);
      if (local < 0 || local >= clip.durationTicks) return;
      const note = {
        id: crypto.randomUUID(),
        clipId: clip.id,
        pitch,
        startTick: local,
        durationTicks: step,
        velocity: 100,
      };
      pendingNotes.current.set(pitch, { ...note, startedAt: current.transport.currentTimeSec });
      dispatch({ type: "add-note", note });
    };

    const noteOff = (pitch: number) => {
      getEngine().noteOff(pitch);
      dispatch({ type: "release-pitch", pitch });
      const pending = pendingNotes.current.get(pitch);
      if (!pending) return;
      pendingNotes.current.delete(pitch);
      const current = stateRef.current;
      if (!current.transport.isPlaying) return;
      const step = ticksPerStep(current.quantize);
      const elapsed = Math.max(0, current.transport.currentTimeSec - pending.startedAt);
      const durationTicks = Math.max(step, floorToStep(secondsToTicks(elapsed, current.transport.bpm), step));
      dispatch({
        type: "update-notes",
        notes: [
          {
            id: pending.id,
            clipId: pending.clipId,
            pitch: pending.pitch,
            startTick: pending.startTick,
            durationTicks,
            velocity: pending.velocity,
          },
        ],
      });
    };

    const togglePlay = () => {
      if (playLatch.current) return;
      playLatch.current = true;
      void getEngine()
        .resume()
        .then(() => {
          const current = stateRef.current;
          const next = !current.transport.isPlaying;
          if (next) {
            getEngine().update(toSnapshot(current));
            getEngine().seek(current.transport.currentTimeSec);
            getEngine().play();
          } else {
            const seconds = getEngine().currentSeconds();
            getEngine().pause();
            dispatch({ type: "set-time", seconds });
          }
          dispatch({ type: "set-playing", playing: next });
        })
        .finally(() => {
          playLatch.current = false;
        });
    };

    const seek = (seconds: number) => {
      const clamped = Math.max(0, seconds);
      if (getEngine().isReady()) getEngine().seek(clamped);
      dispatch({ type: "set-time", seconds: clamped });
    };

    const exportMix = () => {
      const current = stateRef.current;
      if (current.exporting) return;
      dispatch({ type: "export-start" });
      const windowSpec = exportWindow({
        length: current.exportLength,
        bpm: current.transport.bpm,
        projectBars: 16,
        loopStartBar: current.transport.loopStartBar,
        loopEndBar: current.transport.loopEndBar,
      });
      void getEngine()
        .exportWav(toSnapshot(current), windowSpec)
        .then((blob) => {
          const label = current.exportLength === "full" ? "Full" : current.exportLength;
          downloadBlob(blob, `${safeFilename(current.projectName)} ${label}.wav`);
          dispatch({ type: "export-done", message: `Saved ${label} WAV` });
        })
        .catch((error: unknown) => {
          dispatch({
            type: "export-error",
            message: error instanceof Error ? error.message : "Export failed",
          });
        });
    };

    const generate = () => {
      const current = stateRef.current;
      if (current.generating) return;
      const provider = getProvider(current.providerId);
      const clip = current.clips.find((item) => item.id === current.selectedClipId);
      const midiNotes = current.notes.filter((note) => note.clipId === clip?.id);
      const controller = new AbortController();
      dispatch({ type: "generate-start" });
      void provider
        .generate(
          {
            prompt: current.prompt,
            lyrics: current.instrumental ? undefined : current.lyrics,
            bpm: current.transport.bpm,
            musicalKey: current.transport.musicalKey,
            durationSec: loopDurationSec(current.transport.loopStartBar, current.transport.loopEndBar, current.transport.bpm),
            seedMidi: current.seedFromMidi,
            midiNoteCount: midiNotes.length,
            midiBars: clip ? Math.max(1, Math.round(clip.durationTicks / TICKS_PER_BAR)) : 0,
            presetId: current.presetId,
            seedTake: current.seedTakeId,
          },
          {
            signal: controller.signal,
            onProgress: (take: TakeId, progress: number) => dispatch({ type: "generate-progress", take, progress }),
          },
        )
        .then((takes) => {
          const preset = VIBE_PRESETS.find((item) => item.id === stateRef.current.presetId);
          const bpm = Math.round(stateRef.current.transport.bpm);
          dispatch({
            type: "generate-success",
            takes: takes.map((take) => ({ ...take, starred: false })),
            historyLabel: `${preset?.name ?? "Groove"} · ${bpm} BPM`,
          });
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          dispatch({
            type: "generate-error",
            message: error instanceof Error ? error.message : "Generate failed",
          });
        });
    };

    const enableMidi = () => {
      const nav = navigator as Navigator & { requestMIDIAccess?: () => Promise<MIDIAccess> };
      if (!nav.requestMIDIAccess) {
        dispatch({ type: "set-midi-status", status: "ready" });
        return;
      }
      void nav
        .requestMIDIAccess()
        .then((access) => {
          const bind = () => {
            const inputs = [...access.inputs.values()];
            dispatch({ type: "set-midi-status", status: inputs.length > 0 ? "connected" : "disconnected" });
            for (const input of inputs) {
              input.onmidimessage = (event) => {
                const data = event.data;
                if (!data || data.length < 2) return;
                const command = (data[0] ?? 0) & 0xf0;
                const pitch = data[1] ?? 0;
                const velocity = data[2] ?? 0;
                if (command === 0x90 && velocity > 0) noteOn(pitch, false);
                else if (command === 0x80 || (command === 0x90 && velocity === 0)) noteOff(pitch);
              };
            }
          };
          bind();
          access.onstatechange = () => bind();
        })
        .catch(() => dispatch({ type: "set-midi-status", status: "no-permission" }));
    };

    return { state, dispatch, togglePlay, seek, exportMix, generate, enableMidi, noteOn, noteOff };
  }, [state]);

  const apiRef = useRef(api);
  apiRef.current = api;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const studio = apiRef.current;
      const typing = isTypingTarget(event.target);
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key === "Enter") {
        event.preventDefault();
        studio.generate();
        return;
      }
      if (meta && event.key.toLowerCase() === "e") {
        event.preventDefault();
        studio.exportMix();
        return;
      }
      if (typing) return;
      const current = stateRef.current;
      if (event.code === "Space") {
        event.preventDefault();
        studio.togglePlay();
        return;
      }
      if (event.code === "KeyR" && !meta) {
        event.preventDefault();
        dispatch({ type: "toggle-record" });
        return;
      }
      if (event.code === "KeyL" && !meta) {
        event.preventDefault();
        dispatch({ type: "toggle-loop" });
        return;
      }
      if (event.code === "KeyM" && !meta) {
        event.preventDefault();
        dispatch({ type: "toggle-mute", id: current.selectedLaneId });
        return;
      }
      if (event.code === "Tab") {
        const scoped = event.target instanceof Element && Boolean(event.target.closest("[data-ab-scope]"));
        if (scoped) {
          event.preventDefault();
          dispatch({ type: "set-take", take: current.activeTake === "A" ? "B" : "A" });
        }
        return;
      }
      if (event.code === "Escape") {
        if (!window.matchMedia("(min-width: 1280px)").matches && current.composerOpen) {
          dispatch({ type: "set-composer", open: false });
        }
        return;
      }
      const zone = document.activeElement?.closest("[data-zone]")?.getAttribute("data-zone");
      if (
        event.code === "ArrowLeft" ||
        event.code === "ArrowRight" ||
        event.code === "ArrowUp" ||
        event.code === "ArrowDown"
      ) {
        const direction = event.code === "ArrowLeft" || event.code === "ArrowDown" ? -1 : 1;
        if (zone === "roll" && current.selectedNoteIds.length > 0) {
          event.preventDefault();
          const horizontal = event.code === "ArrowLeft" || event.code === "ArrowRight";
          dispatch({
            type: "nudge-notes",
            tickSteps: horizontal ? direction : 0,
            pitchSteps: horizontal ? 0 : event.code === "ArrowUp" ? 1 : -1,
            resize: event.shiftKey,
          });
          return;
        }
        if (zone === "timeline" && (event.code === "ArrowLeft" || event.code === "ArrowRight")) {
          event.preventDefault();
          dispatch({ type: "nudge-clip", steps: direction, resize: event.shiftKey });
          return;
        }
      }
      if ((event.key === "Delete" || event.key === "Backspace") && zone === "roll" && current.selectedNoteIds.length > 0) {
        event.preventDefault();
        dispatch({ type: "delete-notes", ids: current.selectedNoteIds });
        return;
      }
      const soloKey = event.code === "KeyS" && !meta && (!current.computerPianoOn || event.shiftKey);
      if (soloKey) {
        event.preventDefault();
        dispatch({ type: "toggle-solo", id: current.selectedLaneId });
        return;
      }
      if (!current.computerPianoOn || meta || event.altKey) return;
      if (event.code === "KeyZ") {
        dispatch({ type: "set-octave", octave: current.octave - 1 });
        return;
      }
      if (event.code === "KeyX") {
        dispatch({ type: "set-octave", octave: current.octave + 1 });
        return;
      }
      const pitch = computerPitch(event.code, current.octave);
      if (pitch == null) return;
      event.preventDefault();
      studio.noteOn(pitch, true);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      const pitch = computerPitch(event.code, stateRef.current.octave);
      if (pitch == null) return;
      apiRef.current.noteOff(pitch);
    };
    const onBlur = () => {
      for (const pitch of stateRef.current.heldPitches) getEngine().noteOff(pitch);
      pendingNotes.current.clear();
      dispatch({ type: "release-all-pitches" });
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  return <StudioContext.Provider value={api}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioApi {
  const api = useContext(StudioContext);
  if (!api) throw new Error("useStudio must be used inside StudioProvider");
  return api;
}
