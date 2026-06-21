import * as THREE from 'three';
import { PingPongTarget } from '@/pop/gpu/PingPongTarget';
import type { ParticleSourceData } from '@/pop/bridge/SplatToParticleMapper';

export type StateTextureName = 'positionAge' | 'velocityLife' | 'forceMass' | 'colorAlpha' | 'metadata';

export type StateTextures = {
  readonly width: number;
  readonly height: number;
  readonly names: readonly StateTextureName[];
};

export type ParticleStateRenderTargets = Record<StateTextureName, PingPongTarget<THREE.WebGLRenderTarget>>;

export type ParticleStateTextures = StateTextures & {
  readonly layout: ParticleStateTextureLayout;
  readonly targets: ParticleStateRenderTargets;
  readonly initialDataTextures: Record<StateTextureName, THREE.DataTexture>;
  swapAll(): void;
  dispose(): void;
};

export type ParticleStateTextureChannel = {
  readonly texture: StateTextureName;
  readonly components: readonly string[];
  readonly arrayType: 'float32' | 'uint32';
};

export type ParticleStateTextureLayout = {
  readonly particleCount: number;
  readonly width: number;
  readonly height: number;
  readonly capacity: number;
  readonly channels: readonly ParticleStateTextureChannel[];
  readonly bytesPerParticle: number;
};

export type TextureSizeLike = {
  readonly width: number;
  readonly height: number;
  readonly capacity: number;
};

export const PARTICLE_STATE_TEXTURE_CHANNELS: readonly ParticleStateTextureChannel[] = [
  { texture: 'positionAge', components: ['position.x', 'position.y', 'position.z', 'age'], arrayType: 'float32' },
  { texture: 'velocityLife', components: ['velocity.x', 'velocity.y', 'velocity.z', 'life'], arrayType: 'float32' },
  { texture: 'forceMass', components: ['force.x', 'force.y', 'force.z', 'mass'], arrayType: 'float32' },
  { texture: 'colorAlpha', components: ['color.r', 'color.g', 'color.b', 'alpha'], arrayType: 'float32' },
  { texture: 'metadata', components: ['seed', 'groupMask', 'active', 'custom'], arrayType: 'float32' },
];

export function createParticleStateTextureLayout(
  particleCount: number,
  textureSize: TextureSizeLike,
): ParticleStateTextureLayout {
  return {
    particleCount,
    width: textureSize.width,
    height: textureSize.height,
    capacity: textureSize.capacity,
    channels: PARTICLE_STATE_TEXTURE_CHANNELS,
    bytesPerParticle: PARTICLE_STATE_TEXTURE_CHANNELS.length * 4 * 4,
  };
}

export function estimateParticleStateMemoryBytes(layout: ParticleStateTextureLayout) {
  return layout.capacity * layout.bytesPerParticle * 2;
}

export function formatMemorySize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const units = ['KB', 'MB', 'GB'] as const;
  let value = bytes / 1024;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(value >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}

export function createParticleStateTextures(source: ParticleSourceData): ParticleStateTextures {
  const { textureLayout } = source;
  const targets = Object.fromEntries(
    PARTICLE_STATE_TEXTURE_CHANNELS.map((channel) => [
      channel.texture,
      new PingPongTarget(
        createStateRenderTarget(textureLayout.width, textureLayout.height, `${channel.texture}-read`),
        createStateRenderTarget(textureLayout.width, textureLayout.height, `${channel.texture}-write`),
      ),
    ]),
  ) as ParticleStateRenderTargets;
  const initialDataTextures = createInitialStateDataTextures(source);

  return {
    width: textureLayout.width,
    height: textureLayout.height,
    names: PARTICLE_STATE_TEXTURE_CHANNELS.map((channel) => channel.texture),
    layout: textureLayout,
    targets,
    initialDataTextures,
    swapAll: () => {
      for (const target of Object.values(targets)) {
        target.swap();
      }
    },
    dispose: () => {
      for (const target of Object.values(targets)) {
        target.dispose();
      }

      for (const texture of Object.values(initialDataTextures)) {
        texture.dispose();
      }
    },
  };
}

export function createStateRenderTarget(width: number, height: number, name: string) {
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.FloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
    stencilBuffer: false,
  });
  target.texture.name = name;
  target.texture.generateMipmaps = false;
  return target;
}

function createInitialStateDataTextures(source: ParticleSourceData) {
  return {
    positionAge: createDataTexture(source, packPositionAge),
    velocityLife: createDataTexture(source, packVelocityLife),
    forceMass: createDataTexture(source, packForceMass),
    colorAlpha: createDataTexture(source, packColorAlpha),
    metadata: createDataTexture(source, packMetadata),
  };
}

function createDataTexture(
  source: ParticleSourceData,
  pack: (source: ParticleSourceData, particleIndex: number, out: Float32Array, offset: number) => void,
) {
  const { width, height, capacity } = source.textureLayout;
  const data = new Float32Array(capacity * 4);

  for (let index = 0; index < source.particleCount; index += 1) {
    pack(source, index, data, index * 4);
  }

  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

function packPositionAge(source: ParticleSourceData, particleIndex: number, out: Float32Array, offset: number) {
  const vec3Offset = particleIndex * 3;
  out[offset] = source.attributes.P[vec3Offset];
  out[offset + 1] = source.attributes.P[vec3Offset + 1];
  out[offset + 2] = source.attributes.P[vec3Offset + 2];
  out[offset + 3] = source.attributes.Age[particleIndex];
}

function packVelocityLife(source: ParticleSourceData, particleIndex: number, out: Float32Array, offset: number) {
  const vec3Offset = particleIndex * 3;
  out[offset] = source.attributes.Vel[vec3Offset];
  out[offset + 1] = source.attributes.Vel[vec3Offset + 1];
  out[offset + 2] = source.attributes.Vel[vec3Offset + 2];
  out[offset + 3] = source.attributes.Life[particleIndex];
}

function packForceMass(source: ParticleSourceData, particleIndex: number, out: Float32Array, offset: number) {
  const vec3Offset = particleIndex * 3;
  out[offset] = source.attributes.Force[vec3Offset];
  out[offset + 1] = source.attributes.Force[vec3Offset + 1];
  out[offset + 2] = source.attributes.Force[vec3Offset + 2];
  out[offset + 3] = source.attributes.Mass[particleIndex];
}

function packColorAlpha(source: ParticleSourceData, particleIndex: number, out: Float32Array, offset: number) {
  const vec4Offset = particleIndex * 4;
  out[offset] = source.attributes.Color[vec4Offset];
  out[offset + 1] = source.attributes.Color[vec4Offset + 1];
  out[offset + 2] = source.attributes.Color[vec4Offset + 2];
  out[offset + 3] = source.attributes.Color[vec4Offset + 3];
}

function packMetadata(source: ParticleSourceData, particleIndex: number, out: Float32Array, offset: number) {
  out[offset] = source.attributes.Seed[particleIndex];
  out[offset + 1] = source.attributes.GroupMask[particleIndex];
  out[offset + 2] = source.attributes.Active[particleIndex];
  out[offset + 3] = source.sourceIndices[particleIndex];
}
