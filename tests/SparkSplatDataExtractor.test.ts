import { describe, expect, it } from 'vitest';
import { extractBaseSplatTableFromSpark } from '@/pop/bridge/SparkSplatDataExtractor';

describe('SparkSplatDataExtractor', () => {
  it('returns unsupported when no public Spark splat source is available', () => {
    const result = extractBaseSplatTableFromSpark(null);

    expect(result.supported).toBe(false);
    expect(result.table).toBeNull();
    expect(result.reason).toMatch(/public Spark SplatMesh/);
  });
});
