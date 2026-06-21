import type {
  GraphParamSchema,
  GraphParamValue,
  GraphPort,
} from '@/pop/graph/GraphDocument';
import type { CompiledNode, GraphCompileContext } from '@/pop/graph/ExecutionPlan';

export type NodeCategory = 'source' | 'force' | 'simulation' | 'render';

export type NodeDefinition = {
  readonly type: string;
  readonly label: string;
  readonly category: NodeCategory;
  readonly inputs: readonly GraphPort[];
  readonly outputs: readonly GraphPort[];
  readonly params: readonly GraphParamSchema[];
  readonly attributesRead: readonly string[];
  readonly attributesWrite: readonly string[];
  compile(context: GraphCompileContext): CompiledNode;
};

export type NodePort = GraphPort;
export type ParamSchema = GraphParamSchema;
export type PopNodeDefinition = NodeDefinition;

export class NodeRegistry {
  private readonly definitions = new Map<string, NodeDefinition>();

  register(definition: NodeDefinition) {
    if (this.definitions.has(definition.type)) {
      throw new Error(`Node definition already registered: ${definition.type}`);
    }

    this.definitions.set(definition.type, definition);
  }

  get(type: string) {
    return this.definitions.get(type);
  }

  has(type: string) {
    return this.definitions.has(type);
  }

  list() {
    return [...this.definitions.values()];
  }
}

export function createDefaultNodeRegistry() {
  const registry = new NodeRegistry();

  for (const definition of DEFAULT_NODE_DEFINITIONS) {
    registry.register(definition);
  }

  return registry;
}

export const DEFAULT_NODE_DEFINITIONS: readonly NodeDefinition[] = [
  sourceNode('SplatSource', 'Splat Source', 'loaded-splat', [
    numberParam('maxParticles', 150_000, 1_000, 300_000),
  ]),
  sourceNode('ProceduralSource', 'Procedural Source', 'procedural', [
    numberParam('particleCount', 12_000, 1_000, 300_000),
    numberParam('maxParticles', 150_000, 1_000, 300_000),
  ]),
  forceNode('GravityForce', 'Gravity Force', 'gravityStrength', [
    numberParam('strength', 0, -4, 4),
  ]),
  forceNode('AttractorForce', 'Attractor Force', 'radialStrength', [
    numberParam('strength', 0, -8, 8),
  ]),
  simulationNode('Drag', 'Drag', [
    numberParam('drag', 0, 0, 4),
  ]),
  simulationNode('Integrate', 'Integrate', [
    booleanParam('isPlaying', true),
    selectParam('motionMode', 'staticModel', ['staticModel', 'simulate']),
  ]),
  simulationNode('Life', 'Life', [
    numberParam('lifeMultiplier', 1, 0.1, 10),
  ]),
  renderNode('RenderParticles', 'Render Particles', 'particle', [
    selectParam('renderStyle', 'point', ['point', 'gaussianEllipsoid']),
    numberParam('pointSize', 0.45, 0, 16),
    numberParam('opacity', 0.72, 0, 1),
    numberParam('flowStrength', 0.035, -0.15, 0.15),
    numberParam('flowSpeed', 0.45, 0, 3),
    numberParam('flowScale', 3, 0.01, 12),
    selectParam('flowDirection', 'y', ['x', 'y', 'z', 'radial']),
    selectParam('flowFieldType', 'vortexTurbulence', ['none', 'wave', 'vortex', 'vortexTurbulence', 'turbulence']),
    selectParam('flowAxis', 'y', ['x', 'y', 'z']),
    numberParam('vortexStrength', 0.012, 0, 0.08),
    numberParam('swirlScale', 4, 0.1, 16),
    numberParam('axialStrength', 0.004, 0, 0.04),
    numberParam('turbulenceStrength', 0.002, 0, 0.04),
    numberParam('maxOffsetClamp', 0.02, 0, 0.2),
    numberParam('transitionProgress', 1, 0, 1),
    selectParam('debugFlowMode', 'normal', ['off', 'normal', 'exaggerated']),
    numberParam('ellipsoidSize', 1, 0, 8),
    numberParam('splatScale', 1.35, 0, 12),
    numberParam('maxOpacity', 0.28, 0, 1),
    numberParam('minRadius', 0.65, 0, 64),
    numberParam('maxRadius', 18, 0, 128),
    numberParam('blurSoftness', 3.2, 0.001, 12),
    numberParam('gaussianFalloff', 3.2, 0.001, 12),
    numberParam('alphaCutoff', 0.004, 0, 0.5),
    booleanParam('useSourceOpacity', true),
    booleanParam('useSourceScale', true),
  ]),
  renderNode('RenderGaussian', 'Render Gaussian', 'gaussian', []),
  renderNode('RenderHybridUnsupported', 'Render Hybrid Unsupported', 'hybrid', [
    numberParam('effectBlend', 0, 0, 1),
    numberParam('scaleMultiplier', 1, 0, 8),
    numberParam('opacityMultiplier', 1, 0, 4),
  ]),
];

function sourceNode(
  type: string,
  label: string,
  sourceType: 'procedural' | 'loaded-splat',
  params: readonly GraphParamSchema[],
): NodeDefinition {
  return {
    type,
    label,
    category: 'source',
    inputs: [],
    outputs: [{ name: 'source', dataType: 'source' }],
    params,
    attributesRead: [],
    attributesWrite: ['P0', 'P', 'Vel', 'Color'],
    compile: ({ node, params: mergedParams }) => ({
      nodeId: node.id,
      nodeType: node.type,
      category: 'source',
      params: mergedParams,
      source: {
        type: sourceType,
        maxParticles: numberValue(
          mergedParams.maxParticles,
          sourceType === 'procedural' ? numberValue(mergedParams.particleCount, 12_000) : 150_000,
        ),
        particleCount: sourceType === 'procedural' ? numberValue(mergedParams.particleCount, 12_000) : null,
      },
    }),
  };
}

function forceNode(
  type: string,
  label: string,
  target: 'gravityStrength' | 'radialStrength',
  params: readonly GraphParamSchema[],
): NodeDefinition {
  return {
    type,
    label,
    category: 'force',
    inputs: [{ name: 'source', dataType: 'source', optional: true }],
    outputs: [{ name: 'force', dataType: 'force' }],
    params,
    attributesRead: ['P'],
    attributesWrite: ['Force'],
    compile: ({ node, params: mergedParams }) => ({
      nodeId: node.id,
      nodeType: node.type,
      category: 'force',
      params: mergedParams,
      simulation: {
        [target]: numberValue(mergedParams.strength, 0),
      },
    }),
  };
}

function simulationNode(
  type: string,
  label: string,
  params: readonly GraphParamSchema[],
): NodeDefinition {
  return {
    type,
    label,
    category: 'simulation',
    inputs: [{ name: 'in', dataType: type === 'Life' ? 'simulation' : 'force', optional: true }],
    outputs: [{ name: 'out', dataType: type === 'Drag' ? 'force' : 'simulation' }],
    params,
    attributesRead: ['P', 'Vel', 'Force', 'Age', 'Life'],
    attributesWrite: ['P', 'Vel', 'Age'],
    compile: ({ node, params: mergedParams }) => ({
      nodeId: node.id,
      nodeType: node.type,
      category: 'simulation',
      params: mergedParams,
      simulation: {
        drag: typeof mergedParams.drag === 'number' ? numberValue(mergedParams.drag, 0) : undefined,
        isPlaying:
          typeof mergedParams.isPlaying === 'boolean' ? mergedParams.isPlaying : undefined,
        motionMode:
          mergedParams.motionMode === 'simulate' || mergedParams.motionMode === 'staticModel'
            ? mergedParams.motionMode
            : undefined,
        lifeMultiplier:
          typeof mergedParams.lifeMultiplier === 'number'
            ? numberValue(mergedParams.lifeMultiplier, 1)
            : undefined,
      },
    }),
  };
}

function renderNode(
  type: string,
  label: string,
  mode: 'gaussian' | 'particle' | 'hybrid',
  params: readonly GraphParamSchema[],
): NodeDefinition {
  return {
    type,
    label,
    category: 'render',
    inputs: [{ name: 'input', dataType: 'simulation', optional: true }],
    outputs: [{ name: 'render', dataType: 'render' }],
    params,
    attributesRead: ['P', 'Color'],
    attributesWrite: [],
    compile: ({ node, params: mergedParams }) => ({
      nodeId: node.id,
      nodeType: node.type,
      category: 'render',
      params: mergedParams,
      render: {
        mode,
        renderStyle:
          mergedParams.renderStyle === 'gaussianEllipsoid' || mergedParams.renderStyle === 'point'
            ? mergedParams.renderStyle
            : 'point',
        pointSize: numberValue(mergedParams.pointSize, 0.45),
        opacity: numberValue(mergedParams.opacity, 0.72),
        flowStrength: numberValue(mergedParams.flowStrength, numberValue(mergedParams.noiseAmplitude, 0.035)),
        flowSpeed: numberValue(mergedParams.flowSpeed, numberValue(mergedParams.noiseSpeed, 0.45)),
        flowScale: numberValue(mergedParams.flowScale, numberValue(mergedParams.noiseScale, 3)),
        flowDirection:
          mergedParams.flowDirection === 'x' ||
          mergedParams.flowDirection === 'y' ||
          mergedParams.flowDirection === 'z' ||
          mergedParams.flowDirection === 'radial'
            ? mergedParams.flowDirection
            : mergedParams.waveAxis === 'x' ||
                mergedParams.waveAxis === 'y' ||
                mergedParams.waveAxis === 'z' ||
                mergedParams.waveAxis === 'radial'
              ? mergedParams.waveAxis
            : 'y',
        flowFieldType: flowFieldTypeValue(mergedParams.flowFieldType, 'vortexTurbulence'),
        flowAxis:
          mergedParams.flowAxis === 'x' || mergedParams.flowAxis === 'y' || mergedParams.flowAxis === 'z'
            ? mergedParams.flowAxis
            : 'y',
        vortexStrength: numberValue(mergedParams.vortexStrength, 0.012),
        swirlScale: numberValue(mergedParams.swirlScale, 4),
        axialStrength: numberValue(mergedParams.axialStrength, 0.004),
        turbulenceStrength: numberValue(mergedParams.turbulenceStrength, 0.002),
        maxOffsetClamp: numberValue(mergedParams.maxOffsetClamp, 0.02),
        transitionProgress: numberValue(mergedParams.transitionProgress, 1),
        debugFlowMode:
          mergedParams.debugFlowMode === 'off' ||
          mergedParams.debugFlowMode === 'normal' ||
          mergedParams.debugFlowMode === 'exaggerated'
            ? mergedParams.debugFlowMode
            : 'normal',
        noiseAmplitude: numberValue(mergedParams.flowStrength, numberValue(mergedParams.noiseAmplitude, 0.035)),
        noiseSpeed: numberValue(mergedParams.flowSpeed, numberValue(mergedParams.noiseSpeed, 0.45)),
        noiseScale: numberValue(mergedParams.flowScale, numberValue(mergedParams.noiseScale, 3)),
        waveAxis:
          mergedParams.flowDirection === 'x' ||
          mergedParams.flowDirection === 'y' ||
          mergedParams.flowDirection === 'z' ||
          mergedParams.flowDirection === 'radial'
            ? mergedParams.flowDirection
            : mergedParams.waveAxis === 'x' ||
                mergedParams.waveAxis === 'y' ||
                mergedParams.waveAxis === 'z' ||
                mergedParams.waveAxis === 'radial'
              ? mergedParams.waveAxis
            : 'y',
        effectBlend: numberValue(mergedParams.effectBlend, 0),
        scaleMultiplier: numberValue(mergedParams.scaleMultiplier, 1),
        opacityMultiplier: numberValue(mergedParams.opacityMultiplier, 1),
        ellipsoidSize: numberValue(mergedParams.ellipsoidSize, 1),
        splatScale: numberValue(mergedParams.splatScale, 1.35),
        maxOpacity: numberValue(mergedParams.maxOpacity, 0.28),
        minRadius: numberValue(mergedParams.minRadius, 0.65),
        maxRadius: numberValue(mergedParams.maxRadius, 18),
        blurSoftness: numberValue(mergedParams.blurSoftness, 3.2),
        gaussianFalloff: numberValue(mergedParams.gaussianFalloff, 3.2),
        alphaCutoff: numberValue(mergedParams.alphaCutoff, 0.004),
        useSourceOpacity:
          typeof mergedParams.useSourceOpacity === 'boolean' ? mergedParams.useSourceOpacity : true,
        useSourceScale:
          typeof mergedParams.useSourceScale === 'boolean' ? mergedParams.useSourceScale : true,
      },
    }),
  };
}

function numberParam(name: string, defaultValue: number, min?: number, max?: number): GraphParamSchema {
  return {
    name,
    dataType: 'number',
    defaultValue,
    min,
    max,
  };
}

function booleanParam(name: string, defaultValue: boolean): GraphParamSchema {
  return {
    name,
    dataType: 'boolean',
    defaultValue,
  };
}

function selectParam(name: string, defaultValue: string, options: readonly string[]): GraphParamSchema {
  return {
    name,
    dataType: 'select',
    defaultValue,
    options,
  };
}

function numberValue(value: GraphParamValue | undefined, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function flowFieldTypeValue(value: GraphParamValue | undefined, fallback: 'vortexTurbulence') {
  return value === 'none' ||
    value === 'wave' ||
    value === 'vortex' ||
    value === 'vortexTurbulence' ||
    value === 'turbulence'
    ? value
    : fallback;
}
