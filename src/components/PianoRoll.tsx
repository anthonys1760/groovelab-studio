import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { KEYBOARD_LABELS } from "../lib/laneStyle";
import { clamp } from "../lib/math";
import { chordName, clipLocalRatio, isBlackPitch, noteName, pitchesAtTime, pitchesInBar } from "../lib/notes";
import { scaleMembership, type ScaleMembership } from "../lib/scales";
import { floorToStep, ticksPerStep } from "../lib/time";
import { HIGH_PITCH, LOW_PITCH, ROLL_ROWS, TICKS_PER_BAR, type MidiNote } from "../types";
import { useStudio } from "../store/studioStore";
import { cn, focusRing } from "./ui";

type Draft = { pitch: number; start: number; end: number };
type Drag =
  | { kind: "draw"; pitch: number; origin: number; current: number }
  | { kind: "move"; origins: MidiNote[]; grabTick: number; grabPitch: number }
  | { kind: "resize"; origins: MidiNote[] };

export function PianoRoll() {
  const { state, dispatch, noteOn, noteOff } = useStudio();
  const clip = state.clips.find((item) => item.id === state.selectedClipId);
  const gridRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  if (!clip || state.lanes.find((lane) => lane.id === clip.laneId)?.kind !== "midi") {
    return (
      <div className="grid min-h-0 flex-1 place-items-center text-sm text-ink-secondary">
        Select a MIDI clip to edit it here.
      </div>
    );
  }

  const notes = state.notes.filter((note) => note.clipId === clip.id);
  const step = ticksPerStep(state.quantize);
  const bars = Math.max(1, Math.round(clip.durationTicks / TICKS_PER_BAR));
  const sounding = new Set(pitchesAtTime(notes, clip, state.transport.currentTimeSec, state.transport.bpm));
  for (const pitch of state.heldPitches) {
    if (pitch >= LOW_PITCH && pitch <= HIGH_PITCH) sounding.add(pitch);
  }
  const ratio = clipLocalRatio(state.transport.currentTimeSec, state.transport.bpm, clip);

  const cellFromPointer = (clientX: number, clientY: number) => {
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect) return { tick: 0, pitch: 60 };
    const x = clamp(clientX - rect.left, 0, Math.max(1, rect.width) - 1);
    const y = clamp(clientY - rect.top, 0, Math.max(1, rect.height) - 1);
    const tick = clamp(floorToStep((x / rect.width) * clip.durationTicks, step), 0, Math.max(0, clip.durationTicks - step));
    const row = clamp(Math.floor(y / 12), 0, ROLL_ROWS - 1);
    return { tick, pitch: HIGH_PITCH - row };
  };

  const onGridPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest("[data-note]")) return;
    const cell = cellFromPointer(event.clientX, event.clientY);
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { kind: "draw", pitch: cell.pitch, origin: cell.tick, current: cell.tick };
    setDraft({ pitch: cell.pitch, start: cell.tick, end: cell.tick });
    noteOn(cell.pitch);
    (event.currentTarget.closest("[data-zone]") as HTMLElement | null)?.focus();
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const cell = cellFromPointer(event.clientX, event.clientY);
    if (drag.kind === "draw") {
      drag.current = cell.tick;
      setDraft({
        pitch: drag.pitch,
        start: Math.min(drag.origin, cell.tick),
        end: Math.max(drag.origin, cell.tick),
      });
      return;
    }
    if (drag.kind === "move") {
      const deltaTick = floorToStep(cell.tick - drag.grabTick, step);
      const deltaPitch = cell.pitch - drag.grabPitch;
      dispatch({
        type: "update-notes",
        notes: drag.origins.map((note) => ({
          ...note,
          startTick: clamp(note.startTick + deltaTick, 0, Math.max(0, clip.durationTicks - step)),
          pitch: clamp(note.pitch + deltaPitch, LOW_PITCH, HIGH_PITCH),
        })),
      });
      return;
    }
    dispatch({
      type: "update-notes",
      notes: drag.origins.map((note) => ({
        ...note,
        durationTicks: clamp(floorToStep(cell.tick - note.startTick, step) + step, step, clip.durationTicks),
      })),
    });
  };

  const onPointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || drag.kind !== "draw") {
      setDraft(null);
      return;
    }
    noteOff(drag.pitch);
    const start = Math.min(drag.origin, drag.current);
    const end = Math.max(drag.origin, drag.current);
    dispatch({
      type: "add-note",
      note: {
        id: crypto.randomUUID(),
        clipId: clip.id,
        pitch: drag.pitch,
        startTick: start,
        durationTicks: Math.max(step, end - start + step),
        velocity: 100,
      },
    });
    setDraft(null);
  };

  const onNotePointerDown = (event: ReactPointerEvent<HTMLButtonElement>, note: MidiNote) => {
    event.stopPropagation();
    const edge = event.nativeEvent.offsetX > event.currentTarget.clientWidth - 8;
    const ids = event.shiftKey
      ? state.selectedNoteIds.includes(note.id)
        ? state.selectedNoteIds.filter((id) => id !== note.id)
        : [...state.selectedNoteIds, note.id]
      : state.selectedNoteIds.includes(note.id)
        ? state.selectedNoteIds
        : [note.id];
    dispatch({ type: "select-notes", ids });
    const selected = notes.filter((item) => ids.includes(item.id));
    const cell = cellFromPointer(event.clientX, event.clientY);
    gridRef.current?.setPointerCapture(event.pointerId);
    dragRef.current = edge
      ? { kind: "resize", origins: selected.map((item) => ({ ...item })) }
      : { kind: "move", origins: selected.map((item) => ({ ...item })), grabTick: cell.tick, grabPitch: cell.pitch };
  };

  return (
    <div data-zone="roll" tabIndex={0} className="flex min-h-0 flex-1 overflow-auto outline-none">
      <div className="sticky left-0 w-roll-key shrink-0 border-r border-line bg-canvas">
        <div className="sticky top-0 z-dock h-[18px] border-b border-line bg-header" />
        {Array.from({ length: ROLL_ROWS }, (_, row) => {
          const pitch = HIGH_PITCH - row;
          const black = isBlackPitch(pitch);
          const hit = sounding.has(pitch);
          const membership = state.scaleHighlightOn
            ? scaleMembership(pitch, state.transport.musicalKey)
            : null;
          const showLabel =
            !black && (KEYBOARD_LABELS.has(pitch) || membership === "root");
          return (
            <button
              key={pitch}
              type="button"
              aria-label={`Piano key ${noteName(pitch)}`}
              className="relative block h-3 w-full"
              onPointerDown={() => noteOn(pitch)}
              onPointerUp={() => noteOff(pitch)}
              onPointerLeave={() => noteOff(pitch)}
            >
              <span
                className={cn(
                  "absolute inset-y-0 left-0 border-b pr-1 text-right font-mono text-[9px] font-semibold leading-[11px]",
                  black ? "w-[62%] rounded-r-sm border-canvas" : "w-full border-key-white-edge text-key-label",
                  black && (hit ? "bg-midi-key-hit" : "bg-key-black"),
                  !black && (hit ? "bg-midi-waveform" : "bg-key-white"),
                )}
              >
                {showLabel ? noteName(pitch) : ""}
                <ScaleKeyMark membership={membership} black={black} />
              </span>
            </button>
          );
        })}
      </div>
      <div className="relative min-w-0 flex-1">
        <div
          className="sticky top-0 z-dock grid h-[18px] border-b border-line bg-header"
          style={{ gridTemplateColumns: `repeat(${bars}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: bars }, (_, bar) => {
            const pitches = pitchesInBar(notes, bar, TICKS_PER_BAR);
            const name = chordName(pitches);
            return (
              <div key={bar} className="flex items-center gap-2 border-l border-line pl-2 font-mono text-xs text-ink-secondary">
                <b className="text-ink-primary">{bar + 1}</b>
                {name ? <span className="font-bold text-midi-waveform">{name}</span> : null}
              </div>
            );
          })}
        </div>
        <div
          ref={gridRef}
          className="relative"
          style={{
            height: ROLL_ROWS * 12,
            backgroundColor: "var(--color-input)",
            backgroundImage: `repeating-linear-gradient(90deg, var(--color-gridline-bar) 0 1px, transparent 1px ${100 / bars}%), repeating-linear-gradient(90deg, var(--color-gridline) 0 1px, transparent 1px ${100 / (bars * 4)}%), repeating-linear-gradient(90deg, var(--color-gridline-beat) 0 1px, transparent 1px ${100 / (bars * 16)}%)`,
          }}
          onPointerDown={onGridPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          {Array.from({ length: ROLL_ROWS }, (_, row) => {
            const pitch = HIGH_PITCH - row;
            const black = isBlackPitch(pitch);
            const membership = state.scaleHighlightOn
              ? scaleMembership(pitch, state.transport.musicalKey)
              : null;
            return (
              <div
                key={pitch}
                className={cn(
                  "absolute left-0 right-0 h-3 border-b border-gridline-row",
                  rollRowFill(black, membership),
                  pitch % 12 === 0 && "border-line",
                )}
                style={{ top: row * 12 }}
              >
                {membership === "root" ? (
                  <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-scale-root-mark" />
                ) : null}
              </div>
            );
          })}
          {notes.map((note) => (
            <NoteBlock
              key={note.id}
              note={note}
              clipTicks={clip.durationTicks}
              selected={state.selectedNoteIds.includes(note.id)}
              hot={sounding.has(note.pitch)}
              onPointerDown={onNotePointerDown}
              onDelete={() => dispatch({ type: "delete-notes", ids: [note.id] })}
            />
          ))}
          {draft ? (
            <NoteBlock
              note={{
                id: "draft",
                clipId: clip.id,
                pitch: draft.pitch,
                startTick: draft.start,
                durationTicks: Math.max(step, draft.end - draft.start + step),
                velocity: 100,
              }}
              clipTicks={clip.durationTicks}
              selected
              hot
            />
          ) : null}
          <div
            className="pointer-events-none absolute bottom-0 top-0 z-playhead w-[2px] -translate-x-px bg-playhead shadow-playhead"
            style={{ left: `${ratio * 100}%` }}
          >
            <span className="absolute left-[-5px] top-0 h-0 w-0 border-x-[6px] border-b-0 border-t-[8px] border-x-transparent border-t-playhead" />
          </div>
        </div>
      </div>
    </div>
  );
}

function rollRowFill(black: boolean, membership: ScaleMembership | null): string | false {
  if (!membership) return black && "bg-gridline-roll-black";
  if (membership === "root") return black ? "bg-scale-root-black" : "bg-scale-root";
  if (membership === "in") return black ? "bg-scale-in-black" : "bg-scale-in";
  return black ? "bg-scale-out-black" : "bg-scale-out";
}

function ScaleKeyMark({
  membership,
  black,
}: {
  membership: ScaleMembership | null;
  black: boolean;
}) {
  if (membership !== "root" && membership !== "in") return null;
  const root = membership === "root";
  return (
    <span
      aria-hidden
      className={cn(
        "absolute top-1/2 -translate-y-1/2 rounded-pill",
        black ? "right-0.5 h-1 w-1" : root ? "left-1 h-1.5 w-1.5" : "left-1 h-1 w-1",
        root ? "bg-scale-root-mark" : "bg-scale-in-mark",
      )}
    />
  );
}

function NoteBlock({
  note,
  clipTicks,
  selected,
  hot,
  onPointerDown,
  onDelete,
}: {
  note: MidiNote;
  clipTicks: number;
  selected: boolean;
  hot: boolean;
  onPointerDown?: (event: ReactPointerEvent<HTMLButtonElement>, note: MidiNote) => void;
  onDelete?: () => void;
}) {
  const left = (note.startTick / clipTicks) * 100;
  const width = (note.durationTicks / clipTicks) * 100;
  return (
    <button
      type="button"
      data-note
      aria-label={`${noteName(note.pitch)} ${selected ? "selected" : "note"}`}
      aria-pressed={selected}
      onPointerDown={onPointerDown ? (event) => onPointerDown(event, note) : undefined}
      onDoubleClick={(event) => {
        event.stopPropagation();
        onDelete?.();
      }}
      className={cn(
        "absolute z-roll-notes h-[11px] overflow-hidden rounded-xs px-1 text-left font-mono text-[8.5px] font-extrabold leading-[11px] text-ink-on-cyan-note",
        hot ? "bg-midi-waveform shadow-midi-note-hot" : "bg-midi-solid shadow-midi-note",
        selected && "outline outline-1 outline-ink-primary",
        focusRing,
      )}
      style={{ left: `calc(${left}% + 1px)`, width: `calc(${width}% - 3px)`, top: (HIGH_PITCH - note.pitch) * 12 }}
    >
      {noteName(note.pitch)}
    </button>
  );
}
