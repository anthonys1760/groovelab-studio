import { ProviderConfigError, providerKeyPresent, type GenerateHooks, type GenerateInput, type GeneratedTake, type MusicProvider, type ProviderCapabilities } from "./types";

/** ACE-Step on fal.ai. Stubbed until a server route holds `FAL_KEY`. */
export class AceStepProvider implements MusicProvider {
  readonly id = "ace-step" as const;
  readonly label = "ACE-Step";

  capabilities(): ProviderCapabilities {
    return {
      maxSeconds: 600,
      audioToAudio: true,
      inpaint: true,
      instrumental: true,
      variantsPerCall: 1,
      keyEnv: "FAL_KEY",
    };
  }

  estimateCostCents(input: GenerateInput): number {
    return Math.max(1, Math.round(input.durationSec * 0.02));
  }

  async generate(_input: GenerateInput, _hooks: GenerateHooks): Promise<GeneratedTake[]> {
    if (!providerKeyPresent("FAL_KEY")) {
      throw new ProviderConfigError(
        "ACE-Step needs FAL_KEY on the server. The mock provider covers local A/B takes for now.",
      );
    }
    throw new ProviderConfigError("ACE-Step adapter is not wired in Milestone 1.");
  }
}
