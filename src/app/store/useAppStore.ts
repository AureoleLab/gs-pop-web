import { create } from 'zustand';
import {
  disposeSplatAsset,
  type SplatAsset,
  type SplatAssetStatus,
} from '@/scene/spark/SplatAsset';
import type { SparkViewerQuality } from '@/scene/spark/sparkTypes';
import type { HybridBridgeStatus } from '@/scene/spark/SparkHybridBridge';
import {
  applyExecutionPlan,
  type ExecutionPlanApplicationSummary,
} from '@/pop/graph/applyExecutionPlan';
import type { ParticleMotionMode } from '@/pop/gpu/ParticleSimulationController';
import type { PopLabSourceType } from '@/pop/gpu/createProceduralParticleSource';
import type {
  GraphCompileIssue,
  GraphCompileResult,
  GraphExecutionPlan,
} from '@/pop/graph/ExecutionPlan';
import type { GraphDocument, GraphEdge, GraphParamValue } from '@/pop/graph/GraphDocument';
import type { GraphPresetMetadata } from '@/pop/graph/presets/GraphPreset';
import { GraphCompiler } from '@/pop/graph/GraphCompiler';
import { createDefaultNodeRegistry } from '@/pop/graph/NodeRegistry';
import { proceduralParticleGraph } from '@/pop/graph/presets/defaultGraphs';
import {
  addGraphNode,
  connectGraphEdge,
  removeGraphEdge,
  removeGraphNode,
  updateGraphNodeParams,
} from '@/pop/graph/GraphDocumentUtils';
import {
  createDefaultModelTransform,
  createDefaultSceneCollection,
  selectSceneObject as selectSceneCollectionObject,
  updateSceneObjectVisibility,
  updateTransformVector,
  type ModelTransformState,
  type SceneCollectionObjectId,
  type SceneCollectionState,
  type Vec3State,
} from '@/scene/sceneControls';
import {
  createInitialGsParticleTransitionState,
  type GsParticleTransitionState,
} from '@/scene/transitions/GsParticleTransitionController';
import type { ParticleBounds } from '@/pop/bridge/SplatToParticleMapper';
import type { NavigationSettings } from '@/scene/cameraControls';
import {
  createDefaultViewportEditorState,
  loadViewportEditorState,
  saveViewportEditorState,
  toggleTransformMode,
  updateForceFieldTransformVector,
  type ForceFieldState,
  type ForceFieldType,
  type TransformGizmoMode,
  type ViewportEditorState,
} from '@/interaction/ViewportGizmoState';
import {
  createDefaultRenderDomainState,
  createGaussianDomainDemoPreset,
  createRenderDomain,
  loadRenderDomainState,
  modelTransformToRenderDomain,
  saveRenderDomainState,
  type RenderDomain,
  type RenderDomainKeyframe,
  type RenderDomainShape,
  type RenderDomainState,
} from '@/scene/renderDomains';

export type AppPhase =
  | 'Phase 0 Bootstrap'
  | 'Phase 1 Spark Viewer'
  | 'Phase 2 Data Mapping'
  | 'Phase 3 GPU Simulation'
  | 'Phase 4A Particle Render Mode'
  | 'Phase 5 Hybrid Bridge Spike'
  | 'Phase 6 POP Graph Runtime'
  | 'Phase 7 Node Editor UI'
  | 'Phase 8 Presets Persistence Demo';
export type ActiveRenderMode = 'gaussian' | 'particle' | 'debug' | 'hybrid';
export type ParticleColorMode = 'sourceColor' | 'velocity' | 'age';
export type ParticleBlendingMode = 'normal' | 'additive';
export type ParticleDebugFlowMode = 'off' | 'normal' | 'exaggerated';
export type ParticleRenderStyle = 'point' | 'gaussianEllipsoid';
export type ParticleFlowFieldType = 'none' | 'wave' | 'vortex' | 'vortexTurbulence' | 'turbulence';
export type ParticleFlowAxis = 'x' | 'y' | 'z';
export type QualityPreset = 'low' | 'medium' | 'high';

const QUALITY_PRESET_SETTINGS: Record<
  QualityPreset,
  {
    readonly maxParticles: number;
    readonly pixelRatio: number;
    readonly renderScale: number;
    readonly pointSize: number;
    readonly opacity: number;
    readonly flowScale: number;
  }
> = {
  low: {
    maxParticles: 60_000,
    pixelRatio: 0.75,
    renderScale: 0.75,
    pointSize: 0.55,
    opacity: 0.62,
    flowScale: 2,
  },
  medium: {
    maxParticles: 150_000,
    pixelRatio: 1,
    renderScale: 1,
    pointSize: 0.45,
    opacity: 0.72,
    flowScale: 3,
  },
  high: {
    maxParticles: 300_000,
    pixelRatio: 1.25,
    renderScale: 1,
    pointSize: 0.38,
    opacity: 0.8,
    flowScale: 4.5,
  },
};

type FrameStats = {
  fps: number;
  frameTimeMs: number;
};

export type GpuSimulationDebugState = {
  isPlaying: boolean;
  resetRequestId: number;
  stepRequestId: number;
  gravityStrength: number;
  radialStrength: number;
  drag: number;
  wind: readonly [number, number, number];
  vortexStrength: number;
  vortexAxis: 'x' | 'y' | 'z';
  curlStrength: number;
  turbulenceStrength: number;
  restSpringStrength: number;
  dampingStrength: number;
  maxDisplacement: number;
  motionMode: ParticleMotionMode;
  particleCount: number;
  textureWidth: number;
  textureHeight: number;
  memoryEstimate: string;
  isReady: boolean;
  lastError: string | null;
};

export type PopLabState = {
  sourceType: PopLabSourceType | 'loadedSplat';
  particleCount: number;
  applyRequestId: number;
};

export type ParticleRenderSettingsState = {
  pointSize: number;
  renderStyle: ParticleRenderStyle;
  opacity: number;
  alpha: number;
  colorMode: ParticleColorMode;
  depthWrite: boolean;
  blending: ParticleBlendingMode;
  flowStrength: number;
  flowSpeed: number;
  flowScale: number;
  flowDirection: 'x' | 'y' | 'z' | 'radial';
  flowFieldType: ParticleFlowFieldType;
  flowAxis: ParticleFlowAxis;
  vortexStrength: number;
  swirlScale: number;
  axialStrength: number;
  turbulenceStrength: number;
  maxOffsetClamp: number;
  transitionProgress: number;
  debugFlowMode: ParticleDebugFlowMode;
  noiseAmplitude: number;
  noiseSpeed: number;
  noiseScale: number;
  waveAxis: 'x' | 'y' | 'z' | 'radial';
  scanEnabled: boolean;
  scanProgress: number;
  scanDirection: 'x' | 'y' | 'z';
  scanWidth: number;
  scanEdgeSoftness: number;
  explodeProgress: number;
  explodeStrength: number;
  explodeTurbulence: number;
  returnToNormal: boolean;
  ellipsoidSize: number;
  splatScale: number;
  maxOpacity: number;
  minRadius: number;
  maxRadius: number;
  blurSoftness: number;
  gaussianFalloff: number;
  alphaCutoff: number;
  useSourceOpacity: boolean;
  useSourceScale: boolean;
};

export type ParticleSourceDebugState = {
  sourceType: 'procedural' | 'parsed-ply' | 'unsupported';
  status: 'ready' | 'loading' | 'unsupported' | 'error';
  splatCount: number | null;
  particleCount: number;
  mappingMode: 'full' | 'sampled';
  sourceBounds: ParticleBounds | null;
  particleBounds: ParticleBounds | null;
  maxParticles: number;
  message: string;
  useLoadedRequestId: number;
  resetProceduralRequestId: number;
};

export type HybridBridgeDebugState = {
  effectBlend: number;
  scaleMultiplier: number;
  opacityMultiplier: number;
  status: HybridBridgeStatus['state'];
  message: string;
  blocker: string | null;
  fallbackMode: 'particle';
  hasParticleState: boolean;
  publicApiUsed: readonly string[];
  lastError: string | null;
};

export type PopGraphRuntimeState = {
  graphName: string;
  compileStatus: 'idle' | 'success' | 'error';
  errors: readonly GraphCompileIssue[];
  warnings: readonly GraphCompileIssue[];
  summary: ExecutionPlanApplicationSummary | null;
  compileResult: GraphCompileResult | null;
  latestPlan: GraphExecutionPlan | null;
};

type AppState = {
  currentPhase: AppPhase;
  activeRenderMode: ActiveRenderMode;
  isPlaying: boolean;
  selectedNodeId: string | null;
  frameStats: FrameStats;
  currentSplatAsset: SplatAsset | null;
  currentSplatCount: number | null;
  viewerQuality: SparkViewerQuality;
  navigation: NavigationSettings;
  cameraResetRequestId: number;
  gpuSimulation: GpuSimulationDebugState;
  particleRenderSettings: ParticleRenderSettingsState;
  particleSource: ParticleSourceDebugState;
  popLab: PopLabState;
  gsParticleTransition: GsParticleTransitionState;
  modelTransform: ModelTransformState;
  sceneCollection: SceneCollectionState;
  viewportEditor: ViewportEditorState;
  renderDomains: RenderDomainState;
  hybridBridge: HybridBridgeDebugState;
  popGraph: PopGraphRuntimeState;
  currentGraphDocument: GraphDocument;
  lastPresetMetadata: GraphPresetMetadata | null;
  setCurrentPhase: (phase: AppPhase) => void;
  setActiveRenderMode: (mode: ActiveRenderMode) => void;
  setIsPlaying: (isPlaying: boolean) => void;
  setSelectedNodeId: (nodeId: string | null) => void;
  setFrameStats: (stats: FrameStats) => void;
  setSplatAsset: (asset: SplatAsset | null) => void;
  setSplatAssetStatus: (assetId: string, status: SplatAssetStatus, error?: string | null) => void;
  setCurrentSplatCount: (splatCount: number | null) => void;
  setViewerQuality: (quality: Partial<SparkViewerQuality>) => void;
  applyQualityPreset: (preset: QualityPreset) => void;
  setNavigation: (navigation: Partial<NavigationSettings>) => void;
  requestCameraReset: () => void;
  setGpuSimulationPlaying: (isPlaying: boolean) => void;
  requestGpuSimulationReset: () => void;
  requestGpuSimulationStep: () => void;
  setGpuSimulationForces: (
    forces: Partial<
      Pick<
        GpuSimulationDebugState,
        | 'gravityStrength'
        | 'radialStrength'
        | 'wind'
        | 'vortexStrength'
        | 'vortexAxis'
        | 'curlStrength'
        | 'turbulenceStrength'
        | 'restSpringStrength'
        | 'dampingStrength'
        | 'maxDisplacement'
      >
    >,
  ) => void;
  setGpuSimulationDrag: (drag: number) => void;
  setGpuSimulationMotionMode: (motionMode: ParticleMotionMode) => void;
  setGpuSimulationStatus: (
    status: Partial<
      Pick<
        GpuSimulationDebugState,
        'particleCount' | 'textureWidth' | 'textureHeight' | 'memoryEstimate' | 'isReady' | 'lastError'
      >
    >,
  ) => void;
  setParticleRenderSettings: (settings: Partial<ParticleRenderSettingsState>) => void;
  setGsParticleTransition: (transition: Partial<GsParticleTransitionState>) => void;
  startGsToParticleTransition: (duration?: number) => void;
  startParticleToGsTransition: (duration?: number) => void;
  updateGsParticleTransitionProgress: (progress: number) => void;
  finishGsParticleTransition: (mode: 'gs' | 'particle') => void;
  setModelTransform: (transform: ModelTransformState) => void;
  updateModelTransformVector: (
    key: 'position' | 'rotationDegrees' | 'scale',
    axis: keyof Vec3State,
    value: number,
  ) => void;
  setModelUniformScale: (uniformScale: number) => void;
  resetModelTransform: () => void;
  setSceneCollection: (collection: SceneCollectionState) => void;
  selectSceneObject: (id: SceneCollectionObjectId) => void;
  setSceneObjectVisible: (id: SceneCollectionObjectId, visible: boolean) => void;
  setTransformMode: (mode: TransformGizmoMode) => void;
  toggleTransformMode: (mode: Exclude<TransformGizmoMode, 'none'>) => void;
  toggleForceHelperVisible: () => void;
  setForceHelperVisible: (visible: boolean) => void;
  setForceField: (forceField: Partial<ForceFieldState>) => void;
  setForceFieldType: (type: ForceFieldType) => void;
  updateForceFieldTransformVector: (
    key: 'position' | 'rotationDegrees' | 'scale',
    axis: keyof Vec3State,
    value: number,
  ) => void;
  setViewportEditorState: (state: ViewportEditorState) => void;
  setRenderDomainState: (state: RenderDomainState) => void;
  addRenderDomain: (shape: RenderDomainShape) => void;
  deleteSelectedRenderDomain: () => void;
  duplicateSelectedRenderDomain: () => void;
  selectRenderDomain: (id: string | null) => void;
  updateRenderDomain: (id: string, patch: Partial<RenderDomain>) => void;
  updateSelectedRenderDomainTransform: (transform: ModelTransformState) => void;
  addSelectedRenderDomainKeyframe: () => void;
  deleteSelectedRenderDomainKeyframe: () => void;
  setRenderDomainTimeline: (timeline: Partial<RenderDomainState['timeline']>) => void;
  applyGaussianDomainDemoPreset: () => void;
  requestUseLoadedSplatAsParticles: () => void;
  requestResetParticlesToProcedural: () => void;
  setParticleSourceMaxParticles: (maxParticles: number) => void;
  setParticleSourceStatus: (status: Partial<Omit<ParticleSourceDebugState, 'useLoadedRequestId' | 'resetProceduralRequestId'>>) => void;
  setPopLabSettings: (settings: Partial<Omit<PopLabState, 'applyRequestId'>>) => void;
  requestApplyPopLab: (settings?: Partial<Omit<PopLabState, 'applyRequestId'>>) => void;
  setHybridBridgeSettings: (
    settings: Partial<Pick<HybridBridgeDebugState, 'effectBlend' | 'scaleMultiplier' | 'opacityMultiplier'>>,
  ) => void;
  setHybridBridgeStatus: (status: HybridBridgeStatus) => void;
  setPopGraphRuntimeStatus: (status: Partial<PopGraphRuntimeState>) => void;
  setCurrentGraphDocument: (document: GraphDocument) => void;
  setLastPresetMetadata: (metadata: GraphPresetMetadata | null) => void;
  updateGraphNodeParams: (nodeId: string, params: Record<string, GraphParamValue>) => void;
  updateGraphNodePosition: (nodeId: string, position: { x: number; y: number }) => void;
  addGraphNode: (type: string) => void;
  removeGraphNode: (nodeId: string) => void;
  connectGraphNodes: (edge: GraphEdge) => void;
  removeGraphEdge: (edgeId: string) => void;
  compileGraph: () => GraphCompileResult;
  applyGraphPlan: () => ExecutionPlanApplicationSummary | null;
};

export const useAppStore = create<AppState>((set, get) => ({
  currentPhase: 'Phase 8 Presets Persistence Demo',
  activeRenderMode: 'gaussian',
  isPlaying: true,
  selectedNodeId: null,
  frameStats: {
    fps: 0,
    frameTimeMs: 0,
  },
  currentSplatAsset: null,
  currentSplatCount: null,
  viewerQuality: {
    preset: 'medium',
    pixelRatio: 1,
    renderScale: 1,
    showGrid: true,
    showPlaceholder: true,
  },
  navigation: {
    mode: 'orbit',
    moveSpeed: 4,
    lookSpeed: 0.0026,
  },
  cameraResetRequestId: 0,
  gpuSimulation: {
    isPlaying: true,
    resetRequestId: 0,
    stepRequestId: 0,
    gravityStrength: 0,
    radialStrength: 0,
    drag: 0,
    wind: [0, 0, 0],
    vortexStrength: 0,
    vortexAxis: 'y',
    curlStrength: 0,
    turbulenceStrength: 0,
    restSpringStrength: 0,
    dampingStrength: 0,
    maxDisplacement: 0,
    motionMode: 'staticModel',
    particleCount: 0,
    textureWidth: 0,
    textureHeight: 0,
    memoryEstimate: '0 B',
    isReady: false,
    lastError: null,
  },
  particleRenderSettings: {
    pointSize: 0.45,
    renderStyle: 'point',
    opacity: 0.72,
    alpha: 1,
    colorMode: 'sourceColor',
    depthWrite: false,
    blending: 'normal',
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
    noiseAmplitude: 0.035,
    noiseSpeed: 0.45,
    noiseScale: 3,
    waveAxis: 'y',
    scanEnabled: false,
    scanProgress: 1,
    scanDirection: 'y',
    scanWidth: 0.16,
    scanEdgeSoftness: 0.08,
    explodeProgress: 0,
    explodeStrength: 0,
    explodeTurbulence: 1.4,
    returnToNormal: false,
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
  particleSource: {
    sourceType: 'procedural',
    status: 'ready',
    splatCount: null,
    particleCount: 12_000,
    mappingMode: 'full',
    sourceBounds: null,
    particleBounds: null,
    maxParticles: 150_000,
    message: 'Using procedural fallback particle source.',
    useLoadedRequestId: 0,
    resetProceduralRequestId: 0,
  },
  popLab: {
    sourceType: 'sphere',
    particleCount: 12_000,
    applyRequestId: 0,
  },
  gsParticleTransition: createInitialGsParticleTransitionState(),
  modelTransform: createDefaultModelTransform(),
  sceneCollection: createDefaultSceneCollection(),
  viewportEditor:
    typeof localStorage === 'undefined'
      ? createDefaultViewportEditorState()
      : loadViewportEditorState(),
  renderDomains:
    typeof localStorage === 'undefined'
      ? createDefaultRenderDomainState()
      : loadRenderDomainState(),
  hybridBridge: {
    effectBlend: 0,
    scaleMultiplier: 1,
    opacityMultiplier: 1,
    status: 'unsupported',
    message: 'Hybrid bridge capability has not been reported yet.',
    blocker: null,
    fallbackMode: 'particle',
    hasParticleState: false,
    publicApiUsed: [],
    lastError: null,
  },
  popGraph: {
    graphName: 'none',
    compileStatus: 'idle',
    errors: [],
    warnings: [],
    summary: null,
    compileResult: null,
    latestPlan: null,
  },
  currentGraphDocument: proceduralParticleGraph,
  lastPresetMetadata: null,
  setCurrentPhase: (currentPhase) => set({ currentPhase }),
  setActiveRenderMode: (activeRenderMode) => set({ activeRenderMode }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
  setFrameStats: (frameStats) => set({ frameStats }),
  setSplatAsset: (currentSplatAsset) =>
    set((state) => {
      if (state.currentSplatAsset?.id !== currentSplatAsset?.id) {
        disposeSplatAsset(state.currentSplatAsset);
      }

      return {
        currentSplatAsset,
        currentSplatCount: null,
      };
    }),
  setSplatAssetStatus: (assetId, status, error = null) =>
    set((state) => {
      if (state.currentSplatAsset?.id !== assetId) {
        return state;
      }

      return {
        currentSplatAsset: {
          ...state.currentSplatAsset,
          status,
          error,
        },
      };
    }),
  setCurrentSplatCount: (currentSplatCount) => set({ currentSplatCount }),
  setViewerQuality: (quality) =>
    set((state) => ({
      viewerQuality: {
        ...state.viewerQuality,
        ...quality,
      },
    })),
  applyQualityPreset: (preset) =>
    set((state) => {
      const next = QUALITY_PRESET_SETTINGS[preset];

      return {
        viewerQuality: {
          ...state.viewerQuality,
          preset,
          pixelRatio: next.pixelRatio,
          renderScale: next.renderScale,
        },
        particleSource: {
          ...state.particleSource,
          maxParticles: next.maxParticles,
        },
        particleRenderSettings: {
          ...state.particleRenderSettings,
          pointSize: next.pointSize,
          opacity: next.opacity,
          flowScale: next.flowScale,
          noiseScale: next.flowScale,
        },
      };
    }),
  setNavigation: (navigation) =>
    set((state) => ({
      navigation: {
        ...state.navigation,
        ...navigation,
      },
    })),
  requestCameraReset: () =>
    set((state) => ({
      cameraResetRequestId: state.cameraResetRequestId + 1,
    })),
  setGpuSimulationPlaying: (isPlaying) =>
    set((state) => ({
      gpuSimulation: {
        ...state.gpuSimulation,
        isPlaying,
      },
    })),
  requestGpuSimulationReset: () =>
    set((state) => ({
      gpuSimulation: {
        ...state.gpuSimulation,
        resetRequestId: state.gpuSimulation.resetRequestId + 1,
      },
    })),
  requestGpuSimulationStep: () =>
    set((state) => ({
      gpuSimulation: {
        ...state.gpuSimulation,
        stepRequestId: state.gpuSimulation.stepRequestId + 1,
      },
    })),
  setGpuSimulationForces: (forces) =>
    set((state) => ({
      gpuSimulation: {
        ...state.gpuSimulation,
        ...forces,
      },
    })),
  setGpuSimulationDrag: (drag) =>
    set((state) => ({
      gpuSimulation: {
        ...state.gpuSimulation,
        drag,
      },
    })),
  setGpuSimulationMotionMode: (motionMode) =>
    set((state) => ({
      gpuSimulation: {
        ...state.gpuSimulation,
        motionMode,
      },
    })),
  setGpuSimulationStatus: (status) =>
    set((state) => ({
      gpuSimulation: {
        ...state.gpuSimulation,
        ...status,
      },
    })),
  setParticleRenderSettings: (settings) =>
    set((state) => ({
      particleRenderSettings: {
        ...state.particleRenderSettings,
        ...settings,
      },
    })),
  setGsParticleTransition: (transition) =>
    set((state) => ({
      gsParticleTransition: {
        ...state.gsParticleTransition,
        ...transition,
      },
    })),
  startGsToParticleTransition: (duration) =>
    set((state) => ({
      gsParticleTransition: {
        mode: 'toParticle',
        progress: 0,
        duration: duration ?? state.gsParticleTransition.duration,
        elapsed: 0,
        isTransitioning: true,
        targetRenderMode: 'particle',
      },
    })),
  startParticleToGsTransition: (duration) =>
    set((state) => ({
      gsParticleTransition: {
        mode: 'toGs',
        progress: 1,
        duration: duration ?? state.gsParticleTransition.duration,
        elapsed: 0,
        isTransitioning: true,
        targetRenderMode: 'gaussian',
      },
    })),
  updateGsParticleTransitionProgress: (progress) =>
    set((state) => ({
      gsParticleTransition: {
        ...state.gsParticleTransition,
        progress: Math.min(1, Math.max(0, progress)),
      },
    })),
  finishGsParticleTransition: (mode) =>
    set((state) => ({
      gsParticleTransition: {
        ...state.gsParticleTransition,
        mode,
        progress: mode === 'particle' ? 1 : 0,
        elapsed: state.gsParticleTransition.duration,
        isTransitioning: false,
        targetRenderMode: mode === 'particle' ? 'particle' : 'gaussian',
      },
    })),
  setModelTransform: (modelTransform) => set({ modelTransform }),
  updateModelTransformVector: (key, axis, value) =>
    set((state) => ({
      modelTransform: updateTransformVector(state.modelTransform, key, axis, value),
    })),
  setModelUniformScale: (uniformScale) =>
    set((state) => ({
      modelTransform: {
        ...state.modelTransform,
        uniformScale,
      },
    })),
  resetModelTransform: () => set({ modelTransform: createDefaultModelTransform() }),
  setSceneCollection: (sceneCollection) => set({ sceneCollection }),
  selectSceneObject: (id) =>
    set((state) => ({
      sceneCollection: selectSceneCollectionObject(state.sceneCollection, id),
    })),
  setSceneObjectVisible: (id, visible) =>
    set((state) => ({
      sceneCollection: updateSceneObjectVisibility(state.sceneCollection, id, visible),
      viewportEditor:
        id === 'force-field'
          ? {
              ...state.viewportEditor,
              forceHelperVisible: visible,
              forceField: {
                ...state.viewportEditor.forceField,
                visible,
              },
            }
          : state.viewportEditor,
    })),
  setTransformMode: (transformMode) =>
    set((state) => {
      const viewportEditor = {
        ...state.viewportEditor,
        transformMode,
      };
      persistViewportEditor(viewportEditor);
      return { viewportEditor };
    }),
  toggleTransformMode: (mode) =>
    set((state) => {
      const viewportEditor = {
        ...state.viewportEditor,
        transformMode: toggleTransformMode(state.viewportEditor.transformMode, mode),
      };
      persistViewportEditor(viewportEditor);
      return { viewportEditor };
    }),
  toggleForceHelperVisible: () =>
    set((state) => {
      const visible = !state.viewportEditor.forceHelperVisible;
      const viewportEditor = {
        ...state.viewportEditor,
        forceHelperVisible: visible,
        forceField: {
          ...state.viewportEditor.forceField,
          visible,
        },
      };
      persistViewportEditor(viewportEditor);
      return {
        viewportEditor,
        sceneCollection: updateSceneObjectVisibility(state.sceneCollection, 'force-field', visible),
      };
    }),
  setForceHelperVisible: (visible) =>
    set((state) => {
      const viewportEditor = {
        ...state.viewportEditor,
        forceHelperVisible: visible,
        forceField: {
          ...state.viewportEditor.forceField,
          visible,
        },
      };
      persistViewportEditor(viewportEditor);
      return {
        viewportEditor,
        sceneCollection: updateSceneObjectVisibility(state.sceneCollection, 'force-field', visible),
      };
    }),
  setForceField: (forceField) =>
    set((state) => {
      const viewportEditor = {
        ...state.viewportEditor,
        forceField: {
          ...state.viewportEditor.forceField,
          ...forceField,
        },
      };
      persistViewportEditor(viewportEditor);
      return { viewportEditor };
    }),
  setForceFieldType: (type) =>
    set((state) => {
      const viewportEditor = {
        ...state.viewportEditor,
        forceField: {
          ...state.viewportEditor.forceField,
          type,
        },
      };
      persistViewportEditor(viewportEditor);
      return { viewportEditor };
    }),
  updateForceFieldTransformVector: (key, axis, value) =>
    set((state) => {
      const viewportEditor = {
        ...state.viewportEditor,
        forceField: updateForceFieldTransformVector(state.viewportEditor.forceField, key, axis, value),
      };
      persistViewportEditor(viewportEditor);
      return { viewportEditor };
    }),
  setViewportEditorState: (viewportEditor) =>
    set((state) => {
      persistViewportEditor(viewportEditor);
      return {
        viewportEditor,
        sceneCollection: updateSceneObjectVisibility(
          state.sceneCollection,
          'force-field',
          viewportEditor.forceHelperVisible,
        ),
      };
    }),
  setRenderDomainState: (renderDomains) =>
    set(() => {
      persistRenderDomains(renderDomains);
      return { renderDomains };
    }),
  addRenderDomain: (shape) =>
    set((state) => {
      const domain = createRenderDomain(shape, state.renderDomains.domains.length);
      const renderDomains = {
        ...state.renderDomains,
        domains: [...state.renderDomains.domains, domain],
        selectedDomainId: domain.id,
      };
      persistRenderDomains(renderDomains);
      return { renderDomains };
    }),
  deleteSelectedRenderDomain: () =>
    set((state) => {
      const selectedId = state.renderDomains.selectedDomainId;
      if (!selectedId) {
        return state;
      }
      const domains = state.renderDomains.domains.filter((domain) => domain.id !== selectedId);
      const renderDomains = {
        ...state.renderDomains,
        domains,
        selectedDomainId: domains[0]?.id ?? null,
      };
      persistRenderDomains(renderDomains);
      return { renderDomains };
    }),
  duplicateSelectedRenderDomain: () =>
    set((state) => {
      const selected = state.renderDomains.domains.find((domain) => domain.id === state.renderDomains.selectedDomainId);
      if (!selected) {
        return state;
      }
      const copy = {
        ...selected,
        id: `render-domain-${Date.now()}-copy`,
        name: `${selected.name} Copy`,
        position: {
          ...selected.position,
          x: selected.position.x + 0.25,
        },
      };
      const renderDomains = {
        ...state.renderDomains,
        domains: [...state.renderDomains.domains, copy],
        selectedDomainId: copy.id,
      };
      persistRenderDomains(renderDomains);
      return { renderDomains };
    }),
  selectRenderDomain: (selectedDomainId) =>
    set((state) => {
      const renderDomains = {
        ...state.renderDomains,
        selectedDomainId,
      };
      persistRenderDomains(renderDomains);
      return { renderDomains };
    }),
  updateRenderDomain: (id, patch) =>
    set((state) => {
      const renderDomains = {
        ...state.renderDomains,
        domains: state.renderDomains.domains.map((domain) =>
          domain.id === id
            ? {
                ...domain,
                ...patch,
                renderOverride: patch.renderOverride
                  ? { ...domain.renderOverride, ...patch.renderOverride }
                  : domain.renderOverride,
              }
            : domain,
        ),
      };
      persistRenderDomains(renderDomains);
      return { renderDomains };
    }),
  updateSelectedRenderDomainTransform: (transform) =>
    set((state) => {
      const selectedId = state.renderDomains.selectedDomainId;
      if (!selectedId) {
        return state;
      }
      const renderDomains = {
        ...state.renderDomains,
        domains: state.renderDomains.domains.map((domain) =>
          domain.id === selectedId ? modelTransformToRenderDomain(domain, transform) : domain,
        ),
      };
      persistRenderDomains(renderDomains);
      return { renderDomains };
    }),
  addSelectedRenderDomainKeyframe: () =>
    set((state) => {
      const selectedId = state.renderDomains.selectedDomainId;
      if (!selectedId) {
        return state;
      }
      const frame = Math.round(state.renderDomains.timeline.currentFrame);
      const renderDomains = {
        ...state.renderDomains,
        domains: state.renderDomains.domains.map((domain) => {
          if (domain.id !== selectedId) {
            return domain;
          }
          const keyframe: RenderDomainKeyframe = {
            frame,
            position: domain.position,
            rotationDegrees: domain.rotationDegrees,
            scale: domain.scale,
            interpolation: state.renderDomains.timeline.interpolation,
          };
          return {
            ...domain,
            keyframes: [...domain.keyframes.filter((item) => item.frame !== frame), keyframe].sort((a, b) => a.frame - b.frame),
          };
        }),
      };
      persistRenderDomains(renderDomains);
      return { renderDomains };
    }),
  deleteSelectedRenderDomainKeyframe: () =>
    set((state) => {
      const selectedId = state.renderDomains.selectedDomainId;
      if (!selectedId) {
        return state;
      }
      const frame = Math.round(state.renderDomains.timeline.currentFrame);
      const renderDomains = {
        ...state.renderDomains,
        domains: state.renderDomains.domains.map((domain) =>
          domain.id === selectedId
            ? { ...domain, keyframes: domain.keyframes.filter((item) => item.frame !== frame) }
            : domain,
        ),
      };
      persistRenderDomains(renderDomains);
      return { renderDomains };
    }),
  setRenderDomainTimeline: (timeline) =>
    set((state) => {
      const renderDomains = {
        ...state.renderDomains,
        timeline: {
          ...state.renderDomains.timeline,
          ...timeline,
          currentFrame: Math.max(0, timeline.currentFrame ?? state.renderDomains.timeline.currentFrame),
        },
      };
      persistRenderDomains(renderDomains);
      return { renderDomains };
    }),
  applyGaussianDomainDemoPreset: () =>
    set(() => {
      const preset = createGaussianDomainDemoPreset();
      const renderDomains = {
        schemaVersion: preset.schemaVersion,
        domains: preset.domains,
        selectedDomainId: preset.selectedDomainId,
        helperVisible: preset.helperVisible,
        timeline: preset.timeline,
      };
      persistRenderDomains(renderDomains);
      return {
        activeRenderMode: 'particle',
        particleRenderSettings: {
          ...useAppStore.getState().particleRenderSettings,
          renderStyle: 'gaussianEllipsoid',
          flowStrength: 0,
          flowFieldType: 'none',
          debugFlowMode: 'off',
          transitionProgress: 1,
        },
        renderDomains,
      };
    }),
  requestUseLoadedSplatAsParticles: () =>
    set((state) => ({
      particleSource: {
        ...state.particleSource,
        useLoadedRequestId: state.particleSource.useLoadedRequestId + 1,
      },
    })),
  requestResetParticlesToProcedural: () =>
    set((state) => ({
      particleSource: {
        ...state.particleSource,
        resetProceduralRequestId: state.particleSource.resetProceduralRequestId + 1,
      },
    })),
  setParticleSourceMaxParticles: (maxParticles) =>
    set((state) => ({
      particleSource: {
        ...state.particleSource,
        maxParticles,
      },
    })),
  setParticleSourceStatus: (status) =>
    set((state) => ({
      particleSource: {
        ...state.particleSource,
        ...status,
      },
    })),
  setPopLabSettings: (settings) =>
    set((state) => ({
      popLab: {
        ...state.popLab,
        ...settings,
      },
    })),
  requestApplyPopLab: (settings) =>
    set((state) => ({
      popLab: {
        ...state.popLab,
        ...settings,
        applyRequestId: state.popLab.applyRequestId + 1,
      },
    })),
  setHybridBridgeSettings: (settings) =>
    set((state) => ({
      hybridBridge: {
        ...state.hybridBridge,
        ...settings,
      },
    })),
  setHybridBridgeStatus: (status) =>
    set((state) => ({
      hybridBridge: {
        ...state.hybridBridge,
        effectBlend: status.settings.effectBlend,
        scaleMultiplier: status.settings.scaleMultiplier,
        opacityMultiplier: status.settings.opacityMultiplier,
        status: status.state,
        message: status.capability.reason,
        blocker: status.capability.blocker,
        fallbackMode: status.fallbackMode,
        hasParticleState: status.hasParticleState,
        publicApiUsed: status.capability.publicApiUsed,
        lastError: status.lastError,
      },
    })),
  setPopGraphRuntimeStatus: (status) =>
    set((state) => ({
      popGraph: {
        ...state.popGraph,
        ...status,
      },
    })),
  setCurrentGraphDocument: (currentGraphDocument) =>
    set({
      currentGraphDocument,
      selectedNodeId: currentGraphDocument.nodes[0]?.id ?? null,
      popGraph: {
        graphName: currentGraphDocument.name ?? 'Untitled POP Graph',
        compileStatus: 'idle',
        errors: [],
        warnings: [],
        summary: null,
        compileResult: null,
        latestPlan: null,
      },
    }),
  setLastPresetMetadata: (lastPresetMetadata) => set({ lastPresetMetadata }),
  updateGraphNodeParams: (nodeId, params) =>
    set((state) => ({
      currentGraphDocument: updateGraphNodeParams(state.currentGraphDocument, nodeId, params),
    })),
  updateGraphNodePosition: (nodeId, position) =>
    set((state) => ({
      currentGraphDocument: {
        ...state.currentGraphDocument,
        nodes: state.currentGraphDocument.nodes.map((node) =>
          node.id === nodeId ? { ...node, position } : node,
        ),
      },
    })),
  addGraphNode: (type) =>
    set((state) => {
      const registry = createDefaultNodeRegistry();
      const currentGraphDocument = addGraphNode(state.currentGraphDocument, type, registry);
      const node = currentGraphDocument.nodes[currentGraphDocument.nodes.length - 1];

      return {
        currentGraphDocument,
        selectedNodeId: node?.id ?? state.selectedNodeId,
      };
    }),
  removeGraphNode: (nodeId) =>
    set((state) => ({
      currentGraphDocument: removeGraphNode(state.currentGraphDocument, nodeId),
      selectedNodeId: state.selectedNodeId === nodeId ? null : state.selectedNodeId,
    })),
  connectGraphNodes: (edge) =>
    set((state) => ({
      currentGraphDocument: connectGraphEdge(state.currentGraphDocument, edge),
    })),
  removeGraphEdge: (edgeId) =>
    set((state) => ({
      currentGraphDocument: removeGraphEdge(state.currentGraphDocument, edgeId),
    })),
  compileGraph: () => {
    const document = get().currentGraphDocument;
    const result = new GraphCompiler(createDefaultNodeRegistry()).compile(document);

    set((state) => ({
      popGraph: {
        ...state.popGraph,
        graphName: document.name ?? 'Untitled POP Graph',
        compileStatus: result.ok ? 'success' : 'error',
        errors: result.ok ? [] : result.errors,
        warnings: result.warnings,
        summary: result.ok ? state.popGraph.summary : null,
        compileResult: result,
        latestPlan: result.ok ? result.plan : null,
      },
    }));

    return result;
  },
  applyGraphPlan: () => {
    const state = get();
    const result =
      state.popGraph.latestPlan !== null
        ? state.popGraph.compileResult
        : state.compileGraph();

    if (!result?.ok) {
      return null;
    }

    const summary = applyExecutionPlan(result.plan, {
      setActiveRenderMode: state.setActiveRenderMode,
      setGpuSimulationPlaying: state.setGpuSimulationPlaying,
      setGpuSimulationForces: state.setGpuSimulationForces,
      setGpuSimulationDrag: state.setGpuSimulationDrag,
      setGpuSimulationMotionMode: state.setGpuSimulationMotionMode,
      setParticleRenderSettings: state.setParticleRenderSettings,
      setParticleSourceMaxParticles: state.setParticleSourceMaxParticles,
      requestUseLoadedSplatAsParticles: state.requestUseLoadedSplatAsParticles,
      requestResetParticlesToProcedural: state.requestResetParticlesToProcedural,
      setHybridBridgeSettings: state.setHybridBridgeSettings,
    });

    set((nextState) => ({
      popGraph: {
        ...nextState.popGraph,
        compileStatus: 'success',
        errors: [],
        summary,
      },
    }));

    return summary;
  },
}));

function persistViewportEditor(viewportEditor: ViewportEditorState) {
  if (typeof localStorage === 'undefined') {
    return;
  }

  saveViewportEditorState(viewportEditor);
}

function persistRenderDomains(renderDomains: RenderDomainState) {
  if (typeof localStorage === 'undefined') {
    return;
  }

  saveRenderDomainState(renderDomains);
}
