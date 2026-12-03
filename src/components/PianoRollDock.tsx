import { barRangeLabel } from "../lib/time";
import { useStudio } from "../store/studioStore";
import { ComputerKeyboardBar } from "./ComputerKeyboardBar";
import { PianoRoll } from "./PianoRoll";
import { Kbd, cn, focusRing } from "./ui";

export function PianoRollDock() {
  const { state, dispatch } = useStudio();
  const lane = state.lanes.find((item) => item.id === state.selectedLaneId);
  const clip = state.clips.find((item) => item.id === state.selectedClipId);
  const range = clip ? barRangeLabel(clip.startTick, clip.durationTicks) : "";

  return (
    <section aria-label="Piano roll" className="relative flex min-h-0 flex-1 flex-col border-t border-line bg-canvas">
      <div className="flex h-dock-toolbar shrink-0 items-center gap-2 border-b border-line bg-header px-3">
        <span className="text-xs font-bold uppercase tracking-caps text-ink-secondary">Piano roll</span>
        <span className="rounded-pill border border-midi-border-ui bg-midi-soft px-2 py-0.5 text-xs font-semibold text-midi-waveform">
          {lane?.name ?? "MIDI"} {range}
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`Scale highlight ${state.transport.musicalKey}`}
            aria-pressed={state.scaleHighlightOn}
            onClick={() => dispatch({ type: "toggle-scale-highlight" })}
            className={cn(
              "inline-flex h-6 items-center gap-1 rounded-md border px-2 text-xs font-semibold",
              state.scaleHighlightOn
                ? "border-midi-border-ui bg-midi-soft text-midi-waveform"
                : "border-line bg-input text-ink-secondary",
              focusRing,
            )}
          >
            <span
              className={cn("h-1.5 w-1.5 rounded-pill", state.scaleHighlightOn ? "bg-midi-waveform" : "bg-ink-muted")}
            />
            Scale: {state.transport.musicalKey}
          </button>
          <button
            type="button"
            aria-label="Record"
            aria-pressed={state.transport.isRecording}
            onClick={() => dispatch({ type: "toggle-record" })}
            className={cn(
              "inline-flex h-6 items-center gap-1 rounded-md border border-red-border bg-red-soft px-2 text-xs font-semibold text-red-light",
              focusRing,
            )}
          >
            <span className="h-1.5 w-1.5 rounded-pill bg-red" />
            Rec <Kbd>R</Kbd>
          </button>
          <button
            type="button"
            aria-label="Cycle quantize"
            onClick={() => dispatch({ type: "cycle-quantize" })}
            className={cn("inline-flex h-6 items-center gap-1 rounded-md border border-line bg-input px-2 text-xs", focusRing)}
          >
            Quantize <b className="font-mono tabular-nums">{state.quantize}</b>
          </button>
          <button
            type="button"
            aria-pressed={state.clipLoopOn}
            aria-label="Loop selected clip"
            onClick={() => dispatch({ type: "toggle-clip-loop" })}
            className={cn(
              "inline-flex h-6 items-center rounded-md border px-2 text-xs font-semibold",
              state.clipLoopOn ? "border-amber-border bg-amber-soft text-amber" : "border-line bg-input text-ink-primary",
              focusRing,
            )}
          >
            Loop 4 Bars
          </button>
          <button
            type="button"
            aria-pressed={state.computerPianoOn}
            aria-label="Computer piano"
            onClick={() => dispatch({ type: "toggle-computer-piano" })}
            className={cn(
              "inline-flex h-6 items-center gap-1 rounded-md border px-2 text-xs font-semibold",
              state.computerPianoOn ? "border-green-border bg-green-soft text-green-light" : "border-line bg-input text-ink-secondary",
              focusRing,
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-pill", state.computerPianoOn ? "bg-green" : "bg-ink-muted")} />
            Computer Piano {state.computerPianoOn ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!state.seedFromMidi) dispatch({ type: "toggle-seed" });
              dispatch({ type: "set-composer", open: true });
            }}
            className={cn("inline-flex h-6 items-center rounded-md border border-bass-border-ui bg-bass-soft px-2 text-xs font-semibold text-bass-light", focusRing)}
          >
            Send to Composer
          </button>
        </div>
      </div>
      <PianoRoll />
      <ComputerKeyboardBar />
    </section>
  );
}
