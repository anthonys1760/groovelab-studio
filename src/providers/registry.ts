import { AceStepProvider } from "./aceStep";
import { MockMusicProvider } from "./mockProvider";
import { MurekaProvider } from "./mureka";
import { StableAudioProvider } from "./stableAudio";
import type { MusicProvider } from "./types";
import type { ProviderId } from "../types";

const registry: Record<ProviderId, MusicProvider> = {
  mock: new MockMusicProvider(),
  "stable-audio": new StableAudioProvider(),
  mureka: new MurekaProvider(),
  "ace-step": new AceStepProvider(),
};

export function getProvider(id: ProviderId): MusicProvider {
  return registry[id];
}

export function listProviders(): MusicProvider[] {
  return [registry.mock, registry["stable-audio"], registry.mureka, registry["ace-step"]];
}
