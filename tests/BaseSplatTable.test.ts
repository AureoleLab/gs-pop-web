import { describe, expect, it } from 'vitest';
import {
  createBaseSplatTableFromArrays,
  createEmptyBaseSplatTable,
  getSplatAt,
  indexToUv,
  uvToIndex,
  validateBaseSplatTable,
} from '@/pop/bridge/BaseSplatTable';

describe('BaseSplatTable', () => {
  it('creates and validates an empty table', () => {
    const table = createEmptyBaseSplatTable();

    expect(table.count).toBe(0);
    expect(validateBaseSplatTable(table).valid).toBe(true);
  });

  it('creates a typed-array splat table and reads splats by index', () => {
    const table = createBaseSplatTableFromArrays(
      {
        centers: new Float32Array([1, 2, 3, 4, 5, 6]),
        scales: new Float32Array([0.1, 0.2, 0.3, 0.4, 0.5, 0.6]),
        rotations: new Float32Array([0, 0, 0, 1, 0, 0.707, 0, 0.707]),
        colors: new Float32Array([1, 0, 0, 0.5, 0, 1, 0, 0.75]),
        opacities: new Float32Array([0.5, 0.75]),
        seeds: new Float32Array([0.25, 0.5]),
        active: new Uint8Array([1, 0]),
      },
      { kind: 'procedural', name: 'test' },
    );

    expect(table.count).toBe(2);
    expect(getSplatAt(table, 1)).toMatchObject({
      id: 1,
      center: [4, 5, 6],
      opacity: 0.75,
      seed: 0.5,
      active: 0,
    });
  });

  it('round-trips texture uv lookup helpers', () => {
    const uv = indexToUv(7, 4, 4);

    expect(uv).toEqual({ x: 3, y: 1, u: 0.875, v: 0.375 });
    expect(uvToIndex(uv.u, uv.v, 4, 4)).toBe(7);
  });
});
