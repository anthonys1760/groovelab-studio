import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import { waveformPeaks } from "../lib/waveform";
import { clipHeaderClass, clipFrameClass, gainVar, stripClass, waveformVar } from "../lib/laneStyle";
import { loopDurationSec, secondsPerBar, secondsToBarFloat } from "../lib/time";
import { BARS_IN_VIEW, PROJECT_BARS, TICKS_PER_BAR, type Clip, type Lane, type TakeId } from "../types";
import { useStudio } from "../store/studioStore";
import { useBarWidth } from "../hooks/useBarWidth";
import { MiniRoll, PeakWave } from "./Waveform";
import { Kbd, cn, focusRing } from "./ui";

function braceLabel(start: number, end: number, bpm: number): string {
  const seconds = Math.round(loopDurationSec(start, end, bpm));
  const drop = start === 9 && end === 16 ? " DROP" : "";
  return `LOOP · BARS ${start}–${end} · ${seconds}s${drop}`;
}

export function ArrangementTimeline() {
  const { state, dispatch, seek } = useStudio();
  const canvasRef = useRef<HTMLDivElement>(null);
  const barWidth = useBarWidth(canvasRef, BARS_IN_VIEW);
  const { transport } = state;
  const barFloat = secondsToBarFloat(transport.currentTimeSec, transport.bpm);
  const playheadX = barFloat * barWidth;
  const loopLeft = (transport.loopStartBar - 1) * barWidth;
  const loopWidth = (transport.loopEndBar - transport.loopStartBar + 1) * barWidth;

  const seekFromClient = (clientX: number, bounds: DOMRect) => {
    const bar = (clientX - bounds.left) / barWidth;
    seek(Math.max(0, bar) * secondsPerBar(transport.bpm));
  };

  const onBraceDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    const bounds = canvasRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const local = event.clientX - bounds.left - loopLeft;
    const mode = local < 8 ? "start" : local > loopWidth - 8 ? "end" : "move";
    const originX = event.clientX;
    const originStart = transport.loopStartBar;
    const originEnd = transport.loopEndBar;
    const length = originEnd - originStart;
    const move = (ev: PointerEvent) => {
      const delta = Math.round((ev.clientX - originX) / barWidth);
      if (mode === "move") {
        const start = Math.min(PROJECT_BARS - length, Math.max(1, originStart + delta));
        dispatch({ type: "set-loop-bars", start, end: start + length });
      } else if (mode === "start") {
        dispatch({ type: "set-loop-bars", start: originStart + delta, end: originEnd });
      } else {
        dispatch({ type: "set-loop-bars", start: originStart, end: originEnd + delta });
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div
      data-zone="timeline"
      data-ab-scope
      tabIndex={-1}
      className="grid h-full min-h-0 grid-cols-[var(--track-header-w)_minmax(0,1fr)] bg-canvas outline-none"
    >
      <div className="flex min-h-0 flex-col border-r border-line">
        <div className="flex h-ruler-row shrink-0 items-center justify-between bg-rail px-3">
          <span className="text-xs font-bold uppercase tracking-caps text-ink-secondary">Tracks</span>
          <button
            type="button"
            aria-label="Add lane"
            onClick={() => dispatch({ type: "add-lane" })}
            className={cn("rounded-md border border-line px-2 py-0.5 text-xs font-semibold", focusRing)}
          >
            + Add
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          {state.lanes.map((lane) => (
            <TrackHeader key={lane.id} lane={lane} />
          ))}
        </div>
      </div>
      <div
        ref={canvasRef}
        className="relative flex min-h-0 min-w-0 flex-col"
        style={{ ["--lane-bar-w" as string]: `${barWidth}px` }}
      >
        <div
          className="relative h-ruler-row shrink-0 border-b border-line bg-header"
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("[data-brace]")) return;
            seekFromClient(event.clientX, event.currentTarget.getBoundingClientRect());
          }}
        >
          {Array.from({ length: BARS_IN_VIEW }, (_, index) => (
            <span
              key={index}
              className="absolute top-[18px] h-[18px] border-l border-line pl-1 font-mono text-2xs leading-[18px] text-ink-secondary tabular-nums"
              style={{ left: index * barWidth }}
            >
              {index + 1}
            </span>
          ))}
          <div
            data-brace
            role="slider"
            tabIndex={0}
            aria-label={braceLabel(transport.loopStartBar, transport.loopEndBar, transport.bpm)}
            aria-valuemin={1}
            aria-valuemax={PROJECT_BARS}
            aria-valuenow={transport.loopStartBar}
            onPointerDown={onBraceDown}
            className="absolute top-0.5 z-loop-brace flex h-4 cursor-ew-resize items-center justify-center overflow-hidden rounded-t-sm bg-amber text-2xs font-extrabold text-ink-on"
            style={{ left: loopLeft, width: Math.max(loopWidth, 4) }}
          >
            {loopWidth > 96 ? braceLabel(transport.loopStartBar, transport.loopEndBar, transport.bpm) : null}
          </div>
        </div>
        <div className="relative flex min-h-0 flex-1 flex-col">
          {state.lanes.map((lane) => (
            <LaneCanvas key={lane.id} lane={lane} barWidth={barWidth} />
          ))}
          <div
            className="pointer-events-none absolute bottom-0 z-loop-brace border-x border-amber-border bg-amber-soft"
            style={{ left: loopLeft, width: loopWidth, top: 0 }}
          />
        </div>
        <div
          className="pointer-events-none absolute bottom-0 top-5 z-playhead w-0"
          style={{ left: playheadX }}
        >
          <span className="absolute left-[-6px] top-0 h-0 w-0 border-x-[6px] border-b-0 border-t-[9px] border-x-transparent border-t-playhead" />
        </div>
        <div
          className="pointer-events-none absolute bottom-0 top-0 z-playhead w-[2px] -translate-x-px bg-playhead shadow-playhead"
          style={{ left: playheadX }}
        />
      </div>
    </div>
  );
}

function TrackHeader({ lane }: { lane: Lane }) {
  const { state, dispatch } = useStudio();
  const selected = state.selectedLaneId === lane.id;
  const pct = Math.min(100, Math.max(0, ((lane.gainDb + 12) / 12) * 100));
  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 border-b border-gridline",
        selected && lane.color === "midi" && "bg-elevated shadow-[inset_0_0_0_1px_var(--color-midi-border)]",
        !(selected && lane.color === "midi") && "bg-rail",
      )}
    >
      <div className={cn("w-color-strip shrink-0", stripClass(lane.color))} />
      <div className="flex min-w-0 flex-1 flex-col justify-between px-2.5 py-2">
        <button
          type="button"
          onClick={() => dispatch({ type: "select-lane", id: lane.id })}
          className={cn("min-w-0 text-left", focusRing)}
        >
          <div className="truncate text-base font-bold">
            {lane.name}
            {selected ? <span className="text-midi-solid"> ●</span> : null}
          </div>
          <div className="truncate text-2xs text-ink-secondary">{lane.subtitle}</div>
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`Mute ${lane.name}`}
            aria-pressed={lane.mute}
            onClick={() => dispatch({ type: "toggle-mute", id: lane.id })}
            className={cn(
              "grid h-5 w-[22px] place-items-center rounded-sm border text-2xs font-extrabold",
              lane.mute ? "border-amber-border bg-amber text-ink-on" : "border-line bg-input text-ink-secondary",
              focusRing,
            )}
          >
            M
          </button>
          <button
            type="button"
            aria-label={`Solo ${lane.name}`}
            aria-pressed={lane.solo}
            onClick={() => dispatch({ type: "toggle-solo", id: lane.id })}
            className={cn(
              "grid h-5 w-[22px] place-items-center rounded-sm border text-2xs font-extrabold",
              lane.solo ? "border-amber-border bg-amber text-ink-on" : "border-line bg-input text-ink-secondary",
              focusRing,
            )}
          >
            S
          </button>
          <input
            className={cn("gain-slider mx-1", focusRing)}
            type="range"
            min={-12}
            max={0}
            step={0.1}
            value={lane.gainDb}
            aria-label={`${lane.name} gain`}
            style={{ ["--gain-pct" as string]: `${pct}%`, ["--gain-color" as string]: gainVar(lane.color) }}
            onChange={(event) => dispatch({ type: "set-gain", id: lane.id, gainDb: Number(event.target.value) })}
          />
          <span className="hidden w-11 text-right font-mono text-2xs tabular-nums text-ink-secondary xl:inline">
            {lane.gainDb < 0 ? "−" : ""}
            {Math.abs(lane.gainDb).toFixed(1)} dB
          </span>
        </div>
      </div>
    </div>
  );
}

function LaneCanvas({ lane, barWidth }: { lane: Lane; barWidth: number }) {
  const { state, dispatch, seek } = useStudio();
  const { transport } = state;
  const clips = state.clips.filter((clip) => clip.laneId === lane.id);
  return (
    <div
      className="relative min-h-0 flex-1 overflow-hidden border-b border-gridline"
      style={{
        backgroundColor: "var(--color-canvas)",
        backgroundImage:
          "repeating-linear-gradient(90deg, var(--color-gridline) 0 1px, transparent 1px var(--lane-bar-w)), repeating-linear-gradient(90deg, var(--color-gridline-beat) 0 1px, transparent 1px calc(var(--lane-bar-w) / 4))",
      }}
      onPointerDown={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const bar = (event.clientX - rect.left) / barWidth;
        seek(Math.max(0, bar) * secondsPerBar(transport.bpm));
        dispatch({ type: "select-lane", id: lane.id });
        event.currentTarget.closest("[data-zone]")?.dispatchEvent(new FocusEvent("focus"));
        (event.currentTarget.closest("[data-zone]") as HTMLElement | null)?.focus();
      }}
    >
      {clips.map((clip) => (
        <ClipView key={clip.id} clip={clip} lane={lane} barWidth={barWidth} />
      ))}
    </div>
  );
}

function ClipView({ clip, lane, barWidth }: { clip: Clip; lane: Lane; barWidth: number }) {
  const { state, dispatch } = useStudio();
  const selected = state.selectedClipId === clip.id;
  const left = (clip.startTick / TICKS_PER_BAR) * barWidth + 1;
  const width = Math.max(12, (clip.durationTicks / TICKS_PER_BAR) * barWidth - 2);
  const bars = Math.max(1, clip.durationTicks / TICKS_PER_BAR);
  const notes = state.notes.filter((note) => note.clipId === clip.id);
  const peaks = waveformPeaks(clip.waveformSeed + (lane.color === "backing" && state.activeTake === "B" ? 19 : 0), bars, clip.waveformAmp);
  const title =
    lane.color === "backing"
      ? `AI Backing · Take ${state.activeTake} active`
      : selected && lane.kind === "midi"
        ? `${clip.name} · editing`
        : clip.name;

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("[data-take]")) return;
    event.stopPropagation();
    dispatch({ type: "select-clip", id: clip.id });
    dispatch({ type: "select-lane", id: lane.id });
    const edge = event.nativeEvent.offsetX > event.currentTarget.clientWidth - 10;
    const originX = event.clientX;
    const startTick = clip.startTick;
    const durationTicks = clip.durationTicks;
    const move = (ev: PointerEvent) => {
      const delta = ((ev.clientX - originX) / barWidth) * TICKS_PER_BAR;
      if (edge) dispatch({ type: "resize-clip", id: clip.id, durationTicks: durationTicks + delta });
      else dispatch({ type: "move-clip", id: clip.id, startTick: startTick + delta });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div
      className={cn(
        "absolute bottom-2 top-2 z-clip flex cursor-grab flex-col overflow-hidden rounded-lg border active:cursor-grabbing",
        clipFrameClass(lane.color, selected),
      )}
      style={{ left, width }}
      onPointerDown={onPointerDown}
    >
      <div className={cn("flex h-[19px] min-w-0 shrink-0 items-center gap-1 px-2 text-2xs font-extrabold", clipHeaderClass(lane.color))}>
        <span className="min-w-0 flex-1 truncate">{title}</span>
        {lane.color === "backing" ? <TakeSwitch take={state.activeTake} /> : null}
      </div>
      {lane.kind === "midi" ? (
        <MiniRoll notes={notes} durationTicks={clip.durationTicks} className="min-h-0 flex-1" />
      ) : (
        <PeakWave peaks={peaks} color={waveformVar(lane.color)} className="min-h-0 flex-1" />
      )}
    </div>
  );
}

function TakeSwitch({ take }: { take: TakeId }) {
  const { dispatch } = useStudio();
  return (
    <span
      data-take
      data-ab-scope
      className="ml-auto inline-flex h-[15px] shrink-0 items-center gap-0.5 whitespace-nowrap rounded-sm border border-ink-on bg-input px-0.5"
      onPointerDown={(event) => event.stopPropagation()}
    >
      {(["A", "B"] as const).map((id) => (
        <button
          key={id}
          type="button"
          aria-label={id === "A" ? "Take A" : "Take B"}
          aria-pressed={take === id}
          aria-current={take === id ? "true" : undefined}
          onClick={() => dispatch({ type: "set-take", take: id })}
          className={cn(
            "rounded-xs px-1 text-2xs font-extrabold",
            take === id ? "bg-ink-on text-amber" : "text-ink-on",
            focusRing,
          )}
        >
          {id === "A" ? "Take A" : "B"}
        </button>
      ))}
      <Kbd>Tab</Kbd>
    </span>
  );
}
