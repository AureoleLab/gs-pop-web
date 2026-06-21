import type {
  HybridBridgeCapability,
  HybridBridgeCapabilityState,
  HybridBridgeSettings,
} from '@/scene/spark/SparkHybridBridge';

export type SparkDynoBridgeAvailability = HybridBridgeCapabilityState;

export interface SparkDynoBridge {
  readonly isAvailable: boolean;
  readonly availability: SparkDynoBridgeAvailability;
  readonly capability: HybridBridgeCapability;
  setSettings(settings: Partial<HybridBridgeSettings>): void;
  setEffectBlend(blend: number): void;
  dispose(): void;
}
