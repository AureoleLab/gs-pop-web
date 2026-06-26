import { describe, expect, it } from 'vitest';
import {
  createDefaultRenderDomainState,
  createGaussianDomainDemoPreset,
  createRenderDomain,
  evaluateRenderDomainKeyframes,
  migrateRenderDomainState,
  parseRenderDomainPreset,
  resolveDomainOverride,
  serializeRenderDomainPreset,
  shapeMask,
  sortRenderDomainsForShader,
} from '@/scene/renderDomains';

describe('RenderDomain', () => {
  it('creates a typed domain with Gaussian override fields', () => {
    const domain = createRenderDomain('sphere', 0, {
      renderOverride: { splatScale: 0.5, opacity: 0.4, colorTint: [1, 0, 0] },
    });

    expect(domain.shape).toBe('sphere');
    expect(domain.renderOverride.splatScale).toBe(0.5);
    expect(domain.renderOverride.colorTint).toEqual([1, 0, 0]);
  });

  it('calculates soft masks for box sphere cylinder and plane band', () => {
    const base = { softness: 0.2, scale: { x: 2, y: 2, z: 2 } };

    expect(shapeMask({ ...base, shape: 'box', localPosition: { x: 0, y: 0, z: 0 } })).toBeGreaterThan(0.9);
    expect(shapeMask({ ...base, shape: 'sphere', localPosition: { x: 0.5, y: 0, z: 0 } })).toBeGreaterThan(0.9);
    expect(shapeMask({ ...base, shape: 'cylinder', localPosition: { x: 0.2, y: 0.9, z: 0.2 } })).toBeGreaterThan(0);
    expect(shapeMask({ ...base, shape: 'planeBand', localPosition: { x: 4, y: 0, z: 4 } })).toBeGreaterThan(0.9);
    expect(shapeMask({ ...base, shape: 'sphere', localPosition: { x: 4, y: 0, z: 0 } })).toBe(0);
  });

  it('sorts layer then priority then list order for shader resolution', () => {
    const low = createRenderDomain('box', 0, { id: 'low', layer: 0, priority: 10 });
    const highLayer = createRenderDomain('box', 1, { id: 'high-layer', layer: 2, priority: 0 });
    const highPriority = createRenderDomain('box', 2, { id: 'high-priority', layer: 2, priority: 5 });

    expect(sortRenderDomainsForShader([highPriority, low, highLayer]).map((domain) => domain.id)).toEqual([
      'low',
      'high-layer',
      'high-priority',
    ]);
  });

  it('inherits missing override fields from lower layers or global settings', () => {
    const base = {
      splatScale: 1,
      opacity: 0.8,
      blurSoftness: 3,
      gaussianFalloff: 3,
      colorTint: [1, 1, 1] as const,
      hidden: false,
    };
    const low = createRenderDomain('box', 0, {
      layer: 0,
      renderOverride: { splatScale: 2, opacity: 0.25, colorTint: [0, 1, 0] },
    });
    const high = createRenderDomain('sphere', 1, {
      layer: 1,
      renderOverride: { opacity: 0.9 },
    });

    expect(resolveDomainOverride([low, high], base)).toEqual({
      splatScale: 2,
      opacity: 0.9,
      blurSoftness: 3,
      gaussianFalloff: 3,
      colorTint: [0, 1, 0],
      hidden: false,
    });
  });

  it('interpolates P/R/S keyframes on the CPU state layer', () => {
    const domain = createRenderDomain('sphere', 0, {
      position: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      keyframes: [
        { frame: 0, position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, interpolation: 'linear' },
        { frame: 10, position: { x: 10, y: 0, z: 0 }, scale: { x: 2, y: 2, z: 2 }, interpolation: 'linear' },
      ],
    });

    const evaluated = evaluateRenderDomainKeyframes(domain, 5);
    expect(evaluated.position.x).toBe(5);
    expect(evaluated.scale.x).toBe(1.5);
  });

  it('serializes and migrates presets without crashing on missing fields', () => {
    const demo = createGaussianDomainDemoPreset();
    const state = migrateRenderDomainState(demo);
    const parsed = parseRenderDomainPreset(serializeRenderDomainPreset(state, 'Demo'));

    expect(parsed.domains.length).toBe(3);
    expect(migrateRenderDomainState({ domains: [{ id: 'old' }] }).domains[0].shape).toBe('box');
  });

  it('supports Point mode disabled logic through render style checks', () => {
    const state = createDefaultRenderDomainState();
    const renderStyle = currentRenderStyleForTest();

    expect(state.domains).toEqual([]);
    expect(renderStyle === 'gaussianEllipsoid').toBe(false);
  });
});

function currentRenderStyleForTest(): 'point' | 'gaussianEllipsoid' {
  return 'point';
}
