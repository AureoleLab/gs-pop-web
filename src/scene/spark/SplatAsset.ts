import { SPARK_SUPPORTED_EXTENSIONS } from '@/scene/spark/sparkTypes';

export type SupportedSplatExtension = (typeof SPARK_SUPPORTED_EXTENSIONS)[number];
export type SplatAssetStatus = 'idle' | 'loading' | 'loaded' | 'error';
export type SplatAssetSourceKind = 'remote' | 'local';

type SplatAssetBase = {
  readonly id: string;
  readonly name: string;
  readonly extension: SupportedSplatExtension;
  readonly status: SplatAssetStatus;
  readonly error: string | null;
  readonly createdAt: number;
};

export type RemoteSplatAsset = SplatAssetBase & {
  readonly sourceKind: 'remote';
  readonly url: string;
};

export type LocalSplatAsset = SplatAssetBase & {
  readonly sourceKind: 'local';
  readonly file: File;
  readonly objectUrl: string;
};

export type SplatAsset = RemoteSplatAsset | LocalSplatAsset;

export const DEMO_SPLAT_URL = '/demo-splats/demo.spz';
export const TEST_PLY_SPLAT_URL = '/demo-splats/test-scene.ply';

export function getSplatExtension(nameOrUrl: string): SupportedSplatExtension | null {
  const cleanName = nameOrUrl.split(/[?#]/)[0] ?? nameOrUrl;
  const extension = cleanName.split('.').pop()?.toLowerCase();

  if (isSupportedSplatExtension(extension)) {
    return extension;
  }

  return null;
}

export function isSupportedSplatExtension(
  extension: string | undefined,
): extension is SupportedSplatExtension {
  return SPARK_SUPPORTED_EXTENSIONS.includes(extension as SupportedSplatExtension);
}

export function assertSupportedSplatExtension(nameOrUrl: string): SupportedSplatExtension {
  const extension = getSplatExtension(nameOrUrl);

  if (!extension) {
    throw new Error(`Unsupported splat file extension: ${nameOrUrl}`);
  }

  return extension;
}

export function createRemoteSplatAsset(url: string, name = url.split('/').pop() ?? 'remote splat'): RemoteSplatAsset {
  return {
    id: crypto.randomUUID(),
    sourceKind: 'remote',
    name,
    url,
    extension: assertSupportedSplatExtension(name),
    status: 'idle',
    error: null,
    createdAt: Date.now(),
  };
}

export function createDemoSplatAsset() {
  return createRemoteSplatAsset(DEMO_SPLAT_URL, 'demo.spz');
}

export function createTestPlySplatAsset() {
  return createRemoteSplatAsset(TEST_PLY_SPLAT_URL, 'test-scene.ply');
}

export function createLocalSplatAsset(file: File): LocalSplatAsset {
  return {
    id: crypto.randomUUID(),
    sourceKind: 'local',
    name: file.name,
    file,
    objectUrl: URL.createObjectURL(file),
    extension: assertSupportedSplatExtension(file.name),
    status: 'idle',
    error: null,
    createdAt: Date.now(),
  };
}

export function withSplatAssetStatus(
  asset: SplatAsset,
  status: SplatAssetStatus,
  error: string | null = null,
): SplatAsset {
  return {
    ...asset,
    status,
    error,
  };
}

export function disposeSplatAsset(asset: SplatAsset | null) {
  if (asset?.sourceKind === 'local') {
    URL.revokeObjectURL(asset.objectUrl);
  }
}
