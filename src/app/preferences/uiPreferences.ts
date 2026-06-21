import { DEFAULT_LOCALE, isLocale, LOCALE_STORAGE_KEY, type Locale } from '@/app/i18n/locales';

export const UI_PREFERENCES_STORAGE_KEY = 'gs-pop-web.uiPreferences.v1';
export const DEFAULT_UI_BACKGROUND = '#000000';

export type UiPreferences = {
  readonly locale: Locale;
  readonly backgroundColor: string;
};

export type UiPreferencesStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function createDefaultUiPreferences(): UiPreferences {
  return {
    locale: DEFAULT_LOCALE,
    backgroundColor: DEFAULT_UI_BACKGROUND,
  };
}

export function normalizeHexColor(value: unknown, fallback = DEFAULT_UI_BACKGROUND) {
  if (typeof value !== 'string') {
    return fallback;
  }

  const trimmed = value.trim();

  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }

  return fallback;
}

export function loadUiPreferences(storage: UiPreferencesStorage = localStorage): UiPreferences {
  const defaults = createDefaultUiPreferences();
  const legacyLocale = storage.getItem(LOCALE_STORAGE_KEY);

  try {
    const raw = storage.getItem(UI_PREFERENCES_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : null;

    return {
      locale: isLocale(parsed?.locale) ? parsed.locale : isLocale(legacyLocale) ? legacyLocale : defaults.locale,
      backgroundColor: normalizeHexColor(parsed?.backgroundColor, defaults.backgroundColor),
    };
  } catch {
    return {
      ...defaults,
      locale: isLocale(legacyLocale) ? legacyLocale : defaults.locale,
    };
  }
}

export function saveUiPreferences(
  preferences: UiPreferences,
  storage: UiPreferencesStorage = localStorage,
) {
  storage.setItem(UI_PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
  storage.setItem(LOCALE_STORAGE_KEY, preferences.locale);
}
