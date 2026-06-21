export type Vec3 = readonly [number, number, number];
export type Vec4 = readonly [number, number, number, number];
export type UvIndex = {
  readonly x: number;
  readonly y: number;
  readonly u: number;
  readonly v: number;
};

export type BaseSplat = {
  readonly id: number;
  readonly center: Vec3;
  readonly scale: Vec3;
  readonly rotation: Vec4;
  readonly color: Vec4;
  readonly opacity: number;
  readonly seed: number;
  readonly active: number;
};

export type BaseSplatTable = {
  readonly count: number;
  readonly centers: Float32Array;
  readonly scales: Float32Array;
  readonly rotations: Float32Array;
  readonly colors: Float32Array;
  readonly opacities: Float32Array;
  readonly seeds: Float32Array;
  readonly active: Uint8Array | Uint32Array;
  readonly source: BaseSplatTableSourceMetadata;
};

export type BaseSplatTableSourceMetadata = {
  readonly kind: 'empty' | 'spark' | 'parsed' | 'procedural' | 'unknown';
  readonly name?: string;
  readonly assetId?: string;
  readonly createdAt: number;
  readonly notes?: readonly string[];
};

export type BaseSplatTableArrays = {
  readonly centers: Float32Array;
  readonly scales: Float32Array;
  readonly rotations: Float32Array;
  readonly colors: Float32Array;
  readonly opacities: Float32Array;
  readonly seeds?: Float32Array;
  readonly active?: Uint8Array | Uint32Array;
};

export type BaseSplatTableValidationResult = {
  readonly valid: boolean;
  readonly errors: readonly string[];
};

export function createEmptyBaseSplatTable(
  source: Partial<BaseSplatTableSourceMetadata> = {},
): BaseSplatTable {
  return createBaseSplatTableFromArrays(
    {
      centers: new Float32Array(0),
      scales: new Float32Array(0),
      rotations: new Float32Array(0),
      colors: new Float32Array(0),
      opacities: new Float32Array(0),
    },
    {
      kind: 'empty',
      ...source,
    },
  );
}

export function createBaseSplatTableFromArrays(
  arrays: BaseSplatTableArrays,
  source: Partial<BaseSplatTableSourceMetadata> = {},
): BaseSplatTable {
  const count = arrays.opacities.length;
  const table: BaseSplatTable = {
    count,
    centers: arrays.centers,
    scales: arrays.scales,
    rotations: arrays.rotations,
    colors: arrays.colors,
    opacities: arrays.opacities,
    seeds: arrays.seeds ?? createDefaultSeeds(count),
    active: arrays.active ?? createDefaultActive(count),
    source: {
      kind: source.kind ?? 'unknown',
      name: source.name,
      assetId: source.assetId,
      createdAt: source.createdAt ?? Date.now(),
      notes: source.notes,
    },
  };

  const validation = validateBaseSplatTable(table);

  if (!validation.valid) {
    throw new Error(`Invalid BaseSplatTable: ${validation.errors.join('; ')}`);
  }

  return table;
}

export function validateBaseSplatTable(table: BaseSplatTable): BaseSplatTableValidationResult {
  const errors: string[] = [];

  if (!Number.isInteger(table.count) || table.count < 0) {
    errors.push('count must be a non-negative integer');
  }

  validateLength(errors, 'centers', table.centers.length, table.count * 3);
  validateLength(errors, 'scales', table.scales.length, table.count * 3);
  validateLength(errors, 'rotations', table.rotations.length, table.count * 4);
  validateLength(errors, 'colors', table.colors.length, table.count * 4);
  validateLength(errors, 'opacities', table.opacities.length, table.count);
  validateLength(errors, 'seeds', table.seeds.length, table.count);
  validateLength(errors, 'active', table.active.length, table.count);

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function getSplatAt(table: BaseSplatTable, index: number): BaseSplat {
  assertSplatIndex(table, index);

  return {
    id: index,
    center: readVec3(table.centers, index),
    scale: readVec3(table.scales, index),
    rotation: readVec4(table.rotations, index),
    color: readVec4(table.colors, index),
    opacity: table.opacities[index],
    seed: table.seeds[index],
    active: table.active[index],
  };
}

export function disposeBaseSplatTable(_table: BaseSplatTable) {
  // Typed arrays are GC-managed; this hook keeps parity with future GPU-backed tables.
}

export function indexToUv(index: number, textureWidth: number, textureHeight: number): UvIndex {
  if (index < 0 || textureWidth <= 0 || textureHeight <= 0) {
    throw new RangeError('indexToUv expects a non-negative index and positive texture dimensions.');
  }

  const x = index % textureWidth;
  const y = Math.floor(index / textureWidth);

  if (y >= textureHeight) {
    throw new RangeError('index exceeds texture capacity.');
  }

  return {
    x,
    y,
    u: (x + 0.5) / textureWidth,
    v: (y + 0.5) / textureHeight,
  };
}

export function uvToIndex(u: number, v: number, textureWidth: number, textureHeight: number) {
  if (u < 0 || u > 1 || v < 0 || v > 1 || textureWidth <= 0 || textureHeight <= 0) {
    throw new RangeError('uvToIndex expects normalized uv and positive texture dimensions.');
  }

  const x = Math.min(Math.floor(u * textureWidth), textureWidth - 1);
  const y = Math.min(Math.floor(v * textureHeight), textureHeight - 1);
  return y * textureWidth + x;
}

function createDefaultSeeds(count: number) {
  const seeds = new Float32Array(count);

  for (let index = 0; index < count; index += 1) {
    seeds[index] = hashToUnit(index);
  }

  return seeds;
}

function createDefaultActive(count: number) {
  const active = new Uint8Array(count);
  active.fill(1);
  return active;
}

function validateLength(errors: string[], name: string, actual: number, expected: number) {
  if (actual !== expected) {
    errors.push(`${name} length must be ${expected}, got ${actual}`);
  }
}

function assertSplatIndex(table: BaseSplatTable, index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= table.count) {
    throw new RangeError(`Splat index out of range: ${index}`);
  }
}

function readVec3(array: Float32Array, index: number): Vec3 {
  const offset = index * 3;
  return [array[offset], array[offset + 1], array[offset + 2]];
}

function readVec4(array: Float32Array, index: number): Vec4 {
  const offset = index * 4;
  return [array[offset], array[offset + 1], array[offset + 2], array[offset + 3]];
}

function hashToUnit(index: number) {
  const x = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}
