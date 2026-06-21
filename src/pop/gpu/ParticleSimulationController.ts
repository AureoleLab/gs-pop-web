import * as THREE from 'three';
import type { ParticleBounds, ParticleSourceData } from '@/pop/bridge/SplatToParticleMapper';
import {
  createParticleStateTextures,
  estimateParticleStateMemoryBytes,
  formatMemorySize,
  type ParticleStateTextures,
} from '@/pop/gpu/StateTextures';
import { InitStatePass } from '@/pop/gpu/passes/InitStatePass';
import { ForcePass, type ForcePassSettings } from '@/pop/gpu/passes/ForcePass';
import { IntegratePass } from '@/pop/gpu/passes/IntegratePass';
import { LifePass } from '@/pop/gpu/passes/LifePass';
import { DebugStatePass } from '@/pop/gpu/passes/DebugStatePass';

export type ParticleMotionMode = 'simulate' | 'staticModel';

export type ParticleSimulationSettings = ForcePassSettings & {
  readonly isPlaying: boolean;
  readonly drag: number;
  readonly motionMode: ParticleMotionMode;
  readonly maxDisplacement?: number;
};

export type ParticleSimulationStatus = {
  readonly particleCount: number;
  readonly sourceBounds: ParticleBounds;
  readonly textureSize: {
    readonly width: number;
    readonly height: number;
  };
  readonly memoryEstimate: string;
  readonly isReady: boolean;
  readonly lastError: string | null;
};

export class ParticleSimulationController {
  readonly particleCount: number;
  readonly sourceBounds: ParticleBounds;
  readonly state: ParticleStateTextures;
  readonly initPass: InitStatePass;
  readonly forcePass: ForcePass;
  readonly integratePass: IntegratePass;
  readonly lifePass: LifePass;
  readonly debugPass: DebugStatePass;
  readonly sourceScaleTexture: THREE.DataTexture;
  isReady = false;
  lastError: string | null = null;
  private settings: ParticleSimulationSettings = {
    isPlaying: true,
    gravityStrength: 0,
    radialStrength: 0,
    drag: 0,
    motionMode: 'staticModel',
    maxDisplacement: 0,
  };

  constructor(renderer: THREE.WebGLRenderer, source: ParticleSourceData) {
    this.particleCount = source.particleCount;
    this.sourceBounds = source.bounds;
    this.state = createParticleStateTextures(source);
    this.initPass = new InitStatePass(renderer, this.state);
    this.forcePass = new ForcePass(renderer, this.state);
    this.integratePass = new IntegratePass(renderer, this.state);
    this.lifePass = new LifePass(renderer, this.state);
    this.debugPass = new DebugStatePass(this.state);
    this.sourceScaleTexture = createSourceScaleTexture(source);
    this.reset();
  }

  setSettings(settings: Partial<ParticleSimulationSettings>) {
    this.settings = {
      ...this.settings,
      ...settings,
    };
    this.forcePass.setSettings(this.settings);
    this.integratePass.setDrag(this.settings.drag);
    this.integratePass.setMaxDisplacement(this.settings.maxDisplacement ?? 0);
  }

  update(deltaTime: number) {
    if (!this.settings.isPlaying || !this.isReady) {
      return;
    }

    this.step(deltaTime);
  }

  step(deltaTime = 1 / 60) {
    if (!this.isReady) {
      return;
    }

    if (this.settings.motionMode === 'staticModel') {
      this.lastError = null;
      return;
    }

    try {
      this.forcePass.execute(deltaTime);
      this.integratePass.execute(deltaTime);
      this.lifePass.execute(deltaTime);
      this.lastError = null;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'GPU simulation step failed.';
      this.isReady = false;
    }
  }

  reset() {
    try {
      this.initPass.execute();
      this.forcePass.setSettings(this.settings);
      this.isReady = true;
      this.lastError = null;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'GPU simulation initialization failed.';
      this.isReady = false;
    }
  }

  get positionTexture() {
    return this.debugPass.positionTexture;
  }

  get colorTexture() {
    return this.debugPass.colorTexture;
  }

  getStatus(): ParticleSimulationStatus {
    return {
      particleCount: this.particleCount,
      sourceBounds: this.sourceBounds,
      textureSize: {
        width: this.state.width,
        height: this.state.height,
      },
      memoryEstimate: formatMemorySize(estimateParticleStateMemoryBytes(this.state.layout)),
      isReady: this.isReady,
      lastError: this.lastError,
    };
  }

  dispose() {
    this.initPass.dispose();
    this.forcePass.dispose();
    this.integratePass.dispose();
    this.lifePass.dispose();
    this.sourceScaleTexture.dispose();
    this.state.dispose();
  }
}

function createSourceScaleTexture(source: ParticleSourceData) {
  const { width, height, capacity } = source.textureLayout;
  const data = new Float32Array(capacity * 4);

  for (let particleIndex = 0; particleIndex < source.particleCount; particleIndex += 1) {
    const vec3Offset = particleIndex * 3;
    const offset = particleIndex * 4;
    const sx = Math.max(source.attributes.Scale[vec3Offset] ?? 0.01, 0.0001);
    const sy = Math.max(source.attributes.Scale[vec3Offset + 1] ?? sx, 0.0001);
    const sz = Math.max(source.attributes.Scale[vec3Offset + 2] ?? sx, 0.0001);

    data[offset] = sx;
    data[offset + 1] = sy;
    data[offset + 2] = sz;
    data[offset + 3] = (sx + sy + sz) / 3;
  }

  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  texture.name = 'particle-source-scale';
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
}
