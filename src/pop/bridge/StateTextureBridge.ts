import type {
  ParticleStateTextureLayout,
  StateTextures,
} from '@/pop/gpu/StateTextures';

export interface StateTextureBridge {
  readonly stateTextures: StateTextures;
  readonly layout: ParticleStateTextureLayout;
  dispose(): void;
}

export type ParticleStateTextureBridgeDescriptor = {
  readonly layout: ParticleStateTextureLayout;
  readonly stateTextures: StateTextures;
};
