import { useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { clamp } from "../lib/math";
import { useStudio } from "../store/studioStore";
import { AiComposerDrawer } from "./AiComposerDrawer";
import { ArrangementTimeline } from "./ArrangementTimeline";
import { PianoRollDock } from "./PianoRollDock";
import { StatusStrip } from "./StatusStrip";
import { TopTransportBar } from "./TopTransportBar";

const MIN_TIMELINE = 240;
const MIN_DOCK = 220;
const STATUS = 40;

function useMinWidth(px: number): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(`(min-width: ${px}px)`).matches);
  useLayoutEffect(() => {
    const query = window.matchMedia(`(min-width: ${px}px)`);
    const onChange = () => setMatches(query.matches);
    onChange();
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [px]);
  return matches;
}

export function StudioShell() {
  const { state, dispatch } = useStudio();
  const wide = useMinWidth(1280);
  const columnRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef(false);
  const [timelineHeight, setTimelineHeight] = useState(462);

  const applySplit = (split: number, clientHeight?: number) => {
    const column = columnRef.current;
    const height = clientHeight ?? column?.clientHeight ?? window.innerHeight - 52;
    const avail = Math.max(MIN_TIMELINE + MIN_DOCK, height - STATUS);
    const next = clamp(split * avail, MIN_TIMELINE, avail - MIN_DOCK);
    setTimelineHeight(next);
    return avail;
  };

  useLayoutEffect(() => {
    const column = columnRef.current;
    if (!column) return;
    const update = () => applySplit(state.split);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(column);
    return () => observer.disconnect();
  }, [state.split]);

  const onSeparatorDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onSeparatorMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const column = columnRef.current;
    if (!column) return;
    const bounds = column.getBoundingClientRect();
    const avail = Math.max(MIN_TIMELINE + MIN_DOCK, bounds.height - STATUS);
    const timeline = clamp(event.clientY - bounds.top, MIN_TIMELINE, avail - MIN_DOCK);
    setTimelineHeight(timeline);
    dispatch({ type: "set-split", split: timeline / avail });
  };

  return (
    <div data-ready="studio" className="flex h-screen select-none flex-col overflow-hidden bg-canvas text-ink-primary">
      <TopTransportBar />
      <div className="flex min-h-0 flex-1">
        <div ref={columnRef} className="flex min-w-0 flex-1 flex-col">
          <div className="min-h-0 shrink-0 overflow-hidden" style={{ height: timelineHeight }}>
            <ArrangementTimeline />
          </div>
          <div className="relative flex min-h-0 flex-1 flex-col">
            <div
              role="separator"
              aria-orientation="horizontal"
              aria-label="Resize piano roll"
              aria-valuemin={MIN_TIMELINE}
              aria-valuemax={MIN_DOCK}
              aria-valuenow={Math.round(timelineHeight)}
              tabIndex={0}
              onPointerDown={onSeparatorDown}
              onPointerMove={onSeparatorMove}
              onPointerUp={() => {
                dragRef.current = false;
              }}
              className="absolute left-0 right-0 top-0 z-dock h-2 -translate-y-1 cursor-row-resize"
            />
            <PianoRollDock />
          </div>
          <StatusStrip />
        </div>
        {wide && state.composerOpen ? <AiComposerDrawer /> : null}
      </div>
      {!wide && state.composerOpen ? (
        <>
          <button
            type="button"
            aria-label="Close AI Composer"
            className="fixed bottom-0 left-0 right-0 top-top-bar z-drawer bg-canvas opacity-60"
            onClick={() => dispatch({ type: "set-composer", open: false })}
          />
          <AiComposerDrawer overlay />
        </>
      ) : null}
    </div>
  );
}
