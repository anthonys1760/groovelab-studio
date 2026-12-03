import { formatSeconds, loopDurationSec } from "../lib/time";
import type { ExportLength } from "../types";
import { useStudio } from "../store/studioStore";
import { cn, focusRing } from "./ui";

const LENGTHS: { id: ExportLength; label: string }[] = [
  { id: "15s", label: "15s" },
  { id: "30s", label: "30s" },
  { id: "60s", label: "60s" },
  { id: "full", label: "Full" },
];

export function StatusStrip() {
  const { state, dispatch } = useStudio();
  const { transport } = state;
  const bars = transport.loopEndBar - transport.loopStartBar + 1;
  const duration = formatSeconds(loopDurationSec(transport.loopStartBar, transport.loopEndBar, transport.bpm));

  return (
    <footer className="z-status flex h-status-bar shrink-0 items-center gap-3 border-t border-line bg-header px-3 text-xs text-ink-secondary">
      <span>
        <b className="font-mono font-bold tabular-nums text-ink-primary">
          Loop {transport.loopStartBar}–{transport.loopEndBar}
        </b>{" "}
        · {bars} bars · {duration}
      </span>
      <span className="h-3 w-px bg-line" />
      <span className="inline-flex items-center gap-2">
        Export loop
        <span role="radiogroup" aria-label="Export loop length" className="inline-flex overflow-hidden rounded-md border border-line">
          {LENGTHS.map((option) => {
            const on = state.exportLength === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => dispatch({ type: "set-export-length", length: option.id })}
                className={cn(
                  "px-2 py-0.5 font-mono text-2xs font-bold tabular-nums",
                  on ? "bg-amber text-ink-on" : "bg-input text-ink-secondary",
                  focusRing,
                )}
              >
                {option.label}
              </button>
            );
          })}
        </span>
        → TikTok / Reels / CastLog
      </span>
      <span className="ml-auto font-mono tabular-nums">44.1 kHz · 16-bit</span>
      <span className="h-3 w-px bg-line" />
      <span className="font-mono tabular-nums">
        Master <b className="text-ink-primary">−6.2 dB</b>
      </span>
      <span className="sr-only" aria-live="polite">
        {state.exportMessage ?? state.generateError ?? ""}
      </span>
    </footer>
  );
}
