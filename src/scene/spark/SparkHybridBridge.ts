import type * as THREE from 'three';
import type { ParticleSimulationController } from '@/pop/gpu/ParticleSimulationController';

export type HybridBridgeCapabilityState = 'supported' | 'unsupported' | 'experimental' | 'error';

export type HybridBridgeCapability = {
  readonly state: HybridBridgeCapabilityState;
  readonly canBindExternalStateTexture: boolean;
  readonly canMapParticleIndexToSplat: boolean;
  readonly publicApiUsed: readonly string[];
  readonly reason: string;
  readonly blocker: string | null;
};

export type HybridBridgeSettings = {
  readonly effectBlend: number;
  readonly scaleMultiplier: number;
  readonly opacityMultiplier: number;
};

export type HybridBridgeTextureBindings = {
  readonly positionTexture: THREE.Texture;
  readonly colorTexture: THREE.Texture;
  readonly textureWidth: number;
  readonly textureHeight: number;
  readonly particleCount: number;
};

export type HybridBridgeStatus = {
  readonly state: HybridBridgeCapabilityState;
  readonly capability: HybridBridgeCapability;
  readonly settings: HybridBridgeSettings;
  readonly hasParticleState: boolean;
  readonly lastError: string | null;
  readonly fallbackMode: 'particle';
};

export const DEFAULT_HYBRID_BRIDGE_SETTINGS: HybridBridgeSettings = {
  effectBlend: 0,
  scaleMultiplier: 1,
  opacityMultiplier: 1,
};

const PUBLIC_SPARK_APIS = [
  'SplatMeshOptions.objectModifier',
  'SplatMeshOptions.worldModifier',
  'GsplatModifier',
  'dynoSampler2D',
  'splitGsplat/combineGsplat',
] as const;

const HYBRID_BLOCKER =
  'Spark exposes public Gsplat modifiers and sampler uniforms, but this version does not expose a documented adapter that binds this app\'s ping-pong GPU state textures to a loaded SplatMesh with a stable splat-index to particle-index contract.';

export function detectSparkHybridBridgeCapability(): HybridBridgeCapability {
  return {
    state: 'unsupported',
    canBindExternalStateTexture: false,
    canMapParticleIndexToSplat: false,
    publicApiUsed: PUBLIC_SPARK_APIS,
    reason:
      'Hybrid modifier support is visible in Spark public types, but safe external GPU state texture driving is not complete through documented APIs.',
    blocker: HYBRID_BLOCKER,
  };
}

export function createHybridTextureBindings(
  simulation: ParticleSimulationController,
): HybridBridgeTextureBindings {
  return {
    positionTexture: simulation.positionTexture,
    colorTexture: simulation.colorTexture,
    textureWidth: simulation.state.width,
    textureHeight: simulation.state.height,
    particleCount: simulation.particleCount,
  };
}

export function clampHybridBridgeSettings(
  settings: Partial<HybridBridgeSettings>,
  previous: HybridBridgeSettings = DEFAULT_HYBRID_BRIDGE_SETTINGS,
): HybridBridgeSettings {
  return {
    effectBlend: clamp01(settings.effectBlend ?? previous.effectBlend),
    scaleMultiplier: clamp(settings.scaleMultiplier ?? previous.scaleMultiplier, 0, 8),
    opacityMultiplier: clamp(settings.opacityMultiplier ?? previous.opacityMultiplier, 0, 4),
  };
}

export class SparkHybridBridge {
  private readonly capability = detectSparkHybridBridgeCapability();
  private settings = DEFAULT_HYBRID_BRIDGE_SETTINGS;
  private bindings: HybridBridgeTextureBindings | null = null;
  private lastError: string | null = null;

  setParticleSimulation(simulation: ParticleSimulationController | null) {
    this.bindings = simulation ? createHybridTextureBindings(simulation) : null;
  }

  setSettings(settings: Partial<HybridBridgeSettings>) {
    this.settings = clampHybridBridgeSettings(settings, this.settings);
  }

  getStatus(): HybridBridgeStatus {
    return {
      state: this.capability.state,
      capability: this.capability,
      settings: this.settings,
      hasParticleState: this.bindings !== null,
      lastError: this.lastError,
      fallbackMode: 'particle',
    };
  }

  dispose() {
    this.bindings = null;
    this.lastError = null;
  }
}

function clamp01(value: number) {
  return clamp(value, 0, 1);
}

function clamp(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) {
    return min;
  }

  return Math.min(Math.max(value, min), max);
}
