import type { ModelTransformState, Vec3State } from '@/scene/sceneControls';

export type TransformGizmoMode = 'none' | 'translate' | 'rotate' | 'scale';
export type ForceFieldType = 'wind' | 'vortex' | 'turbulence' | 'generic';

export type ForceFieldState = {
  readonly id: 'force-field';
  readonly type: ForceFieldType;
  readonly position: Vec3State;
  readonly rotationDegrees: Vec3State;
  readonly scale: Vec3State;
  readonly radius: number;
  readonly strength: number;
  readonly visible: boolean;
};

export type ViewportEditorState = {
  readonly transformMode: TransformGizmoMode;
  readonly forceHelperVisible: boolean;
  readonly forceField: ForceFieldState;
};

export const VIEWPORT_EDITOR_STORAGE_KEY = 'gs-pop-web.viewportEditor.v1';

export function createDefaultForceField(): ForceFieldState {
  return {
    id: 'force-field',
    type: 'wind',
    position: { x: 1.25, y: 1.1, z: 0 },
    rotationDegrees: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
    radius: 1.35,
    strength: 1,
    visible: true,
  };
}

export function createDefaultViewportEditorState(): ViewportEditorState {
  return {
    transformMode: 'none',
    forceHelperVisible: false,
    forceField: createDefaultForceField(),
  };
}

export function toggleTransformMode(
  currentMode: TransformGizmoMode,
  requestedMode: Exclude<TransformGizmoMode, 'none'>,
): TransformGizmoMode {
  return currentMode === requestedMode ? 'none' : requestedMode;
}

export function transformModeForShortcut(
  currentMode: TransformGizmoMode,
  code: string,
  shiftKey: boolean,
): TransformGizmoMode {
  if (code === 'Escape') {
    return 'none';
  }

  if (!shiftKey) {
    return currentMode;
  }

  if (code === 'KeyP') {
    return toggleTransformMode(currentMode, 'translate');
  }

  if (code === 'KeyR') {
    return toggleTransformMode(currentMode, 'rotate');
  }

  if (code === 'KeyS') {
    return toggleTransformMode(currentMode, 'scale');
  }

  return currentMode;
}

export function updateForceFieldTransformVector(
  forceField: ForceFieldState,
  key: 'position' | 'rotationDegrees' | 'scale',
  axis: keyof Vec3State,
  value: number,
): ForceFieldState {
  return {
    ...forceField,
    [key]: {
      ...forceField[key],
      [axis]: value,
    },
  };
}

export function modelTransformFromForceField(forceField: ForceFieldState): ModelTransformState {
  return {
    position: { ...forceField.position },
    rotationDegrees: { ...forceField.rotationDegrees },
    scale: { ...forceField.scale },
    uniformScale: forceField.radius,
  };
}

export function forceFieldFromModelTransform(
  forceField: ForceFieldState,
  transform: ModelTransformState,
): ForceFieldState {
  return {
    ...forceField,
    position: { ...transform.position },
    rotationDegrees: { ...transform.rotationDegrees },
    scale: { ...transform.scale },
    radius: transform.uniformScale,
  };
}

export function normalizeViewportEditorState(value: unknown): ViewportEditorState {
  if (!isObject(value)) {
    return createDefaultViewportEditorState();
  }

  const defaults = createDefaultViewportEditorState();
  const forceField = isObject(value.forceField) ? value.forceField : {};

  return {
    transformMode: isTransformMode(value.transformMode) ? value.transformMode : defaults.transformMode,
    forceHelperVisible:
      typeof value.forceHelperVisible === 'boolean'
        ? value.forceHelperVisible
        : defaults.forceHelperVisible,
    forceField: {
      ...defaults.forceField,
      ...forceField,
      type: isForceFieldType(forceField.type) ? forceField.type : defaults.forceField.type,
      position: normalizeVec3(forceField.position, defaults.forceField.position),
      rotationDegrees: normalizeVec3(
        forceField.rotationDegrees,
        defaults.forceField.rotationDegrees,
      ),
      scale: normalizeVec3(forceField.scale, defaults.forceField.scale),
      radius: numberOr(forceField.radius, defaults.forceField.radius),
      strength: numberOr(forceField.strength, defaults.forceField.strength),
      visible: typeof forceField.visible === 'boolean' ? forceField.visible : defaults.forceField.visible,
    },
  };
}

export function loadViewportEditorState(storage: Pick<Storage, 'getItem'> = localStorage) {
  try {
    return normalizeViewportEditorState(JSON.parse(storage.getItem(VIEWPORT_EDITOR_STORAGE_KEY) ?? 'null'));
  } catch {
    return createDefaultViewportEditorState();
  }
}

export function saveViewportEditorState(
  state: ViewportEditorState,
  storage: Pick<Storage, 'setItem'> = localStorage,
) {
  storage.setItem(VIEWPORT_EDITOR_STORAGE_KEY, JSON.stringify(normalizeViewportEditorState(state)));
}

function normalizeVec3(value: unknown, fallback: Vec3State): Vec3State {
  if (!isObject(value)) {
    return { ...fallback };
  }

  return {
    x: numberOr(value.x, fallback.x),
    y: numberOr(value.y, fallback.y),
    z: numberOr(value.z, fallback.z),
  };
}

function numberOr(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function isTransformMode(value: unknown): value is TransformGizmoMode {
  return value === 'none' || value === 'translate' || value === 'rotate' || value === 'scale';
}

function isForceFieldType(value: unknown): value is ForceFieldType {
  return value === 'wind' || value === 'vortex' || value === 'turbulence' || value === 'generic';
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
