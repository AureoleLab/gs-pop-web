import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HYBRID_BRIDGE_SETTINGS,
  SparkHybridBridge,
  clampHybridBridgeSettings,
  detectSparkHybridBridgeCapability,
} from '@/scene/spark/SparkHybridBridge';
import {
  DEFAULT_HYBRID_SPLAT_RENDER_SETTINGS,
  HybridSplatRenderMode,
} from '@/scene/renderModes/HybridSplatRenderMode';

describe('Spark hybrid bridge spike', () => {
  it('reports unsupported when public Spark APIs cannot safely bind app state textures', () => {
    const capability = detectSparkHybridBridgeCapability();

    expect(capability.state).toBe('unsupported');
    expect(capability.canBindExternalStateTexture).toBe(false);
    expect(capability.canMapParticleIndexToSplat).toBe(false);
    expect(capability.publicApiUsed).toContain('SplatMeshOptions.objectModifier');
    expect(capability.blocker).toMatch(/ping-pong GPU state textures/i);
  });

  it('clamps hybrid bridge settings to safe UI ranges', () => {
    expect(
      clampHybridBridgeSettings({
        effectBlend: 4,
        scaleMultiplier: -2,
        opacityMultiplier: Number.NaN,
      }),
    ).toEqual({
      effectBlend: 1,
      scaleMultiplier: 0,
      opacityMultiplier: 0,
    });
  });

  it('keeps a stable unsupported fallback status', () => {
    const bridge = new SparkHybridBridge();
    bridge.setSettings({ effectBlend: 0.75, scaleMultiplier: 2, opacityMultiplier: 0.5 });
    const status = bridge.getStatus();

    expect(status.state).toBe('unsupported');
    expect(status.fallbackMode).toBe('particle');
    expect(status.hasParticleState).toBe(false);
    expect(status.settings).toEqual({
      effectBlend: 0.75,
      scaleMultiplier: 2,
      opacityMultiplier: 0.5,
    });
  });

  it('defines render mode defaults and surfaces bridge status', () => {
    expect(DEFAULT_HYBRID_BRIDGE_SETTINGS).toEqual(DEFAULT_HYBRID_SPLAT_RENDER_SETTINGS);

    const renderMode = new HybridSplatRenderMode();
    expect(renderMode.id).toBe('hybrid');
    expect(renderMode.getStatus().state).toBe('unsupported');
    renderMode.dispose();
  });
});
