import { ProviderConfigError, providerKeyPresent, type GenerateHooks, type GenerateInput, type GeneratedTake, type MusicProvider, type ProviderCapabilities } from "./types";

/** Stable Audio 3.0 (Stability API). Stubbed until a server route holds `STABILITY_API_KEY`. */
export class StableAudioProvider implements MusicProvider {
  readonly id = "stable-audio" as const;
  readonly label = "Stable Audio 3.0";

  capabilities(): ProviderCapabilities {
    return {
      maxSeconds: 380,
      audioToAudio: true,
      inpaint: true,
      instrumental: true,
      variantsPerCall: 1,
      keyEnv: "STABILITY_API_KEY",
    };
  }

  estimateCostCents(_input: GenerateInput): number {
    return 8;
  }

  async generate(_input: GenerateInput, _hooks: GenerateHooks): Promise<GeneratedTake[]> {
    if (!providerKeyPresent("STABILITY_API_KEY")) {
      throw new ProviderConfigError(
        "Stable Audio 3.0 needs STABILITY_API_KEY on the server. Local studio playback uses the mock provider.",
      );
    }
    throw new ProviderConfigError("Stable Audio 3.0 adapter is not wired in Milestone 1.");
  }
}
