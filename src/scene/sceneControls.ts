export type Vec3State = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
};

export type ModelTransformState = {
  readonly position: Vec3State;
  readonly rotationDegrees: Vec3State;
  readonly scale: Vec3State;
  readonly uniformScale: number;
};

export type SceneCollectionObjectId =
  | 'spark-splat'
  | 'particle-cloud'
  | 'grid'
  | 'placeholder'
  | 'camera'
  | 'force-field';

export type SceneCollectionObjectType = '3DGS' | 'Points' | 'Helper' | 'Camera' | 'Force Field';

export type SceneCollectionObject = {
  readonly id: SceneCollectionObjectId;
  readonly name: string;
  readonly type: SceneCollectionObjectType;
  readonly visible: boolean;
  readonly selectable: boolean;
};

export type SceneCollectionState = {
  readonly selectedObjectId: SceneCollectionObjectId;
  readonly objects: readonly SceneCollectionObject[];
};

export const DEFAULT_MODEL_TRANSFORM: ModelTransformState = {
  position: { x: 0, y: 0, z: 0 },
  rotationDegrees: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
  uniformScale: 1,
};

export const DEFAULT_SCENE_COLLECTION: SceneCollectionState = {
  selectedObjectId: 'particle-cloud',
  objects: [
    { id: 'spark-splat', name: 'Loaded GS / Spark Splat', type: '3DGS', visible: true, selectable: true },
    { id: 'particle-cloud', name: 'Particle Cloud', type: 'Points', visible: true, selectable: true },
    { id: 'grid', name: 'Grid', type: 'Helper', visible: true, selectable: true },
    { id: 'placeholder', name: 'Axes / Placeholder', type: 'Helper', visible: true, selectable: true },
    { id: 'force-field', name: 'Force Field', type: 'Force Field', visible: true, selectable: true },
    { id: 'camera', name: 'Camera', type: 'Camera', visible: true, selectable: true },
  ],
};

export function createDefaultModelTransform(): ModelTransformState {
  return cloneModelTransform(DEFAULT_MODEL_TRANSFORM);
}

export function createDefaultSceneCollection(): SceneCollectionState {
  return {
    selectedObjectId: DEFAULT_SCENE_COLLECTION.selectedObjectId,
    objects: DEFAULT_SCENE_COLLECTION.objects.map((object) => ({ ...object })),
  };
}

export function cloneModelTransform(transform: ModelTransformState): ModelTransformState {
  return {
    position: { ...transform.position },
    rotationDegrees: { ...transform.rotationDegrees },
    scale: { ...transform.scale },
    uniformScale: transform.uniformScale,
  };
}

export function updateTransformVector(
  transform: ModelTransformState,
  key: 'position' | 'rotationDegrees' | 'scale',
  axis: keyof Vec3State,
  value: number,
): ModelTransformState {
  return {
    ...transform,
    [key]: {
      ...transform[key],
      [axis]: value,
    },
  };
}

export function updateSceneObjectVisibility(
  collection: SceneCollectionState,
  id: SceneCollectionObjectId,
  visible: boolean,
): SceneCollectionState {
  return {
    ...collection,
    objects: collection.objects.map((object) => (object.id === id ? { ...object, visible } : object)),
  };
}

export function selectSceneObject(
  collection: SceneCollectionState,
  id: SceneCollectionObjectId,
): SceneCollectionState {
  return collection.objects.some((object) => object.id === id && object.selectable)
    ? { ...collection, selectedObjectId: id }
    : collection;
}

export function isSceneObjectVisible(
  collection: SceneCollectionState,
  id: SceneCollectionObjectId,
) {
  return collection.objects.find((object) => object.id === id)?.visible ?? true;
}
