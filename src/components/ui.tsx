import type { ReactNode } from "react";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export const focusRing = "focus-visible:shadow-focus";

export function Kbd({ children, inverse = false }: { children: ReactNode; inverse?: boolean }) {
  return (
    <kbd
      className={cn(
        "rounded-xs border px-1 font-mono text-2xs font-semibold leading-tight",
        inverse ? "border-ink-on bg-transparent text-ink-on" : "border-line bg-input text-ink-secondary",
      )}
    >
      {children}
    </kbd>
  );
}

type GlyphProps = { className?: string };

function Svg({ className, children, fill = false }: { className?: string; children: ReactNode; fill?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn("h-4 w-4 shrink-0", className)}
      fill={fill ? "currentColor" : "none"}
      stroke={fill ? "none" : "currentColor"}
      strokeWidth={fill ? undefined : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export function PlayIcon(props: GlyphProps) {
  return (
    <Svg {...props} fill>
      <path d="M7 4.5v15l13-7.5z" />
    </Svg>
  );
}

export function PauseIcon(props: GlyphProps) {
  return (
    <Svg {...props}>
      <path d="M7 5v14M17 5v14" />
    </Svg>
  );
}

export function LoopIcon(props: GlyphProps) {
  return (
    <Svg {...props}>
      <path d="M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3" />
    </Svg>
  );
}

export function SparkIcon(props: GlyphProps) {
  return (
    <Svg {...props}>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
    </Svg>
  );
}

export function ExportIcon(props: GlyphProps) {
  return (
    <Svg {...props}>
      <path d="M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 002 2h12a2 2 0 002-2v-4" />
    </Svg>
  );
}

export function CloseIcon(props: GlyphProps) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  );
}

export function StarIcon(props: GlyphProps) {
  return (
    <Svg {...props} fill>
      <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.2 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" />
    </Svg>
  );
}

export function ExtendIcon(props: GlyphProps) {
  return (
    <Svg {...props}>
      <path d="M4 12h13M13 7l5 5-5 5M21 5v14" />
    </Svg>
  );
}

export function SeedIcon(props: GlyphProps) {
  return (
    <Svg {...props}>
      <path d="M9 18V6l10-2v12M9 18a3 3 0 11-6 0 3 3 0 016 0zM19 16a3 3 0 11-6 0 3 3 0 016 0z" />
    </Svg>
  );
}

export function WaveIcon(props: GlyphProps) {
  return (
    <Svg {...props}>
      <path d="M3 12h2M7 7v10M11 4v16M15 8v8M19 10v4" />
    </Svg>
  );
}

export function ChevronIcon(props: GlyphProps) {
  return (
    <Svg {...props}>
      <path d="M6 9l6 6 6-6" />
    </Svg>
  );
}

export function Switch({
  on,
  label,
  onClick,
}: {
  on: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={cn("relative h-[18px] w-8 shrink-0 rounded-pill", on ? "bg-midi-solid" : "bg-gridline", focusRing)}
    >
      <span
        className={cn(
          "absolute top-[2px] h-[14px] w-[14px] rounded-pill bg-playhead",
          on ? "right-[2px]" : "left-[2px]",
        )}
      />
    </button>
  );
}
