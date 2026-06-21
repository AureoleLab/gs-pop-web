import type { GraphDocument } from '@/pop/graph/GraphDocument';
import {
  createGraphPresetFromDocument,
  type GraphPreset,
} from '@/pop/graph/presets/GraphPreset';

export const proceduralParticleGraph: GraphDocument = {
  version: 1,
  name: 'Procedural Particle Graph',
  nodes: [
    {
      id: 'source-procedural',
      type: 'ProceduralSource',
      position: { x: 0, y: 0 },
      params: {
        particleCount: 12_000,
        maxParticles: 150_000,
      },
    },
    {
      id: 'gravity',
      type: 'GravityForce',
      position: { x: 220, y: -70 },
      params: {
        strength: 0,
      },
    },
    {
      id: 'attractor',
      type: 'AttractorForce',
      position: { x: 220, y: 70 },
      params: {
        strength: 0,
      },
    },
    {
      id: 'drag',
      type: 'Drag',
      position: { x: 430, y: 0 },
      params: {
        drag: 0,
      },
    },
    {
      id: 'integrate',
      type: 'Integrate',
      position: { x: 620, y: 0 },
      params: {
        isPlaying: true,
        motionMode: 'staticModel',
      },
    },
    {
      id: 'life',
      type: 'Life',
      position: { x: 800, y: 0 },
      params: {
        lifeMultiplier: 1,
      },
    },
    {
      id: 'render-particles',
      type: 'RenderParticles',
      position: { x: 1000, y: 0 },
      params: {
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
        swirlScale: 4,
        axialStrength: 0.004,
        turbulenceStrength: 0.002,
        maxOffsetClamp: 0.02,
        transitionProgress: 1,
        debugFlowMode: 'normal',
      },
    },
  ],
  edges: [
    edge('e-source-gravity', 'source-procedural', 'source', 'gravity', 'source'),
    edge('e-gravity-drag', 'gravity', 'force', 'drag', 'in'),
    edge('e-attractor-integrate', 'attractor', 'force', 'integrate', 'in'),
    edge('e-drag-integrate', 'drag', 'out', 'integrate', 'in'),
    edge('e-integrate-life', 'integrate', 'out', 'life', 'in'),
    edge('e-life-render', 'life', 'out', 'render-particles', 'input'),
  ],
};

export const loadedSplatParticleGraph: GraphDocument = {
  version: 1,
  name: 'Loaded Splat Particle Graph',
  nodes: [
    {
      id: 'source-splat',
      type: 'SplatSource',
      position: { x: 0, y: 0 },
      params: {
        maxParticles: 150_000,
      },
    },
    {
      id: 'gravity',
      type: 'GravityForce',
      position: { x: 220, y: -70 },
      params: {
        strength: 0,
      },
    },
    {
      id: 'attractor',
      type: 'AttractorForce',
      position: { x: 220, y: 70 },
      params: {
        strength: 0,
      },
    },
    {
      id: 'drag',
      type: 'Drag',
      position: { x: 430, y: 0 },
      params: {
        drag: 0,
      },
    },
    {
      id: 'integrate',
      type: 'Integrate',
      position: { x: 620, y: 0 },
      params: {
        isPlaying: true,
        motionMode: 'staticModel',
      },
    },
    {
      id: 'render-particles',
      type: 'RenderParticles',
      position: { x: 820, y: 0 },
      params: {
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
        swirlScale: 4,
        axialStrength: 0.004,
        turbulenceStrength: 0.002,
        maxOffsetClamp: 0.02,
        transitionProgress: 1,
        debugFlowMode: 'normal',
      },
    },
  ],
  edges: [
    edge('e-source-gravity', 'source-splat', 'source', 'gravity', 'source'),
    edge('e-gravity-drag', 'gravity', 'force', 'drag', 'in'),
    edge('e-attractor-integrate', 'attractor', 'force', 'integrate', 'in'),
    edge('e-drag-integrate', 'drag', 'out', 'integrate', 'in'),
    edge('e-integrate-render', 'integrate', 'out', 'render-particles', 'input'),
  ],
};

export const simpleFlowDemoGraph: GraphDocument = {
  version: 1,
  name: 'Simple Flow Demo',
  nodes: [
    {
      id: 'source-splat',
      type: 'SplatSource',
      position: { x: 0, y: 0 },
      params: {
        maxParticles: 150_000,
      },
    },
    {
      id: 'gravity',
      type: 'GravityForce',
      position: { x: 220, y: -70 },
      params: {
        strength: 0,
      },
    },
    {
      id: 'attractor',
      type: 'AttractorForce',
      position: { x: 220, y: 70 },
      params: {
        strength: 0,
      },
    },
    {
      id: 'drag',
      type: 'Drag',
      position: { x: 430, y: 0 },
      params: {
        drag: 0,
      },
    },
    {
      id: 'integrate',
      type: 'Integrate',
      position: { x: 620, y: 0 },
      params: {
        isPlaying: true,
        motionMode: 'staticModel',
      },
    },
    {
      id: 'render-particles',
      type: 'RenderParticles',
      position: { x: 820, y: 0 },
      params: {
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
        swirlScale: 4,
        axialStrength: 0.004,
        turbulenceStrength: 0.002,
        maxOffsetClamp: 0.02,
        transitionProgress: 1,
        debugFlowMode: 'normal',
      },
    },
  ],
  edges: [
    edge('e-source-gravity', 'source-splat', 'source', 'gravity', 'source'),
    edge('e-gravity-drag', 'gravity', 'force', 'drag', 'in'),
    edge('e-attractor-integrate', 'attractor', 'force', 'integrate', 'in'),
    edge('e-drag-integrate', 'drag', 'out', 'integrate', 'in'),
    edge('e-integrate-render', 'integrate', 'out', 'render-particles', 'input'),
  ],
};

export const modelParticlePreviewGraph: GraphDocument = {
  version: 1,
  name: 'Model Particle Preview',
  nodes: [
    {
      id: 'source-splat',
      type: 'SplatSource',
      position: { x: 0, y: 0 },
      params: {
        maxParticles: 150_000,
      },
    },
    {
      id: 'gravity',
      type: 'GravityForce',
      position: { x: 220, y: -70 },
      params: {
        strength: 0,
      },
    },
    {
      id: 'attractor',
      type: 'AttractorForce',
      position: { x: 220, y: 70 },
      params: {
        strength: 0,
      },
    },
    {
      id: 'drag',
      type: 'Drag',
      position: { x: 430, y: 0 },
      params: {
        drag: 0,
      },
    },
    {
      id: 'integrate',
      type: 'Integrate',
      position: { x: 620, y: 0 },
      params: {
        isPlaying: true,
        motionMode: 'staticModel',
      },
    },
    {
      id: 'render-particles',
      type: 'RenderParticles',
      position: { x: 820, y: 0 },
      params: {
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
        swirlScale: 4,
        axialStrength: 0.004,
        turbulenceStrength: 0.002,
        maxOffsetClamp: 0.02,
        transitionProgress: 1,
        debugFlowMode: 'normal',
      },
    },
  ],
  edges: [
    edge('e-source-gravity', 'source-splat', 'source', 'gravity', 'source'),
    edge('e-gravity-drag', 'gravity', 'force', 'drag', 'in'),
    edge('e-attractor-integrate', 'attractor', 'force', 'integrate', 'in'),
    edge('e-drag-integrate', 'drag', 'out', 'integrate', 'in'),
    edge('e-integrate-render', 'integrate', 'out', 'render-particles', 'input'),
  ],
};

export const flowParticlePreviewGraph: GraphDocument = {
  version: 1,
  name: 'Flow Particle Preview',
  nodes: [
    {
      id: 'source-splat',
      type: 'SplatSource',
      position: { x: 0, y: 0 },
      params: {
        maxParticles: 150_000,
      },
    },
    {
      id: 'gravity',
      type: 'GravityForce',
      position: { x: 220, y: -70 },
      params: {
        strength: 0,
      },
    },
    {
      id: 'attractor',
      type: 'AttractorForce',
      position: { x: 220, y: 70 },
      params: {
        strength: 0,
      },
    },
    {
      id: 'drag',
      type: 'Drag',
      position: { x: 430, y: 0 },
      params: {
        drag: 0,
      },
    },
    {
      id: 'integrate',
      type: 'Integrate',
      position: { x: 620, y: 0 },
      params: {
        isPlaying: true,
        motionMode: 'staticModel',
      },
    },
    {
      id: 'render-particles',
      type: 'RenderParticles',
      position: { x: 820, y: 0 },
      params: {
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
        swirlScale: 4,
        axialStrength: 0.004,
        turbulenceStrength: 0.002,
        maxOffsetClamp: 0.02,
        transitionProgress: 1,
        debugFlowMode: 'normal',
      },
    },
  ],
  edges: [
    edge('e-source-gravity', 'source-splat', 'source', 'gravity', 'source'),
    edge('e-gravity-drag', 'gravity', 'force', 'drag', 'in'),
    edge('e-attractor-integrate', 'attractor', 'force', 'integrate', 'in'),
    edge('e-drag-integrate', 'drag', 'out', 'integrate', 'in'),
    edge('e-integrate-render', 'integrate', 'out', 'render-particles', 'input'),
  ],
};

export const flowPointsGraph: GraphDocument = {
  ...flowParticlePreviewGraph,
  name: 'Flow Points',
};

export const softGaussianFlowGraph: GraphDocument = {
  ...flowParticlePreviewGraph,
  name: 'Soft Gaussian Flow',
  nodes: flowParticlePreviewGraph.nodes.map((node) =>
    node.id === 'render-particles'
      ? {
          ...node,
          params: {
            ...node.params,
            renderStyle: 'gaussianEllipsoid',
            pointSize: 0.45,
            opacity: 0.72,
            flowStrength: 0.028,
            flowSpeed: 0.45,
            flowScale: 2.8,
            flowDirection: 'y',
            flowFieldType: 'vortexTurbulence',
            flowAxis: 'y',
            vortexStrength: 0.01,
            swirlScale: 4,
            axialStrength: 0.003,
            turbulenceStrength: 0.0015,
            maxOffsetClamp: 0.018,
            ellipsoidSize: 1,
            splatScale: 1.35,
            maxOpacity: 0.28,
            minRadius: 0.65,
            maxRadius: 18,
            blurSoftness: 3.2,
            gaussianFalloff: 3.2,
            alphaCutoff: 0.004,
            useSourceOpacity: true,
            useSourceScale: true,
          },
        }
      : node,
  ),
};

export const builtinGraphPresets: readonly GraphPreset[] = [
  createGraphPresetFromDocument(proceduralParticleGraph, {
    id: 'builtin-procedural-particles',
    name: 'Procedural Particles',
    description: 'Procedural fallback particle source in static model preview mode.',
    tags: ['builtin', 'procedural', 'particle'],
  }),
  createGraphPresetFromDocument(loadedSplatParticleGraph, {
    id: 'builtin-loaded-splat-particles',
    name: 'Loaded Splat Particles',
    description: 'Use the loaded PLY splat asset as a particle source with sampled mapping.',
    tags: ['builtin', 'ply', 'particle'],
  }),
  createGraphPresetFromDocument(simpleFlowDemoGraph, {
    id: 'builtin-simple-flow-demo',
    name: 'Simple Flow Demo',
    description: 'Legacy demo entry, now safe: static splat positions with optional visual-only noise.',
    tags: ['builtin', 'demo', 'ply', 'preview'],
  }),
  createGraphPresetFromDocument(modelParticlePreviewGraph, {
    id: 'builtin-model-particle-preview',
    name: 'Model Particle Preview',
    description: 'PLY model preview with static splat positions, small points, and optional subtle visual noise.',
    tags: ['builtin', 'demo', 'ply', 'preview'],
  }),
  createGraphPresetFromDocument(flowParticlePreviewGraph, {
    id: 'builtin-flow-particle-preview',
    name: 'Flow Particle Preview',
    description: 'One-click GS to particle flow preview with no physics force or life reset.',
    tags: ['builtin', 'demo', 'ply', 'flow'],
  }),
  createGraphPresetFromDocument(flowPointsGraph, {
    id: 'builtin-flow-points',
    name: 'Flow Points',
    description: 'Point render style with the existing fine Flow Particle Field look.',
    tags: ['builtin', 'demo', 'ply', 'flow', 'point'],
  }),
  createGraphPresetFromDocument(softGaussianFlowGraph, {
    id: 'builtin-soft-gaussian-flow',
    name: 'Soft Gaussian Flow',
    description: 'Screen-facing Gaussian ellipsoid particles with soft falloff and subtle flow.',
    tags: ['builtin', 'demo', 'ply', 'flow', 'gaussian'],
  }),
];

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
