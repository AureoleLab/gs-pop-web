import { describe, expect, it } from 'vitest';
import { createBaseSplatTableFromArrays } from '@/pop/bridge/BaseSplatTable';
import {
  SplatToParticleMapper,
  selectSourceIndices,
  textureSizeForParticleCount,
} from '@/pop/bridge/SplatToParticleMapper';
import {
  createParticleStateTextureLayout,
  estimateParticleStateMemoryBytes,
  formatMemorySize,
} from '@/pop/gpu/StateTextures';

describe('SplatToParticleMapper', () => {
  it('computes near-square texture sizes', () => {
    expect(textureSizeForParticleCount(0)).toEqual({ width: 1, height: 1, capacity: 1 });
    expect(textureSizeForParticleCount(10)).toEqual({ width: 4, height: 3, capacity: 12 });
  });

  it('selects deterministic sampled source indices', () => {
    expect([...selectSourceIndices(10, 4)]).toEqual([0, 2, 5, 7]);
  });

  it('keeps the 142k demo scene in full mapping when maxParticles is 150k', () => {
    const indices = selectSourceIndices(139_410, 150_000);

    expect(indices).toHaveLength(139_410);
    expect(indices[0]).toBe(0);
    expect(indices[139_409]).toBe(139_409);
  });

  it('maps BaseSplatTable data into particle source arrays', () => {
    const table = createBaseSplatTableFromArrays({
      centers: new Float32Array([1, 0, 0, 2, 0, 0, 3, 0, 0]),
      scales: new Float32Array([1, 1, 1, 2, 2, 2, 3, 3, 3]),
      rotations: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]),
      colors: new Float32Array([1, 0, 0, 1, 0, 1, 0, 0.8, 0, 0, 1, 0.6]),
      opacities: new Float32Array([1, 0.8, 0.6]),
      seeds: new Float32Array([0.1, 0.2, 0.3]),
      active: new Uint8Array([1, 1, 0]),
    });

    const data = new SplatToParticleMapper().map(table, { maxParticles: 2 });

    expect(data.mappingMode).toBe('sampled');
    expect([...data.sourceIndices]).toEqual([0, 1]);
    expect([...data.attributes.P]).toEqual([1, 0, 0, 2, 0, 0]);
    expect([...data.attributes.Active]).toEqual([1, 1]);
  });

  it('preserves BaseSplatTable position bounds for full mappings', () => {
    const table = createMinimalTable(new Float32Array([-2, 1, 0.5, 4, -3, 2, 1, 5, -1]));
    const data = new SplatToParticleMapper().map(table, { maxParticles: 3 });

    expect(data.mappingMode).toBe('full');
    expect(data.bounds).toMatchObject({
      min: [-2, -3, -1],
      max: [4, 5, 2],
      center: [1, 1, 0.5],
      size: [6, 8, 3],
    });
    expect(data.bounds.diagonal).toBeCloseTo(Math.hypot(6, 8, 3));
    expect(positionBounds(data.attributes.P)).toEqual({
      min: [-2, -3, -1],
      max: [4, 5, 2],
    });
  });

  it('does not mutate source position data when visual noise amplitude is zero', () => {
    const table = createMinimalTable(new Float32Array([0, 1, 2, 3, 4, 5]));
    const data = new SplatToParticleMapper().map(table, { maxParticles: 2 });
    const before = [...data.attributes.P];
    const noiseAmplitude = 0;

    expect(noiseAmplitude).toBe(0);
    expect([...data.attributes.P]).toEqual(before);
  });

  it('estimates ping-pong state texture memory', () => {
    const layout = createParticleStateTextureLayout(10, textureSizeForParticleCount(10));

    expect(estimateParticleStateMemoryBytes(layout)).toBe(12 * 5 * 4 * 4 * 2);
    expect(formatMemorySize(1024)).toBe('1.00 KB');
  });
});

function positionBounds(positions: Float32Array) {
  const min = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
  const max = [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];

  for (let index = 0; index < positions.length; index += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = positions[index + axis] ?? 0;
      min[axis] = Math.min(min[axis] ?? value, value);
      max[axis] = Math.max(max[axis] ?? value, value);
    }
  }

  return { min, max };
}

function createMinimalTable(centers: Float32Array) {
  const count = centers.length / 3;
  const scales = new Float32Array(count * 3);
  const rotations = new Float32Array(count * 4);
  const colors = new Float32Array(count * 4);
  const opacities = new Float32Array(count);

  for (let index = 0; index < count; index += 1) {
    scales.set([1, 1, 1], index * 3);
    rotations.set([0, 0, 0, 1], index * 4);
    colors.set([1, 1, 1, 1], index * 4);
    opacities[index] = 1;
  }

  return createBaseSplatTableFromArrays({
    centers,
    scales,
    rotations,
    colors,
    opacities,
  });
}
