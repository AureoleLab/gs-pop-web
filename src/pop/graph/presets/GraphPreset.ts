import type { GraphDocument } from '@/pop/graph/GraphDocument';

export const GRAPH_PRESET_SCHEMA_VERSION = 1;
export const GRAPH_PRESET_APP_COMPATIBILITY_VERSION = 'gs-pop-web-phase8';

export type GraphPreset = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly version: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly graphDocument: GraphDocument;
  readonly tags: readonly string[];
  readonly appCompatibilityVersion: string;
};

export type GraphPresetMetadata = Pick<
  GraphPreset,
  'id' | 'name' | 'description' | 'version' | 'updatedAt' | 'tags' | 'appCompatibilityVersion'
>;

export function createGraphPresetFromDocument(
  graphDocument: GraphDocument,
  options: Partial<
    Pick<GraphPreset, 'id' | 'name' | 'description' | 'tags' | 'appCompatibilityVersion'>
  > = {},
): GraphPreset {
  const now = new Date().toISOString();

  return {
    id: options.id ?? createPresetId(graphDocument.name ?? 'graph-preset'),
    name: options.name ?? graphDocument.name ?? 'Untitled Graph Preset',
    description: options.description ?? '',
    version: GRAPH_PRESET_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    graphDocument,
    tags: options.tags ?? [],
    appCompatibilityVersion:
      options.appCompatibilityVersion ?? GRAPH_PRESET_APP_COMPATIBILITY_VERSION,
  };
}

export function graphPresetMetadata(preset: GraphPreset): GraphPresetMetadata {
  return {
    id: preset.id,
    name: preset.name,
    description: preset.description,
    version: preset.version,
    updatedAt: preset.updatedAt,
    tags: preset.tags,
    appCompatibilityVersion: preset.appCompatibilityVersion,
  };
}

function createPresetId(name: string) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `${slug || 'graph-preset'}-${Date.now()}`;
}
