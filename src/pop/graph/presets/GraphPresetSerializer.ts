import type { GraphDocument } from '@/pop/graph/GraphDocument';
import {
  GRAPH_PRESET_APP_COMPATIBILITY_VERSION,
  GRAPH_PRESET_SCHEMA_VERSION,
  type GraphPreset,
} from '@/pop/graph/presets/GraphPreset';

export type GraphPresetValidationResult =
  | {
      readonly ok: true;
      readonly preset: GraphPreset;
      readonly warnings: readonly string[];
    }
  | {
      readonly ok: false;
      readonly preset: null;
      readonly errors: readonly string[];
      readonly warnings: readonly string[];
    };

export function serializeGraphPreset(preset: GraphPreset) {
  const validation = validateGraphPreset(preset);

  if (!validation.ok) {
    throw new Error(validation.errors.join('; '));
  }

  return JSON.stringify(preset, null, 2);
}

export function parseGraphPreset(json: string): GraphPresetValidationResult {
  try {
    return validateGraphPreset(migrateGraphPresetV1(JSON.parse(json)));
  } catch (error) {
    return {
      ok: false,
      preset: null,
      errors: [error instanceof Error ? error.message : 'Invalid preset JSON.'],
      warnings: [],
    };
  }
}

export function validateGraphPreset(value: unknown): GraphPresetValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const preset = value as Partial<GraphPreset>;

  if (!isObject(value)) {
    return {
      ok: false,
      preset: null,
      errors: ['Preset must be a JSON object.'],
      warnings,
    };
  }

  requireString(preset.id, 'id', errors);
  requireString(preset.name, 'name', errors);
  requireString(preset.description, 'description', errors);
  requireNumber(preset.version, 'version', errors);
  requireString(preset.createdAt, 'createdAt', errors);
  requireString(preset.updatedAt, 'updatedAt', errors);
  requireString(preset.appCompatibilityVersion, 'appCompatibilityVersion', errors);

  if (!Array.isArray(preset.tags) || !preset.tags.every((tag) => typeof tag === 'string')) {
    errors.push('tags must be an array of strings.');
  }

  if (!isGraphDocument(preset.graphDocument)) {
    errors.push('graphDocument must be a valid GraphDocument.');
  }

  if (preset.version !== GRAPH_PRESET_SCHEMA_VERSION) {
    warnings.push(`Preset version ${preset.version ?? 'unknown'} will be migrated as v1-compatible data.`);
  }

  if (preset.appCompatibilityVersion !== GRAPH_PRESET_APP_COMPATIBILITY_VERSION) {
    warnings.push('Preset compatibility version differs from this app version.');
  }

  if (errors.length > 0) {
    return {
      ok: false,
      preset: null,
      errors,
      warnings,
    };
  }

  return {
    ok: true,
    preset: preset as GraphPreset,
    warnings,
  };
}

export function migrateGraphPresetV1(value: unknown): unknown {
  if (!isObject(value)) {
    return value;
  }

  return {
    ...value,
    version: typeof value.version === 'number' ? value.version : GRAPH_PRESET_SCHEMA_VERSION,
  };
}

function isGraphDocument(value: unknown): value is GraphDocument {
  if (!isObject(value)) {
    return false;
  }

  return (
    typeof value.version === 'number' &&
    Array.isArray(value.nodes) &&
    Array.isArray(value.edges) &&
    value.nodes.every(
      (node) =>
        isObject(node) &&
        typeof node.id === 'string' &&
        typeof node.type === 'string' &&
        (node.params === undefined || isObject(node.params)),
    ) &&
    value.edges.every(
      (edge) =>
        isObject(edge) &&
        typeof edge.id === 'string' &&
        typeof edge.sourceNodeId === 'string' &&
        typeof edge.sourcePort === 'string' &&
        typeof edge.targetNodeId === 'string' &&
        typeof edge.targetPort === 'string',
    )
  );
}

function requireString(value: unknown, name: string, errors: string[]) {
  if (typeof value !== 'string' || value.length === 0) {
    errors.push(`${name} must be a non-empty string.`);
  }
}

function requireNumber(value: unknown, name: string, errors: string[]) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    errors.push(`${name} must be a finite number.`);
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
