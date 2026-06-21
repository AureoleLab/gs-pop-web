import { describe, expect, it } from 'vitest';
import {
  createDefaultModelTransform,
  createDefaultSceneCollection,
  isSceneObjectVisible,
  selectSceneObject,
  updateSceneObjectVisibility,
  updateTransformVector,
} from '@/scene/sceneControls';

describe('sceneControls', () => {
  it('updates and resets model transform state without mutating source values', () => {
    const transform = createDefaultModelTransform();
    const moved = updateTransformVector(transform, 'position', 'z', -2);
    const rotated = updateTransformVector(moved, 'rotationDegrees', 'y', 45);

    expect(transform.position.z).toBe(0);
    expect(moved.position.z).toBe(-2);
    expect(rotated.rotationDegrees.y).toBe(45);
    expect(createDefaultModelTransform()).toMatchObject({
      position: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      uniformScale: 1,
    });
  });

  it('creates a Blender-like scene collection with selectable visibility entries', () => {
    const collection = createDefaultSceneCollection();

    expect(collection.objects.map((object) => object.id)).toEqual([
      'spark-splat',
      'particle-cloud',
      'grid',
      'placeholder',
      'force-field',
      'camera',
    ]);

    const hiddenGrid = updateSceneObjectVisibility(collection, 'grid', false);
    const selectedGrid = selectSceneObject(hiddenGrid, 'grid');

    expect(isSceneObjectVisible(hiddenGrid, 'grid')).toBe(false);
    expect(selectedGrid.selectedObjectId).toBe('grid');
  });
});
