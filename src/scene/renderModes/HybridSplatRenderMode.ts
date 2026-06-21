import type { RenderMode, RenderModeLifecycleContext } from '@/scene/renderModes/RenderMode';
import {
  DEFAULT_HYBRID_BRIDGE_SETTINGS,
  SparkHybridBridge,
  type HybridBridgeSettings,
  type HybridBridgeStatus,
} from '@/scene/spark/SparkHybridBridge';
import type { ParticleSimulationController } from '@/pop/gpu/ParticleSimulationController';

export type HybridSplatRenderSettings = HybridBridgeSettings;

export const DEFAULT_HYBRID_SPLAT_RENDER_SETTINGS: HybridSplatRenderSettings = {
  ...DEFAULT_HYBRID_BRIDGE_SETTINGS,
};

export class HybridSplatRenderMode implements RenderMode {
  readonly id = 'hybrid';
  readonly label = 'Hybrid Splat';
  private readonly bridge: SparkHybridBridge;

  constructor(bridge = new SparkHybridBridge()) {
    this.bridge = bridge;
  }

  mount(_context: RenderModeLifecycleContext) {
    return this.getStatus();
  }

  setParticleSimulation(simulation: ParticleSimulationController | null) {
    this.bridge.setParticleSimulation(simulation);
  }

  setSettings(settings: Partial<HybridSplatRenderSettings>) {
    this.bridge.setSettings(settings);
  }

  getStatus(): HybridBridgeStatus {
    return this.bridge.getStatus();
  }

  dispose() {
    this.bridge.dispose();
  }
}
