import { waveformPeaks } from "../lib/waveform";
import type { GenerateHooks, GenerateInput, GeneratedTake, MusicProvider, ProviderCapabilities } from "./types";

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/** Local stand-in that always returns two takes. Swap the registry entry for a real adapter later. */
export class MockMusicProvider implements MusicProvider {
  readonly id = "mock" as const;
  readonly label = "Mock provider";

  constructor(
    private readonly steps = 10,
    private readonly stepMs = 80,
  ) {}

  capabilities(): ProviderCapabilities {
    return {
      maxSeconds: 190,
      audioToAudio: true,
      inpaint: false,
      instrumental: true,
      variantsPerCall: 2,
      keyEnv: null,
    };
  }

  estimateCostCents(_input: GenerateInput): number {
    return 0;
  }

  async generate(input: GenerateInput, hooks: GenerateHooks): Promise<GeneratedTake[]> {
    const prompt = input.prompt.trim();
    if (!prompt) {
      throw new Error("Write a groove prompt first.");
    }
    const seed = hashString(
      `${prompt}|${input.bpm}|${input.musicalKey}|${input.presetId}|${input.midiNoteCount}|${input.seedTake ?? ""}`,
    );
    for (let step = 1; step <= this.steps; step += 1) {
      await wait(this.stepMs, hooks.signal);
      const progress = step / this.steps;
      hooks.onProgress("A", progress);
      hooks.onProgress("B", Math.max(0, (step - 2) / this.steps));
    }
    const durationA = 96 + (seed % 17);
    const durationB = durationA + 4;
    const takes: GeneratedTake[] = [
      { id: "A", durationSec: durationA, seed: seed % 100000, peaks: waveformPeaks(seed, 6, 1, true) },
      { id: "B", durationSec: durationB, seed: (seed + 19) % 100000, peaks: waveformPeaks(seed + 19, 6, 1, true) },
    ];
    return takes;
  }
}
