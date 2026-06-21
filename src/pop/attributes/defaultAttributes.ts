import type { AttributeDefinition } from '@/pop/attributes/AttributeLayout';
import { AttributeRegistry } from '@/pop/attributes/AttributeRegistry';

export const defaultAttributes: readonly AttributeDefinition[] = [
  { name: 'P0', components: 3, type: 'float32', semantic: 'position', gpuPackingHint: 'base' },
  { name: 'P', components: 3, type: 'float32', semantic: 'position', gpuPackingHint: 'state0.positionAge' },
  { name: 'Vel', components: 3, type: 'float32', semantic: 'velocity', gpuPackingHint: 'state1.velocityLife' },
  { name: 'Force', components: 3, type: 'float32', semantic: 'force', gpuPackingHint: 'state2.forceMass' },
  { name: 'Age', components: 1, type: 'float32', semantic: 'scalar', gpuPackingHint: 'state0.positionAge' },
  { name: 'Life', components: 1, type: 'float32', semantic: 'scalar', gpuPackingHint: 'state1.velocityLife' },
  { name: 'Mass', components: 1, type: 'float32', semantic: 'scalar', gpuPackingHint: 'state2.forceMass' },
  { name: 'Drag', components: 1, type: 'float32', semantic: 'scalar', gpuPackingHint: 'none' },
  { name: 'Scale', components: 3, type: 'float32', semantic: 'scalar', gpuPackingHint: 'base' },
  { name: 'Color', components: 4, type: 'float32', semantic: 'color', gpuPackingHint: 'state3.colorAlpha' },
  { name: 'Seed', components: 1, type: 'float32', semantic: 'scalar', gpuPackingHint: 'state4.metadata' },
  { name: 'GroupMask', components: 1, type: 'uint32', semantic: 'mask', gpuPackingHint: 'state4.metadata' },
  { name: 'Active', components: 1, type: 'uint32', semantic: 'mask', gpuPackingHint: 'state4.metadata' },
];

export function createDefaultAttributeRegistry() {
  const registry = new AttributeRegistry();

  for (const attribute of defaultAttributes) {
    registry.register(attribute);
  }

  return registry;
}
