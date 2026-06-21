import * as THREE from 'three';
import {
  createBaseSplatTableFromArrays,
  type BaseSplatTable,
} from '@/pop/bridge/BaseSplatTable';

export type SparkExtractorResult =
  | {
      readonly supported: true;
      readonly table: BaseSplatTable;
      readonly reason: null;
    }
  | {
      readonly supported: false;
      readonly table: null;
      readonly reason: string;
    };

export type PublicSparkSplatReadable = {
  readonly name?: string;
  forEachSplat(
    callback: (
      index: number,
      center: THREE.Vector3,
      scales: THREE.Vector3,
      quaternion: THREE.Quaternion,
      opacity: number,
      color: THREE.Color,
    ) => void,
  ): void;
};

export function extractBaseSplatTableFromSpark(source: unknown): SparkExtractorResult {
  if (!isPublicSparkSplatReadable(source)) {
    return {
      supported: false,
      table: null,
      reason:
        'Current app layer does not expose a public Spark SplatMesh or compatible forEachSplat source. Future fallback: parse PLY/SPZ/SPLAT data independently into BaseSplatTable.',
    };
  }

  const rows: Array<{
    center: THREE.Vector3;
    scales: THREE.Vector3;
    quaternion: THREE.Quaternion;
    opacity: number;
    color: THREE.Color;
  }> = [];

  source.forEachSplat((_index, center, scales, quaternion, opacity, color) => {
    rows.push({
      center: center.clone(),
      scales: scales.clone(),
      quaternion: quaternion.clone(),
      opacity,
      color: color.clone(),
    });
  });

  const count = rows.length;
  const centers = new Float32Array(count * 3);
  const scales = new Float32Array(count * 3);
  const rotations = new Float32Array(count * 4);
  const colors = new Float32Array(count * 4);
  const opacities = new Float32Array(count);

  for (let index = 0; index < count; index += 1) {
    const row = rows[index];
    centers.set(row.center.toArray(), index * 3);
    scales.set(row.scales.toArray(), index * 3);
    rotations.set([row.quaternion.x, row.quaternion.y, row.quaternion.z, row.quaternion.w], index * 4);
    colors.set([row.color.r, row.color.g, row.color.b, row.opacity], index * 4);
    opacities[index] = row.opacity;
  }

  return {
    supported: true,
    table: createBaseSplatTableFromArrays(
      {
        centers,
        scales,
        rotations,
        colors,
        opacities,
      },
      {
        kind: 'spark',
        name: source.name,
        notes: ['Extracted through Spark public forEachSplat API.'],
      },
    ),
    reason: null,
  };
}

export function createUnsupportedSparkExtractorResult(reason?: string): SparkExtractorResult {
  return {
    supported: false,
    table: null,
    reason:
      reason ??
      'Spark extraction is waiting for a public SplatMesh source or independent parser pipeline.',
  };
}

function isPublicSparkSplatReadable(source: unknown): source is PublicSparkSplatReadable {
  return (
    typeof source === 'object' &&
    source !== null &&
    'forEachSplat' in source &&
    typeof source.forEachSplat === 'function'
  );
}
