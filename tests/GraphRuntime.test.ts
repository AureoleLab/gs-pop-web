import { describe, expect, it, vi } from 'vitest';
import { GraphCompiler, mergeParamDefaults } from '@/pop/graph/GraphCompiler';
import { createDefaultNodeRegistry, NodeRegistry } from '@/pop/graph/NodeRegistry';
import type { GraphDocument } from '@/pop/graph/GraphDocument';
import {
  flowParticlePreviewGraph,
  modelParticlePreviewGraph,
  loadedSplatParticleGraph,
  proceduralParticleGraph,
} from '@/pop/graph/presets/defaultGraphs';
import { applyExecutionPlan } from '@/pop/graph/applyExecutionPlan';

describe('NodeRegistry', () => {
  it('registers and queries node definitions', () => {
    const registry = createDefaultNodeRegistry();

    expect(registry.has('ProceduralSource')).toBe(true);
    expect(registry.get('RenderParticles')?.outputs[0]?.dataType).toBe('render');
    expect(registry.list().map((definition) => definition.type)).toContain('RenderHybridUnsupported');
  });

  it('rejects duplicate node definitions', () => {
    const registry = new NodeRegistry();
    const definition = createDefaultNodeRegistry().get('GravityForce');

    expect(definition).toBeDefined();
    registry.register(definition!);
    expect(() => registry.register(definition!)).toThrow(/already registered/);
  });

  it('exposes particle point size with a zero minimum', () => {
    const definition = createDefaultNodeRegistry().get('RenderParticles');
    const pointSize = definition?.params.find((param) => param.name === 'pointSize');
    const flowStrength = definition?.params.find((param) => param.name === 'flowStrength');

    expect(pointSize).toMatchObject({ min: 0, max: 16 });
    expect(flowStrength).toMatchObject({ min: -0.15, max: 0.15 });
  });
});

describe('GraphCompiler', () => {
  it('topologically sorts a valid procedural graph and merges settings into a plan', () => {
    const result = compile(proceduralParticleGraph);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.plan.topologicalOrder[0]).toBe('source-procedural');
    expect(result.plan.source).toMatchObject({ type: 'procedural', maxParticles: 150_000 });
    expect(result.plan.simulation).toMatchObject({
      gravityStrength: 0,
      radialStrength: 0,
      drag: 0,
      isPlaying: true,
      motionMode: 'staticModel',
    });
    expect(result.plan.render).toMatchObject({
      mode: 'particle',
      pointSize: 0.45,
      opacity: 0.72,
      flowStrength: 0.035,
      flowSpeed: 0.45,
      flowScale: 3,
      flowDirection: 'y',
      flowFieldType: 'vortexTurbulence',
      flowAxis: 'y',
      vortexStrength: 0.012,
      axialStrength: 0.004,
      turbulenceStrength: 0.002,
      maxOffsetClamp: 0.02,
      transitionProgress: 1,
      debugFlowMode: 'normal',
      noiseAmplitude: 0.035,
      noiseSpeed: 0.45,
      noiseScale: 3,
      waveAxis: 'y',
    });
  });

  it('detects cycles', () => {
    const document: GraphDocument = {
      version: 1,
      nodes: [
        { id: 'a', type: 'GravityForce' },
        { id: 'b', type: 'Drag' },
      ],
      edges: [
        edge('ab', 'a', 'force', 'b', 'in'),
        edge('ba', 'b', 'out', 'a', 'source'),
      ],
    };
    const result = compile(document);

    expect(result.ok).toBe(false);
    expect(result.errors.some((error) => error.code === 'cycle-detected')).toBe(true);
  });

  it('detects missing node types', () => {
    const result = compile({
      version: 1,
      nodes: [{ id: 'missing', type: 'Nope' }],
      edges: [],
    });

    expect(result.ok).toBe(false);
    expect(result.errors[0]?.code).toBe('missing-node-type');
  });

  it('detects invalid ports and port type mismatches', () => {
    const invalidPort = compile({
      version: 1,
      nodes: [
        { id: 'source', type: 'ProceduralSource' },
        { id: 'render', type: 'RenderParticles' },
      ],
      edges: [edge('bad-port', 'source', 'missing', 'render', 'input')],
    });
    expect(invalidPort.ok).toBe(false);
    expect(invalidPort.errors[0]?.code).toBe('invalid-port');

    const mismatch = compile({
      version: 1,
      nodes: [
        { id: 'source', type: 'ProceduralSource' },
        { id: 'render', type: 'RenderParticles' },
      ],
      edges: [edge('mismatch', 'source', 'source', 'render', 'input')],
    });
    expect(mismatch.ok).toBe(false);
    expect(mismatch.errors[0]?.code).toBe('port-type-mismatch');
  });

  it('merges param defaults and warns about unknown params', () => {
    const registry = createDefaultNodeRegistry();
    const definition = registry.get('RenderParticles');

    expect(definition).toBeDefined();
    expect(
      mergeParamDefaults(
        { id: 'render', type: 'RenderParticles', params: { opacity: 0.5 } },
        definition!,
      ),
    ).toMatchObject({
      pointSize: 0.45,
      opacity: 0.5,
    });

    const result = compile({
      version: 1,
      nodes: [{ id: 'render', type: 'RenderParticles', params: { typo: 1 } }],
      edges: [],
    });

    expect(result.warnings[0]?.code).toBe('unknown-param');
  });

  it('compiles the loaded splat preset', () => {
    const result = compile(loadedSplatParticleGraph);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.plan.source?.type).toBe('loaded-splat');
    expect(result.plan.render.mode).toBe('particle');
  });
});

describe('applyExecutionPlan', () => {
  it('maps compiled plan parameters to runtime target methods', () => {
    const result = compile(proceduralParticleGraph);
    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    const target = {
      setActiveRenderMode: vi.fn(),
      setGpuSimulationPlaying: vi.fn(),
      setGpuSimulationForces: vi.fn(),
      setGpuSimulationDrag: vi.fn(),
      setGpuSimulationMotionMode: vi.fn(),
      setParticleRenderSettings: vi.fn(),
      setParticleSourceMaxParticles: vi.fn(),
      requestUseLoadedSplatAsParticles: vi.fn(),
      requestResetParticlesToProcedural: vi.fn(),
      setHybridBridgeSettings: vi.fn(),
    };
    const summary = applyExecutionPlan(result.plan, target);

    expect(target.setParticleSourceMaxParticles).toHaveBeenCalledWith(150_000);
    expect(target.requestResetParticlesToProcedural).toHaveBeenCalledOnce();
    expect(target.setGpuSimulationForces).toHaveBeenCalledWith({
      gravityStrength: 0,
      radialStrength: 0,
    });
    expect(target.setGpuSimulationDrag).toHaveBeenCalledWith(0);
    expect(target.setGpuSimulationMotionMode).toHaveBeenCalledWith('staticModel');
    expect(target.setParticleRenderSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        renderStyle: 'point',
        pointSize: 0.45,
        opacity: 0.72,
        flowStrength: 0.035,
        flowSpeed: 0.45,
        flowScale: 3,
        flowDirection: 'y',
        flowFieldType: 'vortexTurbulence',
        flowAxis: 'y',
        vortexStrength: 0.012,
        axialStrength: 0.004,
        turbulenceStrength: 0.002,
        maxOffsetClamp: 0.02,
        transitionProgress: 1,
        debugFlowMode: 'normal',
        noiseAmplitude: 0.035,
        noiseSpeed: 0.45,
        noiseScale: 3,
        waveAxis: 'y',
        maxOpacity: 0.28,
        useSourceOpacity: true,
        useSourceScale: true,
      }),
    );
    expect(target.setActiveRenderMode).toHaveBeenCalledWith('particle');
    expect(summary.sourceType).toBe('procedural');
  });

  it('compiles Model Particle Preview as a static, no-force preset', () => {
    const result = compile(modelParticlePreviewGraph);
    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.plan.source).toMatchObject({ type: 'loaded-splat', maxParticles: 150_000 });
    expect(result.plan.simulation).toMatchObject({
      gravityStrength: 0,
      radialStrength: 0,
      drag: 0,
      motionMode: 'staticModel',
      isPlaying: true,
    });
    expect(result.plan.render).toMatchObject({
      mode: 'particle',
      pointSize: 0.45,
      opacity: 0.72,
      flowStrength: 0.035,
      flowSpeed: 0.45,
      flowScale: 3,
      flowDirection: 'y',
      flowFieldType: 'vortexTurbulence',
      flowAxis: 'y',
      vortexStrength: 0.012,
      axialStrength: 0.004,
      turbulenceStrength: 0.002,
      maxOffsetClamp: 0.02,
      transitionProgress: 1,
      debugFlowMode: 'normal',
      noiseAmplitude: 0.035,
      noiseSpeed: 0.45,
      noiseScale: 3,
      waveAxis: 'y',
    });
  });

  it('keeps a 142k test scene in full mapping under the default loaded-splat budget', () => {
    const result = compile(modelParticlePreviewGraph);
    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(139_410).toBeLessThanOrEqual(result.plan.source?.maxParticles ?? 0);
  });

  it('compiles Flow Particle Preview with no physical force and visible shader flow', () => {
    const result = compile(flowParticlePreviewGraph);
    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.plan.source).toMatchObject({ type: 'loaded-splat', maxParticles: 150_000 });
    expect(result.plan.simulation).toMatchObject({
      gravityStrength: 0,
      radialStrength: 0,
      drag: 0,
      motionMode: 'staticModel',
    });
    expect(result.plan.render).toMatchObject({
      mode: 'particle',
      pointSize: 0.45,
      flowStrength: 0.035,
      flowSpeed: 0.45,
      flowScale: 3,
      flowDirection: 'y',
      flowFieldType: 'vortexTurbulence',
      flowAxis: 'y',
      debugFlowMode: 'normal',
    });
  });
});

function compile(document: GraphDocument) {
  return new GraphCompiler(createDefaultNodeRegistry()).compile(document);
}

function edge(
  id: string,
  sourceNodeId: string,
  sourcePort: string,
  targetNodeId: string,
  targetPort: string,
) {
  return {
    id,
    sourceNodeId,
    sourcePort,
    targetNodeId,
    targetPort,
  };
}
