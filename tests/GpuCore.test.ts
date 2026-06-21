import { describe, expect, it } from 'vitest';
import { PingPongTarget } from '@/pop/gpu/PingPongTarget';
import { validateShaderSource } from '@/pop/gpu/ShaderCompiler';
import {
  createPopLabParticleSource,
  createProceduralParticleSource,
} from '@/pop/gpu/createProceduralParticleSource';
import {
  createParticleStateTextureLayout,
  estimateParticleStateMemoryBytes,
} from '@/pop/gpu/StateTextures';
import { textureSizeForParticleCount } from '@/pop/bridge/SplatToParticleMapper';

describe('GPU core helpers', () => {
  it('swaps ping-pong targets', () => {
    const disposed: string[] = [];
    const pingPong = new PingPongTarget(
      { id: 'a', dispose: () => disposed.push('a') },
      { id: 'b', dispose: () => disposed.push('b') },
    );

    pingPong.swap();

    expect(pingPong.read.id).toBe('b');
    expect(pingPong.write.id).toBe('a');

    pingPong.dispose();
    expect(disposed).toEqual(['b', 'a']);
  });

  it('validates shader source before material creation', () => {
    expect(() => validateShaderSource('void main() {}', 'fragment')).not.toThrow();
    expect(() => validateShaderSource('precision highp float;', 'fragment')).toThrow(/missing void main/);
  });

  it('creates procedural particle source data without per-frame state', () => {
    const source = createProceduralParticleSource(16);

    expect(source.particleCount).toBe(16);
    expect(source.textureLayout.width).toBe(4);
    expect(source.textureLayout.height).toBe(4);
    expect(source.attributes.P.length).toBe(48);
  });

  it('creates POP Lab source shapes with long-lived rest-position particles', () => {
    const ring = createPopLabParticleSource({ type: 'ring', count: 128 });
    const grid = createPopLabParticleSource({ type: 'grid', count: 121 });

    expect(ring.particleCount).toBe(128);
    expect(ring.attributes.P0).toEqual(ring.attributes.P);
    expect(ring.attributes.Life[0]).toBeGreaterThan(60);
    expect(ring.bounds.diagonal).toBeGreaterThan(1);
    expect(grid.bounds.size[1]).toBe(0);
    expect(grid.bounds.size[0]).toBeGreaterThan(2);
    expect(grid.bounds.size[2]).toBeGreaterThan(2);
  });

  it('estimates controller layout memory from particle texture capacity', () => {
    const textureSize = textureSizeForParticleCount(16);
    const layout = createParticleStateTextureLayout(16, textureSize);

    expect(estimateParticleStateMemoryBytes(layout)).toBe(16 * 5 * 4 * 4 * 2);
  });
});
