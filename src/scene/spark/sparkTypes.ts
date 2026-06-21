import { SplatFileType } from '@sparkjsdev/spark';
import type { SupportedSplatExtension } from '@/scene/spark/SplatAsset';

export const SPARK_SUPPORTED_EXTENSIONS = ['spz', 'ply', 'splat', 'ksplat', 'sog'] as const;

export const SPARK_FILE_TYPE_BY_EXTENSION: Record<SupportedSplatExtension, SplatFileType> = {
  spz: SplatFileType.SPZ,
  ply: SplatFileType.PLY,
  splat: SplatFileType.SPLAT,
  ksplat: SplatFileType.KSPLAT,
  sog: SplatFileType.PCSOGS,
};

export type SparkViewerQuality = {
  readonly preset: 'low' | 'medium' | 'high';
  readonly pixelRatio: number;
  readonly renderScale: number;
  readonly showGrid: boolean;
  readonly showPlaceholder: boolean;
};

export type SparkLoadResult = {
  readonly splatCount: number | null;
};
