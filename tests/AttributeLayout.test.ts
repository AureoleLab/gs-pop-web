import { describe, expect, it } from 'vitest';
import { AttributeLayout } from '@/pop/attributes/AttributeLayout';
import { AttributeRegistry } from '@/pop/attributes/AttributeRegistry';
import { createDefaultAttributeRegistry, defaultAttributes } from '@/pop/attributes/defaultAttributes';
import { indexToUv } from '@/pop/bridge/BaseSplatTable';

describe('AttributeLayout', () => {
  it('computes stable offsets and stride for default attributes', () => {
    const layout = new AttributeLayout(defaultAttributes);

    expect(layout.get('P0')).toMatchObject({ offset: 0, components: 3 });
    expect(layout.get('P')).toMatchObject({ offset: 3, components: 3 });
    expect(layout.get('Color')).toMatchObject({ offset: 19, components: 4 });
    expect(layout.stride).toBe(26);
    expect(layout.componentCount).toBe(26);
    expect(layout.get('P')?.gpuPackingHint).toBe('state0.positionAge');
  });

  it('prevents duplicate registry entries', () => {
    const registry = new AttributeRegistry();
    registry.register(defaultAttributes[0]);

    expect(() => registry.register(defaultAttributes[0])).toThrow(/already registered/);
  });

  it('registers the default POP attributes', () => {
    const registry = createDefaultAttributeRegistry();

    expect(registry.has('P0')).toBe(true);
    expect(registry.has('Active')).toBe(true);
    expect(registry.list()).toHaveLength(defaultAttributes.length);
    expect(registry.toLayout().has('Vel')).toBe(true);
  });

  it('maps particle indices to texture coordinates', () => {
    expect(indexToUv(5, 4, 4)).toEqual({
      x: 1,
      y: 1,
      u: 0.375,
      v: 0.375,
    });
  });
});
