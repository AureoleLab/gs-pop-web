import type { GpuPass } from '@/pop/gpu/GpuPass';
import type { GraphNode, GraphParamValue } from '@/pop/graph/GraphDocument';
import type { NodeCategory } from '@/pop/graph/NodeRegistry';

export type CompiledModifier = {
  readonly id: string;
  readonly shaderChunk: string;
};

export type RenderAdapter = {
  readonly id: string;
  dispose(): void;
};

export type UniformBinding = {
  readonly name: string;
  readonly value: unknown;
};

export type GpuResourceBinding = {
  readonly name: string;
  readonly resource: unknown;
};

export type GraphPlanSourceType = 'procedural' | 'loaded-splat';

export type GraphPlanSource = {
  readonly type: GraphPlanSourceType;
  readonly maxParticles: number;
  readonly particleCount: number | null;
};

export type GraphPlanSimulationSettings = {
  readonly gravityStrength?: number;
  readonly radialStrength?: number;
  readonly drag?: number;
  readonly isPlaying?: boolean;
  readonly motionMode?: 'simulate' | 'staticModel';
  readonly lifeMultiplier?: number;
};

export type GraphPlanRenderSettings = {
  readonly mode?: 'gaussian' | 'particle' | 'debug' | 'hybrid';
  readonly pointSize?: number;
  readonly renderStyle?: 'point' | 'gaussianEllipsoid';
  readonly opacity?: number;
  readonly flowStrength?: number;
  readonly flowSpeed?: number;
  readonly flowScale?: number;
  readonly flowDirection?: 'x' | 'y' | 'z' | 'radial';
  readonly flowFieldType?: 'none' | 'wave' | 'vortex' | 'vortexTurbulence' | 'turbulence';
  readonly flowAxis?: 'x' | 'y' | 'z';
  readonly vortexStrength?: number;
  readonly swirlScale?: number;
  readonly axialStrength?: number;
  readonly turbulenceStrength?: number;
  readonly maxOffsetClamp?: number;
  readonly transitionProgress?: number;
  readonly debugFlowMode?: 'off' | 'normal' | 'exaggerated';
  readonly noiseAmplitude?: number;
  readonly noiseSpeed?: number;
  readonly noiseScale?: number;
  readonly waveAxis?: 'x' | 'y' | 'z' | 'radial';
  readonly effectBlend?: number;
  readonly scaleMultiplier?: number;
  readonly opacityMultiplier?: number;
  readonly ellipsoidSize?: number;
  readonly splatScale?: number;
  readonly maxOpacity?: number;
  readonly minRadius?: number;
  readonly maxRadius?: number;
  readonly blurSoftness?: number;
  readonly gaussianFalloff?: number;
  readonly alphaCutoff?: number;
  readonly useSourceOpacity?: boolean;
  readonly useSourceScale?: boolean;
};

export type CompiledNode = {
  readonly nodeId: string;
  readonly nodeType: string;
  readonly category: NodeCategory;
  readonly params: Record<string, GraphParamValue>;
  readonly source?: GraphPlanSource;
  readonly simulation?: GraphPlanSimulationSettings;
  readonly render?: GraphPlanRenderSettings;
};

export type GraphCompileContext = {
  readonly node: GraphNode;
  readonly params: Record<string, GraphParamValue>;
};

export type GraphCompileIssueCode =
  | 'duplicate-node-id'
  | 'missing-node-type'
  | 'invalid-edge-node'
  | 'invalid-port'
  | 'port-type-mismatch'
  | 'cycle-detected'
  | 'unknown-param';

export type GraphCompileIssue = {
  readonly code: GraphCompileIssueCode;
  readonly message: string;
  readonly nodeId?: string;
  readonly edgeId?: string;
};

export class GraphCompileError extends Error {
  constructor(readonly issues: readonly GraphCompileIssue[]) {
    super(issues.map((issue) => issue.message).join('\n'));
    this.name = 'GraphCompileError';
  }
}

export type GraphExecutionPlan = {
  readonly graphName: string;
  readonly topologicalOrder: readonly string[];
  readonly compiledNodes: readonly CompiledNode[];
  readonly source: GraphPlanSource | null;
  readonly simulation: GraphPlanSimulationSettings;
  readonly render: GraphPlanRenderSettings;
  readonly statelessModifiers: readonly CompiledModifier[];
  readonly simulationPasses: readonly GpuPass[];
  readonly renderAdapters: readonly RenderAdapter[];
  readonly uniforms: readonly UniformBinding[];
  readonly resources: readonly GpuResourceBinding[];
  readonly warnings: readonly GraphCompileIssue[];
};

export type GraphCompileResult =
  | {
      readonly ok: true;
      readonly plan: GraphExecutionPlan;
      readonly warnings: readonly GraphCompileIssue[];
      readonly errors: readonly [];
    }
  | {
      readonly ok: false;
      readonly plan: null;
      readonly warnings: readonly GraphCompileIssue[];
      readonly errors: readonly GraphCompileIssue[];
    };
