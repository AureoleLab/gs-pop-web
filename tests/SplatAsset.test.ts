import { describe, expect, it, vi } from 'vitest';
import {
  assertSupportedSplatExtension,
  createRemoteSplatAsset,
  getSplatExtension,
  isSupportedSplatExtension,
} from '@/scene/spark/SplatAsset';

describe('SplatAsset helpers', () => {
  it('accepts the Phase 1 supported splat extensions', () => {
    expect(getSplatExtension('model.spz')).toBe('spz');
    expect(getSplatExtension('scan.PLY?version=1')).toBe('ply');
    expect(getSplatExtension('cloud.splat')).toBe('splat');
    expect(getSplatExtension('scene.ksplat')).toBe('ksplat');
    expect(getSplatExtension('asset.sog')).toBe('sog');
  });

  it('rejects unsupported extensions', () => {
    expect(isSupportedSplatExtension('png')).toBe(false);
    expect(() => assertSupportedSplatExtension('texture.png')).toThrow(/Unsupported splat/);
  });

  it('creates a remote asset with idle status metadata', () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue('00000000-0000-4000-8000-000000000000');
    vi.spyOn(Date, 'now').mockReturnValue(1234);

    expect(createRemoteSplatAsset('/demo-splats/demo.spz')).toMatchObject({
      id: '00000000-0000-4000-8000-000000000000',
      name: 'demo.spz',
      sourceKind: 'remote',
      extension: 'spz',
      status: 'idle',
      error: null,
      createdAt: 1234,
    });

    vi.restoreAllMocks();
  });
});
