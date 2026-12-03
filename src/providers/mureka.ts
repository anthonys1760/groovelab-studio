import { ProviderConfigError, providerKeyPresent, type GenerateHooks, type GenerateInput, type GeneratedTake, type MusicProvider, type ProviderCapabilities } from "./types";

/** Mureka instrumental / accompaniment. Stubbed until a server route holds `MUREKA_API_KEY`. */
export class MurekaProvider implements MusicProvider {
  readonly id = "mureka" as const;
  readonly label = "Mureka";

  capabilities(): ProviderCapabilities {
    return {
      maxSeconds: 300,
      audioToAudio: true,
      inpaint: true,
      instrumental: true,
      variantsPerCall: 2,
      keyEnv: "MUREKA_API_KEY",
    };
  }

  estimateCostCents(_input: GenerateInput): number {
    return 9;
  }

  async generate(_input: GenerateInput, _hooks: GenerateHooks): Promise<GeneratedTake[]> {
    if (!providerKeyPresent("MUREKA_API_KEY")) {
      throw new ProviderConfigError(
        "Mureka needs MUREKA_API_KEY on the server. Reference uploads are trimmed to 30s mp3 outside this milestone.",
      );
    }
    throw new ProviderConfigError("Mureka adapter is not wired in Milestone 1.");
  }
}
