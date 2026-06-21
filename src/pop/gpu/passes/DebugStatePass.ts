import type { ParticleStateTextures } from '@/pop/gpu/StateTextures';

export class DebugStatePass {
  readonly id = 'debug-state';

  constructor(private readonly state: ParticleStateTextures) {}

  get positionTexture() {
    return this.state.targets.positionAge.read.texture;
  }

  get colorTexture() {
    return this.state.targets.colorAlpha.read.texture;
  }
}
