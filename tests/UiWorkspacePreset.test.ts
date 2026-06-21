import { describe, expect, it } from 'vitest';
import {
  labelForNodeParam,
  labelForNodeType,
  labelForOption,
  labelForSceneObject,
  labelForSceneObjectType,
  labelForScenePresetType,
} from '@/app/i18n/labels';
import { DEFAULT_LOCALE, translate } from '@/app/i18n/locales';
import {
  DEFAULT_UI_BACKGROUND,
  loadUiPreferences,
  saveUiPreferences,
} from '@/app/preferences/uiPreferences';
import {
  loadWorkspaceLayout,
  resetWorkspaceLayout,
  saveWorkspaceLayout,
} from '@/app/layout/workspaceLayout';
import {
  createScenePreset,
  deleteScenePreset,
  loadScenePresets,
  parseScenePresetJson,
  saveScenePresets,
  serializeScenePreset,
  upsertScenePreset,
} from '@/editor/presets/ScenePreset';

describe('i18n and UI preferences', () => {
  it('defaults to Chinese locale', () => {
    const storage = createMemoryStorage();
    const preferences = loadUiPreferences(storage);

    expect(DEFAULT_LOCALE).toBe('zh');
    expect(preferences.locale).toBe('zh');
    expect(translate(preferences.locale, 'nodeGraph')).toBe('节点编辑区');
  });

  it('persists language switching and background color', () => {
    const storage = createMemoryStorage();

    saveUiPreferences({ locale: 'en', backgroundColor: '#123456' }, storage);

    expect(loadUiPreferences(storage)).toEqual({
      locale: 'en',
      backgroundColor: '#123456',
    });
  });

  it('uses pure black as the default UI background', () => {
    expect(loadUiPreferences(createMemoryStorage()).backgroundColor).toBe(DEFAULT_UI_BACKGROUND);
    expect(DEFAULT_UI_BACKGROUND).toBe('#000000');
  });

  it('translates runtime labels that come from graph and scene state', () => {
    expect(labelForSceneObject('zh', {
      id: 'particle-cloud',
      name: 'Particle Cloud',
      type: 'Points',
      visible: true,
      selectable: true,
    })).toBe('粒子云');
    expect(labelForSceneObjectType('zh', 'Points')).toBe('点云');
    expect(labelForNodeType('zh', 'ProceduralSource')).toBe('程序源');
    expect(labelForNodeParam('zh', 'transitionProgress')).toBe('转换进度');
    expect(labelForOption('zh', 'staticModel')).toBe('静态模型');
    expect(labelForScenePresetType('zh', 'full')).toBe('完整场景预设');
    expect(labelForNodeType('en', 'ProceduralSource')).toBe('Procedural Source');
  });
});

describe('workspace layout state', () => {
  it('resets to the default Blender-like split layout', () => {
    const layout = resetWorkspaceLayout();

    expect(layout.leftWidth).toBeGreaterThan(300);
    expect(layout.inspectorWidth).toBeGreaterThan(300);
    expect(layout.maximizedPanel).toBeNull();
    expect(layout.panels.viewport.collapsed).toBe(false);
  });

  it('loads persisted layout with clamped dimensions', () => {
    const storage = createMemoryStorage();
    saveWorkspaceLayout({ ...resetWorkspaceLayout(), leftWidth: 9999 }, storage);

    expect(loadWorkspaceLayout(storage).leftWidth).toBeLessThanOrEqual(620);
  });
});

describe('scene preset schema', () => {
  it('serializes, migrates, and parses presets with schema version', () => {
    const preset = createScenePreset({
      name: 'UI Black',
      type: 'ui',
      ui: { locale: 'zh', backgroundColor: '#000000' },
    });
    const parsed = parseScenePresetJson(serializeScenePreset(preset));

    expect(preset.schemaVersion).toBe(1);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.preset.ui?.backgroundColor).toBe('#000000');
    }
  });

  it('falls back when old preset fields are missing', () => {
    const parsed = parseScenePresetJson(JSON.stringify({ name: 'Old preset' }));

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.preset.schemaVersion).toBe(1);
      expect(parsed.preset.type).toBe('full');
    }
  });

  it('saves, loads, and deletes presets from localStorage', () => {
    const storage = createMemoryStorage();
    const preset = createScenePreset({ name: 'Full Scene', type: 'full' });
    const saved = upsertScenePreset([], preset);

    saveScenePresets(saved, storage);
    expect(loadScenePresets(storage)).toHaveLength(1);

    saveScenePresets(deleteScenePreset(saved, preset.id), storage);
    expect(loadScenePresets(storage)).toHaveLength(0);
  });
});

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}
