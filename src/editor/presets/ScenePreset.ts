import type {
  ActiveRenderMode,
  GpuSimulationDebugState,
  ParticleRenderSettingsState,
} from '@/app/store/useAppStore';
import type { UiPreferences } from '@/app/preferences/uiPreferences';
import { createDefaultUiPreferences } from '@/app/preferences/uiPreferences';
import type { WorkspaceLayoutState } from '@/app/layout/workspaceLayout';
import { resetWorkspaceLayout } from '@/app/layout/workspaceLayout';
import type { ModelTransformState, SceneCollectionState } from '@/scene/sceneControls';
import { createDefaultModelTransform, createDefaultSceneCollection } from '@/scene/sceneControls';
import type { GraphDocument } from '@/pop/graph/GraphDocument';
import { proceduralParticleGraph } from '@/pop/graph/presets/defaultGraphs';
import {
  createDefaultViewportEditorState,
  normalizeViewportEditorState,
  type ViewportEditorState,
} from '@/interaction/ViewportGizmoState';
import {
  createDefaultRenderDomainState,
  migrateRenderDomainState,
  type RenderDomainState,
} from '@/scene/renderDomains';

export const SCENE_PRESET_SCHEMA_VERSION = 1;
export const SCENE_PRESETS_STORAGE_KEY = 'gs-pop-web.scenePresets.v1';

export type ScenePresetType = 'ui' | 'layout' | 'render' | 'particle' | 'full';

export type RenderPresetState = {
  readonly activeRenderMode: ActiveRenderMode;
  readonly particleRenderSettings: Partial<ParticleRenderSettingsState>;
};

export type ParticlePresetState = {
  readonly particleRenderSettings: Partial<ParticleRenderSettingsState>;
  readonly simulation: Partial<GpuSimulationDebugState>;
  readonly graphDocument?: GraphDocument;
};

export type ScenePreset = {
  readonly schemaVersion: typeof SCENE_PRESET_SCHEMA_VERSION;
  readonly id: string;
  readonly name: string;
  readonly type: ScenePresetType;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly ui?: Partial<UiPreferences>;
  readonly layout?: WorkspaceLayoutState;
  readonly render?: RenderPresetState;
  readonly particle?: ParticlePresetState;
  readonly modelTransform?: ModelTransformState;
  readonly sceneCollection?: SceneCollectionState;
  readonly viewportEditor?: ViewportEditorState;
  readonly renderDomains?: RenderDomainState;
};

export type ScenePresetDraft = Omit<ScenePreset, 'schemaVersion' | 'id' | 'createdAt' | 'updatedAt'> & {
  readonly id?: string;
};

export type ScenePresetStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function createScenePreset(draft: ScenePresetDraft): ScenePreset {
  const now = new Date().toISOString();

  return migrateScenePreset({
    ...draft,
    schemaVersion: SCENE_PRESET_SCHEMA_VERSION,
    id: draft.id ?? createPresetId(draft.name),
    createdAt: now,
    updatedAt: now,
  });
}

export function migrateScenePreset(value: unknown): ScenePreset {
  const input = isObject(value) ? value : {};
  const defaults = createDefaultPreset();
  const type = isPresetType(input.type) ? input.type : defaults.type;
  const ui = isObject(input.ui)
    ? {
        ...createDefaultUiPreferences(),
        ...input.ui,
      }
    : undefined;

  return {
    schemaVersion: SCENE_PRESET_SCHEMA_VERSION,
    id: typeof input.id === 'string' && input.id ? input.id : createPresetId(String(input.name ?? 'Preset')),
    name: typeof input.name === 'string' && input.name ? input.name : defaults.name,
    type,
    createdAt: typeof input.createdAt === 'string' ? input.createdAt : defaults.createdAt,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : new Date().toISOString(),
    ui,
    layout: isObject(input.layout) ? { ...resetWorkspaceLayout(), ...input.layout } : undefined,
    render: isObject(input.render)
      ? {
          activeRenderMode: isRenderMode(input.render.activeRenderMode)
            ? input.render.activeRenderMode
            : 'gaussian',
          particleRenderSettings: isObject(input.render.particleRenderSettings)
            ? input.render.particleRenderSettings
            : {},
        }
      : undefined,
    particle: isObject(input.particle)
      ? {
          particleRenderSettings: isObject(input.particle.particleRenderSettings)
            ? input.particle.particleRenderSettings
            : {},
          simulation: isObject(input.particle.simulation) ? input.particle.simulation : {},
          graphDocument: isGraphDocument(input.particle.graphDocument)
            ? input.particle.graphDocument
            : undefined,
        }
      : undefined,
    modelTransform: isObject(input.modelTransform)
      ? (input.modelTransform as ModelTransformState)
      : undefined,
    sceneCollection: isObject(input.sceneCollection)
      ? (input.sceneCollection as SceneCollectionState)
      : undefined,
    viewportEditor: isObject(input.viewportEditor)
      ? normalizeViewportEditorState(input.viewportEditor)
      : undefined,
    renderDomains: isObject(input.renderDomains)
      ? migrateRenderDomainState(input.renderDomains)
      : undefined,
  };
}

export function createDefaultPreset(): ScenePreset {
  const now = new Date().toISOString();

  return {
    schemaVersion: SCENE_PRESET_SCHEMA_VERSION,
    id: 'default-full-scene',
    name: 'Default Full Scene',
    type: 'full',
    createdAt: now,
    updatedAt: now,
    ui: createDefaultUiPreferences(),
    layout: resetWorkspaceLayout(),
    render: {
      activeRenderMode: 'gaussian',
      particleRenderSettings: {},
    },
    particle: {
      particleRenderSettings: {},
      simulation: {},
      graphDocument: proceduralParticleGraph,
    },
    modelTransform: createDefaultModelTransform(),
    sceneCollection: createDefaultSceneCollection(),
    viewportEditor: createDefaultViewportEditorState(),
    renderDomains: createDefaultRenderDomainState(),
  };
}

export function parseScenePresetJson(json: string): { ok: true; preset: ScenePreset } | { ok: false; error: string } {
  try {
    return { ok: true, preset: migrateScenePreset(JSON.parse(json)) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid preset JSON.' };
  }
}

export function serializeScenePreset(preset: ScenePreset) {
  return JSON.stringify(migrateScenePreset(preset), null, 2);
}

export function loadScenePresets(storage: ScenePresetStorage = localStorage): readonly ScenePreset[] {
  try {
    const raw = storage.getItem(SCENE_PRESETS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];

    return Array.isArray(parsed) ? parsed.map(migrateScenePreset) : [];
  } catch {
    return [];
  }
}

export function saveScenePresets(
  presets: readonly ScenePreset[],
  storage: ScenePresetStorage = localStorage,
) {
  storage.setItem(SCENE_PRESETS_STORAGE_KEY, JSON.stringify(presets.map(migrateScenePreset)));
}

export function upsertScenePreset(
  presets: readonly ScenePreset[],
  preset: ScenePreset,
): readonly ScenePreset[] {
  const next = migrateScenePreset({ ...preset, updatedAt: new Date().toISOString() });
  const index = presets.findIndex((item) => item.id === next.id);

  if (index === -1) {
    return [next, ...presets];
  }

  return presets.map((item) => (item.id === next.id ? next : item));
}

export function deleteScenePreset(
  presets: readonly ScenePreset[],
  presetId: string,
): readonly ScenePreset[] {
  return presets.filter((preset) => preset.id !== presetId);
}

function createPresetId(name: string) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${slug || 'scene-preset'}-${Date.now()}`;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPresetType(value: unknown): value is ScenePresetType {
  return value === 'ui' || value === 'layout' || value === 'render' || value === 'particle' || value === 'full';
}

function isRenderMode(value: unknown): value is ActiveRenderMode {
  return value === 'gaussian' || value === 'particle' || value === 'debug' || value === 'hybrid';
}

function isGraphDocument(value: unknown): value is GraphDocument {
  return (
    isObject(value) &&
    typeof value.version === 'number' &&
    Array.isArray(value.nodes) &&
    Array.isArray(value.edges)
  );
}
