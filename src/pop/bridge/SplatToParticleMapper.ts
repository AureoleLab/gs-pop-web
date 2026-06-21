import {
  getSplatAt,
  indexToUv,
  uvToIndex,
  type BaseSplatTable,
  type UvIndex,
} from '@/pop/bridge/BaseSplatTable';
import type { AttributeLayout } from '@/pop/attributes/AttributeLayout';
import {
  createParticleStateTextureLayout,
  type ParticleStateTextureLayout,
} from '@/pop/gpu/StateTextures';

export type ParticleSourceDescriptor = {
  readonly splatCount: number;
  readonly layout: AttributeLayout;
};

export type ParticleMappingMode = 'full' | 'sampled';

export type ParticleBounds = {
  readonly min: readonly [number, number, number];
  readonly max: readonly [number, number, number];
  readonly center: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly diagonal: number;
};

export type ParticleMappingOptions = {
  readonly maxParticles?: number;
  readonly mode?: ParticleMappingMode;
};

export type ParticleSourceData = {
  readonly particleCount: number;
  readonly sourceIndices: Uint32Array;
  readonly mappingMode: ParticleMappingMode;
  readonly bounds: ParticleBounds;
  readonly textureLayout: ParticleStateTextureLayout;
  readonly attributes: {
    readonly P0: Float32Array;
    readonly P: Float32Array;
    readonly Vel: Float32Array;
    readonly Force: Float32Array;
    readonly Age: Float32Array;
    readonly Life: Float32Array;
    readonly Mass: Float32Array;
    readonly Drag: Float32Array;
    readonly Scale: Float32Array;
    readonly Color: Float32Array;
    readonly Seed: Float32Array;
    readonly GroupMask: Uint32Array;
    readonly Active: Uint32Array;
  };
};

export type TextureSize = {
  readonly width: number;
  readonly height: number;
  readonly capacity: number;
};

export class SplatToParticleMapper {
  createDescriptor(table: BaseSplatTable, layout: AttributeLayout): ParticleSourceDescriptor {
    return {
      splatCount: table.count,
      layout,
    };
  }

  map(table: BaseSplatTable, options: ParticleMappingOptions = {}): ParticleSourceData {
    const sourceIndices = selectSourceIndices(table.count, options.maxParticles);
    const particleCount = sourceIndices.length;
    const textureSize = textureSizeForParticleCount(particleCount);
    const mappingMode: ParticleMappingMode = particleCount === table.count ? 'full' : (options.mode ?? 'sampled');
    const attributes = createEmptyParticleAttributes(particleCount);

    for (let particleIndex = 0; particleIndex < particleCount; particleIndex += 1) {
      const sourceIndex = sourceIndices[particleIndex];
      const splat = getSplatAt(table, sourceIndex);
      const vec3Offset = particleIndex * 3;
      const vec4Offset = particleIndex * 4;

      attributes.P0.set(splat.center, vec3Offset);
      attributes.P.set(splat.center, vec3Offset);
      attributes.Scale.set(splat.scale, vec3Offset);
      attributes.Color.set(splat.color, vec4Offset);
      attributes.Seed[particleIndex] = splat.seed;
      attributes.Life[particleIndex] = 1_000_000;
      attributes.Mass[particleIndex] = 1;
      attributes.Drag[particleIndex] = 0;
      attributes.Active[particleIndex] = splat.active;
    }

    return {
      particleCount,
      sourceIndices,
      mappingMode,
      bounds: calculateParticleBounds(attributes.P),
      textureLayout: createParticleStateTextureLayout(particleCount, textureSize),
      attributes,
    };
  }
}

export function selectSourceIndices(sourceCount: number, maxParticles?: number) {
  if (sourceCount < 0) {
    throw new RangeError('sourceCount must be non-negative.');
  }

  const targetCount = Math.min(sourceCount, maxParticles ?? sourceCount);
  const indices = new Uint32Array(targetCount);

  if (targetCount === 0) {
    return indices;
  }

  if (targetCount === sourceCount) {
    for (let index = 0; index < targetCount; index += 1) {
      indices[index] = index;
    }

    return indices;
  }

  const stride = sourceCount / targetCount;

  for (let index = 0; index < targetCount; index += 1) {
    indices[index] = Math.min(Math.floor(index * stride), sourceCount - 1);
  }

  return indices;
}

export function textureSizeForParticleCount(particleCount: number): TextureSize {
  if (!Number.isInteger(particleCount) || particleCount < 0) {
    throw new RangeError('particleCount must be a non-negative integer.');
  }

  if (particleCount === 0) {
    return { width: 1, height: 1, capacity: 1 };
  }

  const width = Math.ceil(Math.sqrt(particleCount));
  const height = Math.ceil(particleCount / width);

  return {
    width,
    height,
    capacity: width * height,
  };
}

export { indexToUv, uvToIndex };
export type { UvIndex };

export function calculateParticleBounds(positions: Float32Array): ParticleBounds {
  if (positions.length === 0) {
    return createEmptyParticleBounds();
  }

  const min: [number, number, number] = [
    Number.POSITIVE_INFINITY,
    Number.POSITIVE_INFINITY,
    Number.POSITIVE_INFINITY,
  ];
  const max: [number, number, number] = [
    Number.NEGATIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];

  for (let offset = 0; offset < positions.length; offset += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = positions[offset + axis] ?? 0;
      min[axis] = Math.min(min[axis], value);
      max[axis] = Math.max(max[axis], value);
    }
  }

  if (!Number.isFinite(min[0])) {
    return createEmptyParticleBounds();
  }

  const size: [number, number, number] = [
    max[0] - min[0],
    max[1] - min[1],
    max[2] - min[2],
  ];
  const center: [number, number, number] = [
    (min[0] + max[0]) * 0.5,
    (min[1] + max[1]) * 0.5,
    (min[2] + max[2]) * 0.5,
  ];

  return {
    min,
    max,
    center,
    size,
    diagonal: Math.hypot(size[0], size[1], size[2]),
  };
}

function createEmptyParticleBounds(): ParticleBounds {
  return {
    min: [0, 0, 0],
    max: [0, 0, 0],
    center: [0, 0, 0],
    size: [0, 0, 0],
    diagonal: 0,
  };
}

function createEmptyParticleAttributes(particleCount: number): ParticleSourceData['attributes'] {
  return {
    P0: new Float32Array(particleCount * 3),
    P: new Float32Array(particleCount * 3),
    Vel: new Float32Array(particleCount * 3),
    Force: new Float32Array(particleCount * 3),
    Age: new Float32Array(particleCount),
    Life: new Float32Array(particleCount),
    Mass: new Float32Array(particleCount),
    Drag: new Float32Array(particleCount),
    Scale: new Float32Array(particleCount * 3),
    Color: new Float32Array(particleCount * 4),
    Seed: new Float32Array(particleCount),
    GroupMask: new Uint32Array(particleCount),
    Active: new Uint32Array(particleCount),
  };
}
