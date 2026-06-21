import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '@/app/store/useAppStore';
import {
  VIEWPORT_EDITOR_STORAGE_KEY,
  createDefaultViewportEditorState,
  loadViewportEditorState,
  normalizeViewportEditorState,
  saveViewportEditorState,
  transformModeForShortcut,
  updateForceFieldTransformVector,
} from '@/interaction/ViewportGizmoState';
import { createScenePreset, migrateScenePreset } from '@/editor/presets/ScenePreset';
import { resetWorkspaceLayout } from '@/app/layout/workspaceLayout';

describe('ViewportGizmoState', () => {
  beforeEach(() => {
    localStorage.clear();
    useAppStore.setState({
      viewportEditor: createDefaultViewportEditorState(),
    });
  });

  it('toggles transform modes from shortcuts', () => {
    expect(transformModeForShortcut('none', 'KeyP', true)).toBe('translate');
    expect(transformModeForShortcut('translate', 'KeyP', true)).toBe('none');
    expect(transformModeForShortcut('translate', 'KeyR', true)).toBe('rotate');
    expect(transformModeForShortcut('rotate', 'KeyS', true)).toBe('scale');
    expect(transformModeForShortcut('scale', 'Escape', false)).toBe('none');
    expect(transformModeForShortcut('scale', 'KeyP', false)).toBe('scale');
  });

  it('toggles force helper visibility in the store', () => {
    const store = useAppStore.getState();

    store.toggleForceHelperVisible();
    expect(useAppStore.getState().viewportEditor.forceHelperVisible).toBe(true);
    expect(
      useAppStore
        .getState()
        .sceneCollection.objects.find((object) => object.id === 'force-field')?.visible,
    ).toBe(true);

    useAppStore.getState().toggleForceHelperVisible();
    expect(useAppStore.getState().viewportEditor.forceHelperVisible).toBe(false);
  });

  it('updates force field transform vectors', () => {
    const forceField = updateForceFieldTransformVector(
      createDefaultViewportEditorState().forceField,
      'position',
      'x',
      2.5,
    );

    expect(forceField.position.x).toBe(2.5);
    expect(forceField.position.y).toBe(1.1);
  });

  it('persists viewport editor state in localStorage', () => {
    const state = {
      ...createDefaultViewportEditorState(),
      transformMode: 'rotate' as const,
      forceHelperVisible: true,
    };

    saveViewportEditorState(state);

    expect(localStorage.getItem(VIEWPORT_EDITOR_STORAGE_KEY)).toContain('"rotate"');
    expect(loadViewportEditorState()).toMatchObject({
      transformMode: 'rotate',
      forceHelperVisible: true,
    });
  });

  it('normalizes missing preset fields safely', () => {
    const normalized = normalizeViewportEditorState({
      transformMode: 'scale',
      forceField: {
        radius: 3,
      },
    });

    expect(normalized.transformMode).toBe('scale');
    expect(normalized.forceField.radius).toBe(3);
    expect(normalized.forceField.type).toBe('wind');
  });

  it('serializes viewport editor data in scene presets', () => {
    const viewportEditor = {
      ...createDefaultViewportEditorState(),
      transformMode: 'translate' as const,
      forceHelperVisible: true,
    };
    const preset = createScenePreset({
      name: 'Gizmo scene',
      type: 'full',
      viewportEditor,
    });

    expect(migrateScenePreset(JSON.parse(JSON.stringify(preset))).viewportEditor).toMatchObject({
      transformMode: 'translate',
      forceHelperVisible: true,
    });
  });

  it('keeps layout reset independent from viewport editor state', () => {
    const layout = resetWorkspaceLayout();

    expect(layout.maximizedPanel).toBeNull();
    expect(createDefaultViewportEditorState().transformMode).toBe('none');
  });
});
