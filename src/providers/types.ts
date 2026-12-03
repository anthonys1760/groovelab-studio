import type { ProviderId, TakeId } from "../types";

export type ProviderCapabilities = {
  maxSeconds: number;
  audioToAudio: boolean;
  inpaint: boolean;
  instrumental: boolean;
  variantsPerCall: number;
  /** Human note for the adapter, shown when a key is missing. */
  keyEnv: string | null;
};

export type GenerateInput = {
  prompt: string;
  lyrics?: string;
  bpm: number;
  musicalKey: string;
  durationSec: number;
  seedMidi: boolean;
  midiNoteCount: number;
  midiBars: number;
  presetId: string;
  seedTake?: TakeId | null;
};

export type GeneratedTake = {
  id: TakeId;
  durationSec: number;
  seed: number;
  peaks: number[];
};

export type GenerateHooks = {
  onProgress: (take: TakeId, progress: number) => void;
  signal?: AbortSignal;
};

export interface MusicProvider {
  id: ProviderId;
  label: string;
  capabilities(): ProviderCapabilities;
  estimateCostCents(input: GenerateInput): number;
  generate(input: GenerateInput, hooks: GenerateHooks): Promise<GeneratedTake[]>;
}

export class ProviderConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderConfigError";
  }
}

/**
 * Milestone 1 never reads provider secrets in the browser.
 * Server adapters will check real env vars later; the client always reports them absent.
 */
export function providerKeyPresent(_name: "STABILITY_API_KEY" | "MUREKA_API_KEY" | "FAL_KEY"): boolean {
  return false;
}
