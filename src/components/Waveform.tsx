import type { MidiNote } from "../types";

export function PeakWave({
  peaks,
  color,
  className,
}: {
  peaks: number[];
  color: string;
  className?: string;
}) {
  const width = 1000;
  const height = 100;
  const step = peaks.length > 0 ? width / peaks.length : width;
  const bar = step * 0.62;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={className} aria-hidden>
      {peaks.map((amp, index) => {
        const h = Math.max(2, amp * height * 0.9);
        return (
          <rect
            key={index}
            x={index * step + (step - bar) / 2}
            y={(height - h) / 2}
            width={bar}
            height={h}
            rx={bar / 2}
            fill={color}
            opacity={0.92}
          />
        );
      })}
    </svg>
  );
}

export function MiniRoll({
  notes,
  durationTicks,
  className,
}: {
  notes: MidiNote[];
  durationTicks: number;
  className?: string;
}) {
  const high = 72;
  const rows = high - 48 + 1;
  const safe = Math.max(1, durationTicks);
  return (
    <svg viewBox={`0 0 100 ${rows}`} preserveAspectRatio="none" className={className} aria-hidden>
      {notes.map((note) => {
        const x = (note.startTick / safe) * 100;
        const w = Math.max(0.8, (note.durationTicks / safe) * 100 - 0.6);
        const y = high - note.pitch;
        return (
          <rect
            key={note.id}
            x={x + 0.3}
            y={y + 0.15}
            width={w}
            height={0.7}
            rx={0.15}
            fill="var(--color-midi-waveform)"
          />
        );
      })}
    </svg>
  );
}
