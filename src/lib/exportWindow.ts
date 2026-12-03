import type { ExportLength } from "../types";
import { loopDurationSec, loopStartSeconds, secondsPerBar } from "./time";

export type ExportWindow = {
  startSec: number;
  durationSec: number;
  /** When true, the active loop is repeated to fill `durationSec`. */
  loop: boolean;
  loopDur: number;
};

/**
 * 15s / 30s / 60s repeat the active loop to that social-video length.
 * Full renders the arrangement from bar 1 through `projectBars`.
 */
export function exportWindow(args: {
  length: ExportLength;
  bpm: number;
  projectBars: number;
  loopStartBar: number;
  loopEndBar: number;
}): ExportWindow {
  const loopDur = loopDurationSec(args.loopStartBar, args.loopEndBar, args.bpm);
  if (args.length === "full") {
    const durationSec = args.projectBars * secondsPerBar(args.bpm);
    return { startSec: 0, durationSec, loop: false, loopDur: durationSec };
  }
  const durationSec = args.length === "15s" ? 15 : args.length === "30s" ? 30 : 60;
  return {
    startSec: loopStartSeconds(args.loopStartBar, args.bpm),
    durationSec,
    loop: true,
    loopDur: Math.max(loopDur, 0.05),
  };
}

export function exportButtonLabel(length: ExportLength): string {
  if (length === "full") return "Export Full WAV";
  return `Export ${length} WAV`;
}
