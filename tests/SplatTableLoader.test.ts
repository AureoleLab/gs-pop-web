import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRemoteSplatAsset } from '@/scene/spark/SplatAsset';
import { loadSplatTableFromAsset } from '@/pop/bridge/SplatTableLoader';
import { SplatToParticleMapper } from '@/pop/bridge/SplatToParticleMapper';
import { parsePlySplatTable } from '@/pop/bridge/parsers/PlySplatParser';

describe('SplatTableLoader', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns unsupported for non-PLY formats', async () => {
    const result = await loadSplatTableFromAsset(createRemoteSplatAsset('/demo-splats/demo.spz'));

    expect(result.status).toBe('unsupported');
    expect(result.message).toMatch(/supports .ply only/);
  });

  it('returns parsed-ply for PLY assets instead of falling back to procedural', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => asciiPlyBuffer(['0 0 0', '1 2 3']),
      })),
    );

    const result = await loadSplatTableFromAsset(createRemoteSplatAsset('/demo-splats/test-scene.ply'));

    expect(result.status).toBe('ready');
    if (result.status === 'ready') {
      expect(result.sourceType).toBe('parsed-ply');
      expect(result.table.count).toBe(2);
    }
  });

  it('maps parsed PLY data with maxParticles sampling', () => {
    const rows = Array.from({ length: 10 }, (_, index) => `${index} 0 0`).join('\n');
    const buffer = asciiPlyBuffer(rows.split('\n'));
    const table = parsePlySplatTable(buffer);
    const source = new SplatToParticleMapper().map(table, { maxParticles: 4 });

    expect(table.count).toBe(10);
    expect(source.particleCount).toBe(4);
    expect(source.mappingMode).toBe('sampled');
    expect([...source.sourceIndices]).toEqual([0, 2, 5, 7]);
  });
});

function asciiPlyBuffer(rows: readonly string[]) {
  return new TextEncoder().encode(`ply
format ascii 1.0
element vertex ${rows.length}
property float x
property float y
property float z
end_header
${rows.join('\n')}
`).buffer;
}
