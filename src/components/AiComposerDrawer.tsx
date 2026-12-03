import { VIBE_PRESETS } from "../data/chords";
import { formatTakeDuration } from "../lib/time";
import { TICKS_PER_BAR, type TakeId } from "../types";
import { listProviders } from "../providers/registry";
import { useStudio } from "../store/studioStore";
import { PeakWave } from "./Waveform";
import { CloseIcon, ExtendIcon, Kbd, SeedIcon, SparkIcon, StarIcon, Switch, cn, focusRing } from "./ui";

export function AiComposerDrawer({ overlay = false }: { overlay?: boolean }) {
  const { state, dispatch, generate } = useStudio();
  const midiClip =
    state.clips.find((clip) => clip.id === state.selectedClipId && clip.laneId === "midi") ??
    state.clips.find((clip) => clip.laneId === "midi");
  const midiNotes = state.notes.filter((note) => note.clipId === midiClip?.id).length;
  const midiBars = midiClip ? Math.max(1, Math.round(midiClip.durationTicks / TICKS_PER_BAR)) : 0;
  const seedNote = state.seedTakeId ? ` · seed Take ${state.seedTakeId}` : "";

  return (
    <aside
      aria-label="AI Composer"
      className={cn(
        "flex h-full w-composer-drawer shrink-0 flex-col overflow-hidden border-l border-line bg-panel",
        overlay && "fixed bottom-0 right-0 top-top-bar z-popover shadow-take-active",
      )}
    >
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-3">
        <SparkIcon className="h-4 w-4 text-bass-light" />
        <h2 className="text-md font-bold">AI Backing & Takes</h2>
        <button
          type="button"
          aria-label="Close AI Composer"
          onClick={() => dispatch({ type: "set-composer", open: false })}
          className={cn("ml-auto grid h-7 w-7 place-items-center rounded-md text-ink-secondary", focusRing)}
        >
          <CloseIcon />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-sm font-semibold">
            <Switch
              on={state.instrumental}
              label="Instrumental"
              onClick={() => dispatch({ type: "toggle-instrumental" })}
            />
            Instrumental {state.instrumental ? "ON" : "OFF"}
          </span>
          <button
            type="button"
            aria-expanded={state.lyricsOpen}
            onClick={() => dispatch({ type: "toggle-lyrics" })}
            className={cn("text-sm font-semibold text-bass-light", focusRing)}
          >
            + Lyrics
          </button>
        </div>
        {state.lyricsOpen ? (
          <textarea
            aria-label="Lyrics"
            value={state.lyrics}
            onChange={(event) => dispatch({ type: "set-lyrics", lyrics: event.target.value })}
            placeholder="Optional lyrics. Instrumental stays the default."
            className="h-20 resize-none rounded-lg border border-line bg-input px-2 py-2 text-sm"
          />
        ) : null}
        <div>
          <div className="mb-1.5 text-2xs font-bold uppercase tracking-caps text-ink-secondary">
            Vibe presets <em className="font-medium normal-case tracking-normal text-ink-muted">1-click</em>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {VIBE_PRESETS.map((preset) => {
              const active = state.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => dispatch({ type: "set-preset", id: preset.id })}
                  className={cn(
                    "rounded-pill border px-2.5 py-1 text-xs font-bold",
                    active
                      ? "border-amber-border bg-amber-soft-strong text-amber-light"
                      : "border-line bg-input text-ink-primary",
                    focusRing,
                  )}
                >
                  {preset.name} <em className="font-mono font-semibold tabular-nums not-italic">{preset.bpm}</em>
                </button>
              );
            })}
          </div>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-2xs font-bold uppercase tracking-caps text-ink-secondary">Groove prompt</span>
          <span className="relative block">
            <textarea
              aria-label="Groove prompt"
              value={state.prompt}
              maxLength={400}
              onChange={(event) => dispatch({ type: "set-prompt", prompt: event.target.value })}
              className="h-24 w-full resize-none rounded-lg border border-line bg-input px-2.5 py-2 pb-6 text-sm"
            />
            <span className="absolute bottom-2 right-2 font-mono text-2xs tabular-nums text-ink-secondary">
              {state.prompt.length} / 400
            </span>
          </span>
        </label>
        <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-input px-2.5 py-2">
          <div className="min-w-0">
            <div className="text-sm font-bold">Seed from MIDI Chords</div>
            <div className="truncate font-mono text-2xs tabular-nums text-ink-secondary">
              Lane 3 · {midiNotes} notes · {midiBars} bars{seedNote}
            </div>
          </div>
          <Switch on={state.seedFromMidi} label="Seed from MIDI chords" onClick={() => dispatch({ type: "toggle-seed" })} />
        </div>
        <button
          type="button"
          disabled={state.generating}
          onClick={generate}
          className={cn(
            "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-amber text-sm font-extrabold text-ink-on shadow-cta disabled:opacity-60",
            focusRing,
          )}
        >
          Generate 2 Takes <Kbd inverse>⌘↵</Kbd>
        </button>
        {state.generating ? (
          <div className="grid grid-cols-2 gap-2" aria-live="polite">
            {(["A", "B"] as const).map((take) => (
              <div key={take}>
                <div className="mb-1 font-mono text-2xs text-ink-secondary">Take {take}</div>
                <div className="h-1.5 overflow-hidden rounded-pill bg-gridline">
                  <div className="h-full bg-amber" style={{ width: `${Math.round(state.generateProgress[take] * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {state.generateError ? (
          <p className="rounded-md border border-red-border bg-red-soft px-2 py-1.5 text-sm text-red-light" role="alert">
            {state.generateError}{" "}
            <button type="button" className={cn("font-bold underline", focusRing)} onClick={generate}>
              Retry
            </button>
          </p>
        ) : null}
        <div>
          <div className="mb-1.5 text-2xs font-bold uppercase tracking-caps text-ink-secondary">
            A/B takes <em className="font-medium normal-case tracking-normal text-ink-muted">synced · Tab to flip</em>
          </div>
          <div className="flex flex-col gap-2">
            {(["A", "B"] as const).map((id) => (
              <TakeCard key={id} id={id} />
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-2xs font-bold uppercase tracking-caps text-ink-secondary">Earlier</div>
          <ul className="flex flex-col gap-1">
            {state.history.map((entry) => (
              <li key={entry.id} className="flex items-center gap-2 text-sm text-ink-secondary">
                <SeedIcon className="h-3.5 w-3.5" />
                <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                <span className="font-mono text-xs tabular-nums">{entry.takes} takes</span>
              </li>
            ))}
          </ul>
        </div>
        <label className="mt-auto flex items-center justify-between gap-2 pt-1 text-2xs text-ink-muted">
          <span>Provider</span>
          <select
            aria-label="Backing provider"
            value={state.providerId}
            onChange={(event) =>
              dispatch({
                type: "set-provider",
                id: event.target.value as typeof state.providerId,
              })
            }
            className="rounded-md border border-line bg-input px-1.5 py-0.5 text-xs text-ink-secondary"
          >
            {listProviders().map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </aside>
  );
}

function TakeCard({ id }: { id: TakeId }) {
  const { state, dispatch } = useStudio();
  const take = state.takes[id];
  const active = state.activeTake === id;
  return (
    <div
      data-ab-scope
      className={cn(
        "rounded-xl border bg-card p-2",
        active ? "border-amber-border shadow-take-active" : "border-line",
      )}
    >
      <button
        type="button"
        aria-pressed={active}
        aria-current={active ? "true" : undefined}
        aria-label={id === "A" ? "Take A" : "Take B"}
        onClick={() => dispatch({ type: "set-take", take: id })}
        className={cn("flex w-full items-center gap-2 text-left", focusRing)}
      >
        <span
          className={cn(
            "grid h-6 w-6 place-items-center rounded-md text-sm font-extrabold",
            active ? "bg-amber text-ink-on" : "bg-input text-ink-secondary",
          )}
        >
          {id}
        </span>
        <span className="min-w-0 flex-1">
          <b className="block text-sm">Take {id}</b>
          <span className={cn("text-2xs", active ? "text-amber-light" : "text-ink-secondary")}>
            {active ? "Active on Lane 4" : "Tab to flip"}
          </span>
        </span>
        <span className="font-mono text-sm font-semibold tabular-nums">{formatTakeDuration(take.durationSec)}</span>
      </button>
      <PeakWave
        peaks={take.peaks}
        color={active ? "var(--color-backing-waveform)" : "var(--color-text-secondary)"}
        className="mt-1 h-8 w-full"
      />
      <div className="mt-1 flex gap-1">
        <button
          type="button"
          aria-label={`Star Take ${id}`}
          aria-pressed={take.starred}
          onClick={() => dispatch({ type: "star-take", take: id })}
          className={cn(
            "inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-semibold",
            take.starred ? "text-amber-light" : "text-ink-secondary",
            focusRing,
          )}
        >
          <StarIcon className="h-3.5 w-3.5" /> Star
        </button>
        <button
          type="button"
          aria-label={`Extend Take ${id}`}
          onClick={() => dispatch({ type: "extend-take", take: id })}
          className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-semibold text-ink-secondary", focusRing)}
        >
          <ExtendIcon className="h-3.5 w-3.5" /> Extend
        </button>
        <button
          type="button"
          aria-label={`Use Take ${id} as seed`}
          aria-pressed={state.seedTakeId === id}
          onClick={() => dispatch({ type: "use-seed", take: id })}
          className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-semibold text-ink-secondary", focusRing)}
        >
          <SeedIcon className="h-3.5 w-3.5" /> Use Seed
        </button>
      </div>
    </div>
  );
}
