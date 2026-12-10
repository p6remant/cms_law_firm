import type { PuckPageData } from '@/features/editor/types';

export const EDITOR_STORAGE_KEYS = {
  PAGE_DATA: 'cms_puck_page_data',
  AUTO_SAVE: 'cms_puck_auto_save',
} as const;

export const DEFAULT_PAGE_DATA: PuckPageData = {
  root: {
    props: {
      title: '',
      contentWidth: 'full',
    },
  },
  content: [],
};

export function loadSavedPageData(): PuckPageData {
  if (typeof window === 'undefined') {
    return DEFAULT_PAGE_DATA;
  }

  try {
    const raw = window.localStorage.getItem(EDITOR_STORAGE_KEYS.PAGE_DATA);
    if (!raw) {
      return DEFAULT_PAGE_DATA;
    }

    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && 'root' in parsed && 'content' in parsed) {
      return parsed as PuckPageData;
    }
  } catch (err) {
    console.error('Failed to parse saved page data from localStorage:', err);
  }

  return DEFAULT_PAGE_DATA;
}

export function savePageData(data: PuckPageData): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(EDITOR_STORAGE_KEYS.PAGE_DATA, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save page data to localStorage:', err);
  }
}

export function loadAutoSavePreference(defaultValue = true): boolean {
  if (typeof window === 'undefined') {
    return defaultValue;
  }

  try {
    const stored = window.localStorage.getItem(EDITOR_STORAGE_KEYS.AUTO_SAVE);
    if (stored === null) {
      return defaultValue;
    }
    return stored === 'true';
  } catch {
    return defaultValue;
  }
}

export function saveAutoSavePreference(enabled: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(EDITOR_STORAGE_KEYS.AUTO_SAVE, String(enabled));
  } catch (err) {
    console.error('Failed to save auto-save preference:', err);
  }
}
