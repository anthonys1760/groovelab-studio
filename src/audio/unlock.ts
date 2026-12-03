import * as Tone from "tone";

function isResumable(raw: unknown): raw is { state: AudioContextState; resume: () => Promise<void> } {
  return (
    typeof raw === "object" &&
    raw !== null &&
    "resume" in raw &&
    typeof (raw as { resume?: unknown }).resume === "function"
  );
}

/**
 * Resume Web Audio inside a user gesture.
 *
 * `Tone.start()` only resumes Tone's *current* global context. If Vite tree-shook
 * Tone's eager `getContext()` side effects, that global is still DummyContext and
 * `start()` is a no-op. Calling `getContext()` first materializes the real
 * AudioContext on the same click/keydown stack, then we resume it (and the
 * native raw context) before any `await` yields the gesture.
 */
export async function unlockAudioContext(): Promise<AudioContextState> {
  const context = Tone.getContext();
  await Tone.start();
  if (context.state !== "running") {
    await context.resume();
  }
  const raw = context.rawContext;
  if (isResumable(raw) && raw.state !== "running") {
    await raw.resume();
  }
  return Tone.getContext().state;
}
