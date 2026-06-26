import type {
  ActiveRenderMode,
  GpuSimulationDebugState,
  ParticleRenderSettingsState,
} from '@/app/store/useAppStore';
import type { NavigationSettings } from '@/scene/cameraControls';
import type { ModelTransformState, SceneCollectionState } from '@/scene/sceneControls';
import type { GraphDocument } from '@/pop/graph/GraphDocument';
import type { GraphPresetMetadata } from '@/pop/graph/presets/GraphPreset';
import type { ViewportEditorState } from '@/interaction/ViewportGizmoState';
import type { RenderDomainState } from '@/scene/renderDomains';

export const PROJECT_SNAPSHOT_STORAGE_KEY = 'gs-pop-web.projectSnapshot.v1';

export type ProjectSnapshot = {
  readonly version: 1;
  readonly savedAt: string;
  readonly currentGraphDocument: GraphDocument;
  readonly selectedNodeId: string | null;
  readonly activeRenderMode: ActiveRenderMode;
  readonly particleRenderSettings: Pick<
    ParticleRenderSettingsState,
    | 'pointSize'
    | 'renderStyle'
    | 'opacity'
    | 'alpha'
    | 'colorMode'
    | 'depthWrite'
    | 'blending'
    | 'flowStrength'
    | 'flowSpeed'
    | 'flowScale'
    | 'flowDirection'
    | 'flowFieldType'
    | 'flowAxis'
    | 'vortexStrength'
    | 'swirlScale'
    | 'axialStrength'
    | 'turbulenceStrength'
    | 'maxOffsetClamp'
    | 'transitionProgress'
    | 'debugFlowMode'
    | 'noiseAmplitude'
    | 'noiseSpeed'
    | 'noiseScale'
    | 'waveAxis'
    | 'scanEnabled'
    | 'scanProgress'
    | 'scanDirection'
    | 'scanWidth'
    | 'scanEdgeSoftness'
    | 'explodeProgress'
    | 'explodeStrength'
    | 'explodeTurbulence'
    | 'returnToNormal'
    | 'ellipsoidSize'
    | 'splatScale'
    | 'maxOpacity'
    | 'minRadius'
    | 'maxRadius'
    | 'blurSoftness'
    | 'gaussianFalloff'
    | 'alphaCutoff'
    | 'useSourceOpacity'
    | 'useSourceScale'
  >;
  readonly simulation: Pick<
    GpuSimulationDebugState,
    'isPlaying' | 'gravityStrength' | 'radialStrength' | 'drag' | 'motionMode'
  >;
  readonly modelTransform: ModelTransformState;
  readonly sceneCollection: SceneCollectionState;
  readonly viewportEditor?: ViewportEditorState;
  readonly renderDomains?: RenderDomainState;
  readonly navigation?: NavigationSettings;
  readonly lastPreset: GraphPresetMetadata | null;
};

export type ProjectSnapshotInput = Omit<ProjectSnapshot, 'version' | 'savedAt'>;

export type ProjectSnapshotStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function createProjectSnapshot(input: ProjectSnapshotInput): ProjectSnapshot {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    ...input,
  };
}

export function saveProjectSnapshot(
  snapshot: ProjectSnapshot,
  storage: ProjectSnapshotStorage = localStorage,
) {
  storage.setItem(PROJECT_SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
}

export function loadProjectSnapshot(
  storage: ProjectSnapshotStorage = localStorage,
): ProjectSnapshot | null {
  const raw = storage.getItem(PROJECT_SNAPSHOT_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  const parsed = JSON.parse(raw) as unknown;
  return validateProjectSnapshot(parsed) ? parsed : null;
}

export function clearProjectSnapshot(storage: ProjectSnapshotStorage = localStorage) {
  storage.removeItem(PROJECT_SNAPSHOT_STORAGE_KEY);
}

export function validateProjectSnapshot(value: unknown): value is ProjectSnapshot {
  if (!isObject(value)) {
    return false;
  }

  return (
    value.version === 1 &&
    typeof value.savedAt === 'string' &&
    isGraphDocument(value.currentGraphDocument) &&
    (typeof value.selectedNodeId === 'string' || value.selectedNodeId === null) &&
    isRenderMode(value.activeRenderMode) &&
    isObject(value.particleRenderSettings) &&
    isObject(value.simulation)
  );
}

function isGraphDocument(value: unknown): value is GraphDocument {
  return (
    isObject(value) &&
    typeof value.version === 'number' &&
    Array.isArray(value.nodes) &&
    Array.isArray(value.edges)
  );
}

function isRenderMode(value: unknown): value is ActiveRenderMode {
  return value === 'gaussian' || value === 'particle' || value === 'debug' || value === 'hybrid';
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
