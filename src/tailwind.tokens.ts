/**
 * Concept C (locked MVP) — Tailwind `theme.extend` for the personal
 * Suno Studio–style music production app.
 *
 * Mirrors tokens.css 1:1. Every color, size, radius and shadow is a
 * `var(--token, <fallback>)` binding so Ultron/Zemo can drop this into
 * `tailwind.config.ts` with zero drift from the CSS source of truth.
 *
 * Usage:
 *   import "./tokens.css";
 *   import { studioTheme } from "./tailwind.tokens";
 *
 *   // tailwind.config.ts
 *   export default {
 *     content: ["./src/**\/*.{ts,tsx}"],
 *     theme: { extend: studioTheme },
 *   };
 *
 * `text-muted` (#6B7280) fails WCAG AA body contrast on these surfaces —
 * decorative or disabled text only. See the contrast notes in tokens.css.
 *
 * Concept A tokens are preserved at concept-a-tailwind.tokens.ts.
 */

const v = (token: string, fallback: string): string =>
  `var(${token}, ${fallback})`;

export const studioTheme = {
  colors: {
    canvas: v("--color-canvas", "#090A0D"),
    rail: v("--color-rail", "#12141A"),
    header: v("--color-header", "#181B23"),
    panel: v("--color-panel", "#181B23"),
    card: v("--color-card", "#12141A"),
    input: v("--color-input", "#0E1015"),
    elevated: v("--color-elevated", "#16222A"),
    gridline: {
      DEFAULT: v("--color-gridline", "#262A36"),
      bar: v("--color-gridline-bar", "#323847"),
      beat: v("--color-gridline-beat", "rgba(38, 42, 54, 0.50)"),
      row: v("--color-gridline-row", "rgba(38, 42, 54, 0.60)"),
      "roll-black": v("--color-roll-row-black", "rgba(255, 255, 255, 0.025)"),
    },
    line: {
      subtle: v("--color-border-subtle", "#262A36"),
      DEFAULT: v("--color-border", "#323847"),
      strong: v("--color-border-strong", "#323847"),
      focus: v("--color-border-focus", "#F59E0B"),
    },
    ink: {
      primary: v("--color-text-primary", "#ECEEF3"),
      secondary: v("--color-text-secondary", "#A3A9B8"),
      muted: v("--color-text-muted", "#6B7280"),
      on: v("--color-on-accent", "#0A0B0F"),
      "on-cyan-note": v("--color-on-cyan-note", "#03232B"),
    },
    amber: {
      DEFAULT: v("--color-amber", "#F59E0B"),
      hover: v("--color-amber-hover", "#FBBF24"),
      light: v("--color-amber-light", "#FCD34D"),
      soft: v("--color-amber-soft", "rgba(245, 158, 11, 0.12)"),
      "soft-strong": v("--color-amber-soft-strong", "rgba(245, 158, 11, 0.14)"),
      border: v("--color-amber-border", "rgba(245, 158, 11, 0.60)"),
      "border-strong": v("--color-amber-border-strong", "rgba(245, 158, 11, 0.85)"),
      on: v("--color-on-amber", "#0A0B0F"),
    },
    green: {
      DEFAULT: v("--color-green", "#22C55E"),
      hover: v("--color-green-hover", "#4ADE80"),
      light: v("--color-green-light", "#86EFAC"),
      soft: v("--color-green-soft", "rgba(34, 197, 94, 0.12)"),
      border: v("--color-green-border", "rgba(34, 197, 94, 0.45)"),
      on: v("--color-on-green", "#0A0B0F"),
    },
    red: {
      DEFAULT: v("--color-red", "#EF4444"),
      hover: v("--color-red-hover", "#F87171"),
      light: v("--color-red-light", "#FDA4AF"),
      soft: v("--color-red-soft", "rgba(239, 68, 68, 0.12)"),
      border: v("--color-red-border", "rgba(239, 68, 68, 0.60)"),
      on: v("--color-on-red", "#0A0B0F"),
    },
    playhead: v("--color-playhead", "#FFFFFF"),
    drums: {
      solid: v("--color-drums-solid", "#F43F5E"),
      fill: v("--color-drums-fill", "rgba(244, 63, 94, 0.14)"),
      border: v("--color-drums-border", "rgba(244, 63, 94, 0.85)"),
      glow: v("--color-drums-glow", "rgba(244, 63, 94, 0.40)"),
      waveform: v("--color-drums-waveform", "#FB7185"),
      on: v("--color-drums-on", "#0A0B0F"),
    },
    bass: {
      solid: v("--color-bass-solid", "#A855F7"),
      fill: v("--color-bass-fill", "rgba(168, 85, 247, 0.14)"),
      border: v("--color-bass-border", "rgba(168, 85, 247, 0.85)"),
      glow: v("--color-bass-glow", "rgba(168, 85, 247, 0.40)"),
      waveform: v("--color-bass-waveform", "#C084FC"),
      on: v("--color-bass-on", "#0A0B0F"),
      light: v("--color-bass-light", "#D8B4FE"),
      soft: v("--color-bass-soft", "rgba(168, 85, 247, 0.14)"),
      "border-ui": v("--color-bass-border-ui", "rgba(168, 85, 247, 0.60)"),
    },
    midi: {
      solid: v("--color-midi-solid", "#06B6D4"),
      fill: v("--color-midi-fill", "rgba(6, 182, 212, 0.10)"),
      "fill-selected": v("--color-midi-fill-selected", "rgba(6, 182, 212, 0.18)"),
      border: v("--color-midi-border", "rgba(6, 182, 212, 0.70)"),
      "border-selected": v("--color-midi-border-selected", "#67E8F9"),
      glow: v("--color-midi-glow", "rgba(6, 182, 212, 0.40)"),
      waveform: v("--color-midi-waveform", "#67E8F9"),
      on: v("--color-midi-on", "#0A0B0F"),
      header: v("--color-midi-header", "#0E8FA6"),
      "key-hit": v("--color-midi-key-hit", "#0E7490"),
      soft: v("--color-midi-soft", "rgba(6, 182, 212, 0.14)"),
      "border-ui": v("--color-midi-border-ui", "rgba(6, 182, 212, 0.60)"),
    },
    backing: {
      solid: v("--color-backing-solid", "#F59E0B"),
      fill: v("--color-backing-fill", "rgba(245, 158, 11, 0.12)"),
      border: v("--color-backing-border", "rgba(245, 158, 11, 0.85)"),
      glow: v("--color-backing-glow", "rgba(245, 158, 11, 0.25)"),
      waveform: v("--color-backing-waveform", "#FBBF24"),
      on: v("--color-backing-on", "#0A0B0F"),
    },
    key: {
      white: v("--color-key-white", "#CDD1DB"),
      "white-edge": v("--color-key-white-edge", "#9AA0AE"),
      black: v("--color-key-black", "#1C1F2A"),
      label: v("--color-key-label", "#12141A"),
    },
    scale: {
      root: v("--color-scale-root-row", "rgba(6, 182, 212, 0.20)"),
      "root-black": v("--color-scale-root-row-black", "rgba(6, 182, 212, 0.12)"),
      in: v("--color-scale-in-row", "rgba(6, 182, 212, 0.08)"),
      "in-black": v("--color-scale-in-row-black", "rgba(6, 182, 212, 0.045)"),
      out: v("--color-scale-out-row", "rgba(9, 10, 13, 0.42)"),
      "out-black": v("--color-scale-out-row-black", "rgba(9, 10, 13, 0.62)"),
      "root-mark": v("--color-scale-root-mark", "#67E8F9"),
      "in-mark": v("--color-scale-in-mark", "rgba(6, 182, 212, 0.85)"),
    },
  },
  fontFamily: {
    sans: v("--font-sans", '"Inter", "Roboto", system-ui, sans-serif'),
    mono: v("--font-mono", '"JetBrains Mono", "Roboto Mono", monospace'),
  },
  // --font-numeric (tabular-nums) is Tailwind's built-in `tabular-nums` utility; no theme key.

  fontSize: {
    "2xs": [v("--text-2xs", "10px"), { lineHeight: v("--leading-tight", "1.2") }],
    xs: [v("--text-xs", "11px"), { lineHeight: v("--leading-normal", "1.45") }],
    sm: [v("--text-sm", "12px"), { lineHeight: v("--leading-normal", "1.45") }],
    base: [v("--text-base", "13px"), { lineHeight: v("--leading-normal", "1.45") }],
    md: [v("--text-md", "14px"), { lineHeight: v("--leading-normal", "1.45") }],
    lg: [v("--text-lg", "15px"), { lineHeight: v("--leading-tight", "1.2") }],
    xl: [v("--text-xl", "20px"), { lineHeight: v("--leading-tight", "1.2") }],
  },
  fontWeight: {
    regular: v("--weight-regular", "400"),
    medium: v("--weight-medium", "500"),
    semibold: v("--weight-semibold", "600"),
    bold: v("--weight-bold", "700"),
    extrabold: v("--weight-extrabold", "800"),
  },
  letterSpacing: {
    caps: v("--tracking-caps", "0.06em"),
    title: v("--tracking-title", "-0.005em"),
    timecode: v("--tracking-timecode", "0.02em"),
  },
  spacing: {
    "0.5": v("--space-0-5", "2px"),
    "1": v("--space-1", "4px"),
    "1.5": v("--space-1-5", "6px"),
    "2": v("--space-2", "8px"),
    "2.5": v("--space-2-5", "10px"),
    "3": v("--space-3", "12px"),
    "4": v("--space-4", "16px"),
    "5": v("--space-5", "20px"),
    "6": v("--space-6", "24px"),
    "8": v("--space-8", "32px"),
    "top-bar": v("--top-bar-h", "52px"),
    "track-header": v("--track-header-w", "210px"),
    "composer-drawer": v("--composer-drawer-w", "325px"),
    timeline: v("--timeline-h", "462px"),
    "ruler-row": v("--ruler-row-h", "36px"),
    "piano-roll-dock": v("--piano-roll-dock-h", "406px"),
    "dock-toolbar": v("--dock-toolbar-h", "38px"),
    "piano-roll": v("--piano-roll-h", "318px"),
    "keyboard-bar": v("--keyboard-bar-h", "50px"),
    "status-bar": v("--status-bar-h", "40px"),
    "roll-key": v("--roll-key-w", "64px"),
    "roll-ruler": v("--roll-ruler-h", "18px"),
    "roll-row": v("--roll-row-h", "12px"),
    bar: v("--bar-w", "54px"),
    "color-strip": v("--color-strip-w", "5px"),
    "transport-btn": v("--transport-btn-h", "32px"),
  },
  borderRadius: {
    xs: v("--radius-xs", "3px"),
    sm: v("--radius-sm", "4px"),
    md: v("--radius-md", "6px"),
    lg: v("--radius-lg", "7px"),
    xl: v("--radius-xl", "9px"),
    "2xl": v("--radius-2xl", "10px"),
    pill: v("--radius-pill", "999px"),
  },
  boxShadow: {
    "ready-dot": v("--shadow-ready-dot", "0 0 8px rgba(34, 197, 94, 0.85)"),
    playhead: v("--shadow-playhead", "0 0 8px rgba(255, 255, 255, 0.70)"),
    cta: v("--shadow-cta", "0 0 22px rgba(245, 158, 11, 0.25)"),
    "take-active": v(
      "--shadow-take-active",
      "0 0 0 1px rgba(245, 158, 11, 0.35), 0 0 20px rgba(245, 158, 11, 0.15)",
    ),
    "midi-selected": v(
      "--shadow-midi-selected",
      "0 0 0 1px rgba(6, 182, 212, 0.50), 0 0 22px rgba(6, 182, 212, 0.40)",
    ),
    "midi-note": v("--shadow-midi-note", "0 0 10px rgba(6, 182, 212, 0.50)"),
    "midi-note-hot": v("--shadow-midi-note-hot", "0 0 14px rgba(103, 232, 249, 0.85)"),
    "key-cap": v("--shadow-key-cap", "0 2px 0 #050608"),
    "key-cap-hit": v(
      "--shadow-key-cap-hit",
      "0 0 14px rgba(6, 182, 212, 0.60), 0 2px 0 #0E7490",
    ),
    focus: v("--shadow-focus", "0 0 0 2px #090A0D, 0 0 0 4px #F59E0B"),
    "drums-glow": v("--shadow-drums-glow", "0 0 22px rgba(244, 63, 94, 0.40)"),
    "bass-glow": v("--shadow-bass-glow", "0 0 22px rgba(168, 85, 247, 0.40)"),
    "midi-glow": v("--shadow-midi-glow", "0 0 22px rgba(6, 182, 212, 0.40)"),
    "backing-glow": v("--shadow-backing-glow", "0 0 22px rgba(245, 158, 11, 0.25)"),
  },
  zIndex: {
    base: v("--z-base", "0"),
    clip: v("--z-clip", "1"),
    "roll-notes": v("--z-roll-notes", "2"),
    "loop-brace": v("--z-loop-brace", "3"),
    playhead: v("--z-playhead", "6"),
    dock: v("--z-dock", "10"),
    status: v("--z-status", "20"),
    topbar: v("--z-topbar", "40"),
    drawer: v("--z-drawer", "50"),
    popover: v("--z-popover", "60"),
    toast: v("--z-toast", "70"),
    modal: v("--z-modal", "80"),
  },
  transitionTimingFunction: {
    studio: v("--ease-out", "cubic-bezier(0.2, 0.8, 0.2, 1)"),
  },
  transitionDuration: {
    fast: v("--duration-fast", "120ms"),
    base: v("--duration-base", "200ms"),
    drawer: v("--duration-drawer", "240ms"),
  },
} as const;

export type StudioTheme = typeof studioTheme;

export default studioTheme;
