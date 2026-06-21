import {
  createBaseSplatTableFromArrays,
  type BaseSplatTable,
} from '@/pop/bridge/BaseSplatTable';
import { SplatToParticleMapper, type ParticleSourceData } from '@/pop/bridge/SplatToParticleMapper';

export type PopLabSourceType = 'grid' | 'sphere' | 'ring' | 'box';

export type PopLabSourceOptions = {
  readonly type: PopLabSourceType;
  readonly count: number;
};

export function createProceduralBaseSplatTable(count: number): BaseSplatTable {
  const centers = new Float32Array(count * 3);
  const scales = new Float32Array(count * 3);
  const rotations = new Float32Array(count * 4);
  const colors = new Float32Array(count * 4);
  const opacities = new Float32Array(count);
  const seeds = new Float32Array(count);
  const active = new Uint8Array(count);
  const side = Math.ceil(Math.sqrt(count));

  for (let index = 0; index < count; index += 1) {
    const x = (index % side) / Math.max(side - 1, 1);
    const y = Math.floor(index / side) / Math.max(side - 1, 1);
    const theta = x * Math.PI * 2;
    const phi = y * Math.PI;
    const radius = 1.15 + 0.18 * Math.sin(index * 0.173);
    const vec3Offset = index * 3;
    const vec4Offset = index * 4;

    centers[vec3Offset] = Math.sin(phi) * Math.cos(theta) * radius;
    centers[vec3Offset + 1] = Math.cos(phi) * radius + 1.1;
    centers[vec3Offset + 2] = Math.sin(phi) * Math.sin(theta) * radius;
    scales.set([0.02, 0.02, 0.02], vec3Offset);
    rotations.set([0, 0, 0, 1], vec4Offset);
    colors.set([0.25 + x * 0.7, 0.85 - y * 0.35, 1.0 - x * 0.45, 0.9], vec4Offset);
    opacities[index] = 0.9;
    seeds[index] = (index % 997) / 997;
    active[index] = 1;
  }

  return createBaseSplatTableFromArrays(
    {
      centers,
      scales,
      rotations,
      colors,
      opacities,
      seeds,
      active,
    },
    {
      kind: 'procedural',
      name: 'procedural sphere',
    },
  );
}

export function createProceduralParticleSource(count: number): ParticleSourceData {
  const table = createProceduralBaseSplatTable(count);
  return new SplatToParticleMapper().map(table);
}

export function createPopLabParticleSource({ type, count }: PopLabSourceOptions): ParticleSourceData {
  const table = createPopLabBaseSplatTable(type, count);
  return new SplatToParticleMapper().map(table);
}

export function createPopLabBaseSplatTable(type: PopLabSourceType, count: number): BaseSplatTable {
  const centers = new Float32Array(count * 3);
  const scales = new Float32Array(count * 3);
  const rotations = new Float32Array(count * 4);
  const colors = new Float32Array(count * 4);
  const opacities = new Float32Array(count);
  const seeds = new Float32Array(count);
  const active = new Uint8Array(count);

  for (let index = 0; index < count; index += 1) {
    const vec3Offset = index * 3;
    const vec4Offset = index * 4;
    const seed = (index * 16807 % 2147483647) / 2147483647;
    const p = pointForPopLabSource(type, index, count);
    centers.set(p, vec3Offset);
    scales.set([0.018, 0.018, 0.018], vec3Offset);
    rotations.set([0, 0, 0, 1], vec4Offset);
    colors.set(colorForPopLabSource(type, p, seed), vec4Offset);
    opacities[index] = 0.88;
    seeds[index] = seed;
    active[index] = 1;
  }

  return createBaseSplatTableFromArrays(
    {
      centers,
      scales,
      rotations,
      colors,
      opacities,
      seeds,
      active,
    },
    {
      kind: 'procedural',
      name: `pop-lab-${type}`,
    },
  );
}

function pointForPopLabSource(type: PopLabSourceType, index: number, count: number): [number, number, number] {
  switch (type) {
    case 'grid':
      return gridPoint(index, count);
    case 'ring':
      return ringPoint(index, count);
    case 'box':
      return boxPoint(index, count);
    case 'sphere':
    default:
      return spherePoint(index, count);
  }
}

function gridPoint(index: number, count: number): [number, number, number] {
  const side = Math.ceil(Math.sqrt(count));
  const x = index % side;
  const z = Math.floor(index / side) % side;
  const u = side <= 1 ? 0.5 : x / (side - 1);
  const v = side <= 1 ? 0.5 : z / (side - 1);
  return [(u - 0.5) * 3.2, 0, (v - 0.5) * 3.2];
}

function ringPoint(index: number, count: number): [number, number, number] {
  const ringCount = Math.max(1, Math.floor(Math.sqrt(count)));
  const ringIndex = index % ringCount;
  const bandIndex = Math.floor(index / ringCount);
  const angle = (ringIndex / ringCount) * Math.PI * 2;
  const band = bandIndex / Math.max(Math.ceil(count / ringCount) - 1, 1);
  const radius = 0.72 + band * 0.72;
  const y = (band - 0.5) * 0.22;
  return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
}

function boxPoint(index: number, count: number): [number, number, number] {
  const side = Math.ceil(Math.cbrt(count));
  const x = index % side;
  const y = Math.floor(index / side) % side;
  const z = Math.floor(index / (side * side)) % side;
  const denom = Math.max(side - 1, 1);
  return [(x / denom - 0.5) * 2.2, (y / denom - 0.5) * 2.2, (z / denom - 0.5) * 2.2];
}

function spherePoint(index: number, count: number): [number, number, number] {
  const t = (index + 0.5) / Math.max(count, 1);
  const angle = index * 2.399963229728653;
  const y = 1 - 2 * t;
  const radius = Math.sqrt(Math.max(0, 1 - y * y));
  return [Math.cos(angle) * radius * 1.3, y * 1.3, Math.sin(angle) * radius * 1.3];
}

function colorForPopLabSource(type: PopLabSourceType, point: readonly [number, number, number], seed: number) {
  const normalizedY = point[1] * 0.28 + 0.5;
  if (type === 'grid') {
    return [0.2 + seed * 0.25, 0.7, 0.95, 0.9] as const;
  }
  if (type === 'ring') {
    return [0.95, 0.52 + normalizedY * 0.2, 0.18, 0.9] as const;
  }
  if (type === 'box') {
    return [0.55 + normalizedY * 0.25, 0.9 - seed * 0.25, 0.55, 0.82] as const;
  }
  return [0.42 + normalizedY * 0.25, 0.55 + seed * 0.2, 0.95, 0.88] as const;
}
