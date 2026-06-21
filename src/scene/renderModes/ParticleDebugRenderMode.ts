import type { ParticleSimulationController } from '@/pop/gpu/ParticleSimulationController';
import {
  ParticleSpriteRenderMode,
  createParticleSpriteGeometry,
  type ParticleSpriteRenderSettings,
} from '@/scene/renderModes/ParticleSpriteRenderMode';

export class ParticleDebugRenderMode {
  private readonly spriteMode: ParticleSpriteRenderMode;

  constructor(simulation: ParticleSimulationController) {
    this.spriteMode = new ParticleSpriteRenderMode(simulation, {
      pointSize: 2.4,
      opacity: 1,
      colorMode: 'age',
    });
    this.points.name = 'ParticleDebugRenderModePoints';
  }

  get points() {
    return this.spriteMode.points;
  }

  updateTextures() {
    this.spriteMode.updateTextures();
  }

  setSettings(settings: Partial<ParticleSpriteRenderSettings>) {
    this.spriteMode.setSettings(settings);
  }

  dispose() {
    this.spriteMode.dispose();
  }
}

export { createParticleSpriteGeometry as createParticleGeometry };
