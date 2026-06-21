import { describe, expect, it } from 'vitest';
import { useAppStore } from '@/app/store/useAppStore';
import { GraphCompiler } from '@/pop/graph/GraphCompiler';
import { createDefaultNodeRegistry } from '@/pop/graph/NodeRegistry';
import {
  builtinGraphPresets,
  flowParticlePreviewGraph,
  modelParticlePreviewGraph,
  simpleFlowDemoGraph,
} from '@/pop/graph/presets/defaultGraphs';
import { createGraphPresetFromDocument } from '@/pop/graph/presets/GraphPreset';
import {
  parseGraphPreset,
  serializeGraphPreset,
  validateGraphPreset,
} from '@/pop/graph/presets/GraphPresetSerializer';

describe('GraphPreset serialization', () => {
  it('serializes, parses, and validates a graph preset', () => {
    const preset = createGraphPresetFromDocument(simpleFlowDemoGraph, {
      id: 'test-simple-flow',
      name: 'Test Simple Flow',
      description: 'Test preset',
      tags: ['test'],
    });
    const serialized = serializeGraphPreset(preset);
    const parsed = parseGraphPreset(serialized);

    expect(validateGraphPreset(preset).ok).toBe(true);
    expect(parsed.ok).toBe(true);

    if (parsed.ok) {
      expect(parsed.preset.name).toBe('Test Simple Flow');
      expect(parsed.preset.graphDocument.name).toBe('Simple Flow Demo');
    }
  });

  it('rejects invalid JSON and invalid schema', () => {
    expect(parseGraphPreset('{nope').ok).toBe(false);
    expect(validateGraphPreset({ id: 'missing-fields' }).ok).toBe(false);
  });

  it('compiles all built-in presets including Simple Flow Demo', () => {
    const compiler = new GraphCompiler(createDefaultNodeRegistry());

    for (const preset of builtinGraphPresets) {
      const result = compiler.compile(preset.graphDocument);
      expect(result.ok, preset.name).toBe(true);
    }

    const simpleFlow = compiler.compile(simpleFlowDemoGraph);
    expect(simpleFlow.ok).toBe(true);
    if (simpleFlow.ok) {
      expect(simpleFlow.plan.source).toMatchObject({
        type: 'loaded-splat',
        maxParticles: 150_000,
      });
      expect(simpleFlow.plan.render.mode).toBe('particle');
    }

    const modelPreview = compiler.compile(modelParticlePreviewGraph);
    expect(modelPreview.ok).toBe(true);
    if (modelPreview.ok) {
      expect(modelPreview.plan.simulation).toMatchObject({
        gravityStrength: 0,
        radialStrength: 0,
        drag: 0,
        motionMode: 'staticModel',
      });
      expect(modelPreview.plan.render).toMatchObject({
        pointSize: 0.45,
        flowStrength: 0.035,
        flowScale: 3,
        flowDirection: 'y',
        debugFlowMode: 'normal',
        noiseAmplitude: 0.035,
        noiseScale: 3,
        waveAxis: 'y',
      });
    }

    const flowPreview = compiler.compile(flowParticlePreviewGraph);
    expect(flowPreview.ok).toBe(true);
    if (flowPreview.ok) {
      expect(flowPreview.plan.simulation).toMatchObject({
        gravityStrength: 0,
        radialStrength: 0,
        drag: 0,
        motionMode: 'staticModel',
      });
      expect(flowPreview.plan.render).toMatchObject({
        flowStrength: 0.035,
        transitionProgress: 1,
      });
    }
  });

  it('updates GraphDocument when an imported preset is loaded into the store', () => {
    const preset = builtinGraphPresets.find((item) => item.id === 'builtin-simple-flow-demo');
    expect(preset).toBeDefined();

    useAppStore.getState().setCurrentGraphDocument(preset!.graphDocument);
    useAppStore.getState().setLastPresetMetadata({
      id: preset!.id,
      name: preset!.name,
      description: preset!.description,
      version: preset!.version,
      updatedAt: preset!.updatedAt,
      tags: preset!.tags,
      appCompatibilityVersion: preset!.appCompatibilityVersion,
    });

    expect(useAppStore.getState().currentGraphDocument.name).toBe('Simple Flow Demo');
    expect(useAppStore.getState().lastPresetMetadata?.name).toBe('Simple Flow Demo');
  });
});
