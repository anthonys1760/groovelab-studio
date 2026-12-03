import { useEffect, useRef, useState } from "react";
import { KEY_OPTIONS } from "../data/chords";
import { exportButtonLabel } from "../lib/exportWindow";
import { formatTimecode } from "../lib/time";
import type { ExportLength, MidiStatus } from "../types";
import { useStudio } from "../store/studioStore";
import { ChevronIcon, ExportIcon, Kbd, LoopIcon, PauseIcon, PlayIcon, SparkIcon, WaveIcon, cn, focusRing } from "./ui";

const EXPORTS: { id: ExportLength; label: string }[] = [
  { id: "15s", label: "15s" },
  { id: "30s", label: "30s" },
  { id: "60s", label: "60s" },
  { id: "full", label: "Full WAV" },
];

function pillCopy(status: MidiStatus): { label: string; className: string; dot: string } {
  if (status === "connected") {
    return {
      label: "MIDI · Ready",
      className: "border-green-border bg-green-soft text-ink-primary",
      dot: "bg-green shadow-ready-dot",
    };
  }
  if (status === "disconnected") {
    return {
      label: "MIDI · Disconnected",
      className: "border-line bg-input text-ink-secondary",
      dot: "bg-ink-muted",
    };
  }
  if (status === "no-permission") {
    return {
      label: "MIDI · No permission",
      className: "border-red-border bg-red-soft text-red-light",
      dot: "bg-red",
    };
  }
  return {
    label: "Computer Keys · Ready",
    className: "border-green-border bg-green-soft text-ink-primary",
    dot: "bg-green shadow-ready-dot",
  };
}

export function TopTransportBar() {
  const { state, dispatch, togglePlay, exportMix, enableMidi } = useStudio();
  const { transport } = state;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(state.projectName);
  const [bpmDraft, setBpmDraft] = useState<string | null>(null);
  const [loopOpen, setLoopOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const taps = useRef<number[]>([]);
  const pill = pillCopy(state.midiStatus);

  useEffect(() => {
    if (!loopOpen && !exportOpen) return;
    const close = (event: Event) => {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-popover]")) return;
      setLoopOpen(false);
      setExportOpen(false);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [loopOpen, exportOpen]);

  const commitName = () => {
    dispatch({ type: "set-project-name", name: draft });
    setEditing(false);
  };

  const commitBpm = () => {
    if (bpmDraft == null) return;
    const value = Number(bpmDraft);
    if (Number.isFinite(value)) dispatch({ type: "set-bpm", bpm: value });
    setBpmDraft(null);
  };

  const tapTempo = (event: { shiftKey: boolean; preventDefault: () => void }) => {
    if (!event.shiftKey) return;
    event.preventDefault();
    const now = performance.now();
    taps.current = [...taps.current.filter((stamp) => now - stamp < 2500), now].slice(-6);
    if (taps.current.length < 2) return;
    const intervals: number[] = [];
    for (let index = 1; index < taps.current.length; index += 1) {
      const gap = (taps.current[index] ?? 0) - (taps.current[index - 1] ?? 0);
      intervals.push(gap);
    }
    const average = intervals.reduce((sum, gap) => sum + gap, 0) / intervals.length;
    if (average > 0) dispatch({ type: "set-bpm", bpm: 60000 / average });
  };

  return (
    <header
      data-ab-scope
      className="z-topbar flex h-top-bar shrink-0 items-center gap-2.5 border-b border-gridline bg-header px-3"
    >
      <div className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-ink-primary text-ink-on" aria-hidden>
        <WaveIcon className="h-[15px] w-[15px]" />
      </div>
      {editing ? (
        <input
          aria-label="Project name"
          autoFocus
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commitName}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commitName();
            }
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              setDraft(state.projectName);
              setEditing(false);
            }
          }}
          className={cn("w-56 rounded-sm bg-input px-2 py-1 text-md font-bold tracking-title", focusRing)}
        />
      ) : (
        <button
          type="button"
          className={cn("truncate text-md font-bold tracking-title", focusRing)}
          onClick={() => {
            setDraft(state.projectName);
            setEditing(true);
          }}
        >
          {state.projectName}
        </button>
      )}
      <div className="flex-1" />
      <button
        type="button"
        aria-label={transport.isPlaying ? "Pause" : "Play"}
        onClick={togglePlay}
        className={cn(
          "inline-flex h-transport-btn items-center gap-1.5 rounded-lg bg-ink-primary px-2.5 text-sm font-semibold text-ink-on",
          focusRing,
        )}
      >
        {transport.isPlaying ? <PauseIcon className="h-[13px] w-[13px]" /> : <PlayIcon className="h-[13px] w-[13px]" />}
        {transport.isPlaying ? "Pause" : "Play"}
        <Kbd inverse>Space</Kbd>
      </button>
      <button
        type="button"
        aria-label="Record"
        aria-pressed={transport.isRecording}
        onClick={() => dispatch({ type: "toggle-record" })}
        className={cn(
          "inline-flex h-transport-btn items-center gap-1.5 rounded-lg border border-red-border bg-red-soft px-2.5 text-sm font-semibold text-red-light",
          transport.isRecording && "shadow-focus",
          focusRing,
        )}
      >
        <span className="h-[9px] w-[9px] rounded-pill bg-red" />
        Rec
        <Kbd>R</Kbd>
      </button>
      <div className="relative" data-popover>
        <button
          type="button"
          aria-label="Toggle loop"
          aria-pressed={transport.loopOn}
          onClick={() => dispatch({ type: "toggle-loop" })}
          className={cn(
            "inline-flex h-transport-btn items-center gap-1.5 rounded-lg border px-2.5 text-sm font-semibold",
            transport.loopOn
              ? "border-amber-border bg-amber-soft text-amber"
              : "border-line bg-rail text-ink-primary",
            focusRing,
          )}
        >
          <LoopIcon className="h-3.5 w-3.5" />
          Loop Bars {transport.loopStartBar}–{transport.loopEndBar}
        </button>
        <button
          type="button"
          aria-label="Edit loop bars"
          aria-expanded={loopOpen}
          onClick={() => setLoopOpen((open) => !open)}
          className={cn("ml-1 inline-flex h-transport-btn w-7 items-center justify-center rounded-lg border border-line bg-rail", focusRing)}
        >
          <ChevronIcon className="h-3.5 w-3.5" />
        </button>
        {loopOpen && (
          <div className="absolute left-0 top-10 z-popover w-52 rounded-lg border border-line bg-panel p-3 shadow-take-active">
            <p className="mb-2 text-2xs font-bold uppercase tracking-caps text-ink-secondary">Loop range</p>
            <div className="flex items-center gap-2">
              <label className="text-xs text-ink-secondary">
                Start
                <input
                  aria-label="Loop start bar"
                  type="number"
                  min={1}
                  max={16}
                  value={transport.loopStartBar}
                  onChange={(event) =>
                    dispatch({
                      type: "set-loop-bars",
                      start: Number(event.target.value),
                      end: transport.loopEndBar,
                    })
                  }
                  className="mt-1 w-full rounded-md border border-line bg-input px-2 py-1 font-mono tabular-nums"
                />
              </label>
              <label className="text-xs text-ink-secondary">
                End
                <input
                  aria-label="Loop end bar"
                  type="number"
                  min={1}
                  max={16}
                  value={transport.loopEndBar}
                  onChange={(event) =>
                    dispatch({
                      type: "set-loop-bars",
                      start: transport.loopStartBar,
                      end: Number(event.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-md border border-line bg-input px-2 py-1 font-mono tabular-nums"
                />
              </label>
            </div>
          </div>
        )}
      </div>
      <label
        className="inline-flex h-transport-btn items-center gap-1.5 rounded-lg border border-gridline bg-input px-2.5"
        onClick={tapTempo}
        title="Shift-click to tap tempo"
      >
        <input
          aria-label="Tempo BPM"
          inputMode="decimal"
          value={bpmDraft ?? transport.bpm.toFixed(1)}
          onChange={(event) => setBpmDraft(event.target.value)}
          onBlur={commitBpm}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commitBpm();
            }
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault();
              const delta = event.key === "ArrowUp" ? 1 : -1;
              dispatch({ type: "set-bpm", bpm: transport.bpm + (event.shiftKey ? delta * 0.1 : delta) });
              setBpmDraft(null);
            }
          }}
          className="w-12 bg-transparent text-center font-mono text-base font-semibold tabular-nums outline-none"
        />
        <span className="text-2xs font-medium text-ink-secondary">BPM</span>
      </label>
      <label className="inline-flex h-transport-btn items-center rounded-lg border border-gridline bg-input px-2">
        <span className="sr-only">Key</span>
        <select
          aria-label="Musical key"
          value={transport.musicalKey}
          onChange={(event) => dispatch({ type: "set-key", musicalKey: event.target.value })}
          className={cn("bg-transparent text-base font-semibold", focusRing)}
        >
          {KEY_OPTIONS.map((keyName) => (
            <option key={keyName} value={keyName}>
              {keyName}
            </option>
          ))}
        </select>
      </label>
      <div
        className="inline-flex h-transport-btn min-w-[92px] items-center justify-center rounded-lg border border-gridline bg-input px-2 font-mono text-lg font-semibold tabular-nums tracking-timecode"
        aria-live="off"
        aria-label="Timecode"
      >
        {formatTimecode(transport.currentTimeSec)}
      </div>
      <div className="flex-1" />
      <button
        type="button"
        onClick={enableMidi}
        aria-label={pill.label}
        className={cn(
          "inline-flex h-[30px] max-w-[220px] items-center gap-2 rounded-pill border px-3 text-sm font-semibold",
          pill.className,
          focusRing,
        )}
      >
        <span className={cn("h-2 w-2 shrink-0 rounded-pill", pill.dot)} />
        <span className="hidden truncate xl:inline">{pill.label}</span>
      </button>
      <div className="relative flex" data-popover>
        <button
          type="button"
          aria-label={exportButtonLabel(state.exportLength)}
          disabled={state.exporting}
          onClick={exportMix}
          className={cn(
            "inline-flex h-transport-btn items-center gap-1.5 rounded-l-lg bg-amber px-3 text-sm font-extrabold text-ink-on shadow-cta disabled:opacity-60",
            focusRing,
          )}
        >
          <ExportIcon className="h-3.5 w-3.5" />
          {state.exporting ? "Bouncing…" : exportButtonLabel(state.exportLength)}
        </button>
        <button
          type="button"
          aria-label="Choose export length"
          aria-expanded={exportOpen}
          onClick={() => setExportOpen((open) => !open)}
          className={cn("inline-flex h-transport-btn items-center rounded-r-lg border-l border-ink-on bg-amber px-2 text-ink-on", focusRing)}
        >
          <ChevronIcon className="h-3.5 w-3.5" />
        </button>
        {exportOpen && (
          <div className="absolute right-0 top-10 z-popover w-52 rounded-lg border border-line bg-panel p-1.5 shadow-take-active">
            <p className="px-2 py-1 text-2xs text-ink-secondary">TikTok / Reels / CastLog</p>
            {EXPORTS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={state.exportLength === option.id}
                onClick={() => {
                  dispatch({ type: "set-export-length", length: option.id });
                  setExportOpen(false);
                }}
                className={cn(
                  "flex w-full items-center rounded-md px-2 py-1.5 text-left text-sm font-semibold",
                  state.exportLength === option.id ? "bg-amber text-ink-on" : "text-ink-primary",
                  focusRing,
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        aria-label="AI Composer"
        aria-pressed={state.composerOpen}
        onClick={() => dispatch({ type: "toggle-composer" })}
        className={cn(
          "inline-flex h-transport-btn items-center gap-1.5 rounded-lg border border-bass-border-ui bg-bass-soft px-2.5 text-sm font-bold text-bass-light",
          focusRing,
        )}
      >
        <SparkIcon className="h-3.5 w-3.5" />
        AI Composer
      </button>
    </header>
  );
}
