import type { SplatAsset } from '@/scene/spark/SplatAsset';
import { parsePlySplatTable } from '@/pop/bridge/parsers/PlySplatParser';
import type { BaseSplatTable } from '@/pop/bridge/BaseSplatTable';

export type SplatTableLoadResult =
  | {
      readonly status: 'ready';
      readonly table: BaseSplatTable;
      readonly sourceType: 'parsed-ply';
      readonly message: string;
    }
  | {
      readonly status: 'unsupported';
      readonly table: null;
      readonly sourceType: 'unsupported';
      readonly message: string;
    }
  | {
      readonly status: 'error';
      readonly table: null;
      readonly sourceType: 'unsupported';
      readonly message: string;
    };

export async function loadSplatTableFromAsset(
  asset: SplatAsset,
  maxSplats?: number,
): Promise<SplatTableLoadResult> {
  if (asset.extension !== 'ply') {
    return {
      status: 'unsupported',
      table: null,
      sourceType: 'unsupported',
      message: `Particle source parsing currently supports .ply only. .${asset.extension} will use procedural fallback.`,
    };
  }

  try {
    const buffer = await readAssetBuffer(asset);
    return {
      status: 'ready',
      table: parsePlySplatTable(buffer, asset.name, { maxSplats }),
      sourceType: 'parsed-ply',
      message: 'PLY parsed into BaseSplatTable.',
    };
  } catch (error) {
    return {
      status: 'error',
      table: null,
      sourceType: 'unsupported',
      message: error instanceof Error ? error.message : 'Failed to parse PLY splat asset.',
    };
  }
}

async function readAssetBuffer(asset: SplatAsset) {
  if (asset.sourceKind === 'local') {
    return asset.file.arrayBuffer();
  }

  const response = await fetch(asset.url);

  if (!response.ok) {
    throw new Error(`Unable to fetch PLY asset: ${asset.url}`);
  }

  return response.arrayBuffer();
}
