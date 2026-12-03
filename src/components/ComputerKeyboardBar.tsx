import { pitchesAtTime, soundingCaption, WHITE_KEY_CAPS, noteName } from "../lib/notes";
import { scaleMembership } from "../lib/scales";
import { useStudio } from "../store/studioStore";
import { cn, focusRing, Kbd } from "./ui";

export function ComputerKeyboardBar() {
  const { state, dispatch, noteOn, noteOff } = useStudio();
  const clip = state.clips.find((item) => item.id === state.selectedClipId);
  const scored = clip ? pitchesAtTime(state.notes, clip, state.transport.currentTimeSec, state.transport.bpm) : [];
  const lit = new Set([...scored, ...state.heldPitches]);
  const caption = soundingCaption([...lit]);

  return (
    <div className="flex h-keyboard-bar shrink-0 items-center gap-3 border-t border-line bg-canvas px-3">
      <div className="w-[196px] shrink-0 text-xs leading-tight text-ink-secondary">
        <b className="block text-sm font-bold text-ink-primary">Computer Keyboard Piano</b>
        <span className="inline-flex items-center gap-1">
          Octave
          <button
            type="button"
            aria-label="Octave down"
            onClick={() => dispatch({ type: "set-octave", octave: state.octave - 1 })}
            className={focusRing}
          >
            <Kbd>Z</Kbd>
          </button>
          <button
            type="button"
            aria-label="Octave up"
            onClick={() => dispatch({ type: "set-octave", octave: state.octave + 1 })}
            className={focusRing}
          >
            <Kbd>X</Kbd>
          </button>
          <span className="font-mono tabular-nums">· Oct {state.octave}</span>
        </span>
      </div>
      <div className="flex gap-1.5">
        {WHITE_KEY_CAPS.map((key) => {
          const pitch = (state.octave + 1) * 12 + key.offset;
          const hit = lit.has(pitch);
          const membership = state.scaleHighlightOn
            ? scaleMembership(pitch, state.transport.musicalKey)
            : null;
          return (
            <button
              key={key.code}
              type="button"
              aria-label={`Computer piano key ${noteName(pitch)}`}
              onPointerDown={() => noteOn(pitch, true)}
              onPointerUp={() => noteOff(pitch)}
              onPointerLeave={() => noteOff(pitch)}
              className={cn(
                "flex h-[34px] w-11 flex-col items-center justify-center rounded-lg border font-mono",
                hit
                  ? "border-midi-solid bg-midi-solid text-ink-on shadow-key-cap-hit"
                  : membership === "root"
                    ? "border-midi-border-ui bg-midi-soft text-ink-primary shadow-key-cap"
                    : membership === "in"
                      ? "border-midi-border-ui bg-header text-ink-primary shadow-key-cap"
                      : "border-line bg-header text-ink-primary shadow-key-cap",
                focusRing,
              )}
            >
              <b className="text-md font-bold leading-none">{key.code}</b>
              <span
                className={cn(
                  "text-2xs leading-none",
                  hit
                    ? "text-ink-on"
                    : membership === "root" || membership === "in"
                      ? "text-midi-waveform"
                      : "text-ink-secondary",
                )}
              >
                {noteName(pitch)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="sr-only">Black keys W, E, T, Y, and U play the sharps between the white keys.</p>
      <div className="ml-auto flex min-w-0 items-center gap-3 text-xs text-ink-secondary">
        <span className="truncate rounded-pill border border-midi-border-ui bg-midi-soft px-2.5 py-0.5 font-mono font-bold text-midi-waveform">
          {caption}
        </span>
        <span className="hidden shrink-0 lg:inline">
          {state.midiStatus === "connected" ? "Hardware MIDI input" : "Chrome keyboard MIDI input"}
        </span>
      </div>
    </div>
  );
}
