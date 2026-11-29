import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import type { PuckPageData } from '../types.ts';
import {
  DEFAULT_PAGE_DATA,
  EDITOR_STORAGE_KEYS,
  loadAutoSavePreference,
  loadSavedPageData,
  saveAutoSavePreference,
  savePageData,
} from '../utils/editor-storage.ts';

class LocalStorageMock {
  private store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}

void describe('editor-storage', () => {
  let mockStorage: LocalStorageMock;

  beforeEach(() => {
    mockStorage = new LocalStorageMock();
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: mockStorage,
    };
  });

  afterEach(() => {
    delete (globalThis as unknown as { window?: unknown }).window;
  });

  void describe('loadSavedPageData', () => {
    void it('returns DEFAULT_PAGE_DATA when storage is empty', () => {
      const data = loadSavedPageData();
      assert.deepStrictEqual(data, DEFAULT_PAGE_DATA);
    });

    void it('returns parsed valid page data from localStorage', () => {
      const customData: PuckPageData = {
        root: { props: { title: 'Custom Law Firm Page' } },
        content: [],
      };
      mockStorage.setItem(EDITOR_STORAGE_KEYS.PAGE_DATA, JSON.stringify(customData));

      const loaded = loadSavedPageData();
      assert.strictEqual(loaded.root.props?.title, 'Custom Law Firm Page');
    });

    void it('safely falls back to DEFAULT_PAGE_DATA on invalid JSON', () => {
      mockStorage.setItem(EDITOR_STORAGE_KEYS.PAGE_DATA, 'not-valid-json{{{');
      const loaded = loadSavedPageData();
      assert.deepStrictEqual(loaded, DEFAULT_PAGE_DATA);
    });

    void it('safely falls back to DEFAULT_PAGE_DATA on malformed object structure', () => {
      mockStorage.setItem(EDITOR_STORAGE_KEYS.PAGE_DATA, JSON.stringify({ wrong: true }));
      const loaded = loadSavedPageData();
      assert.deepStrictEqual(loaded, DEFAULT_PAGE_DATA);
    });
  });

  void describe('savePageData', () => {
    void it('serializes and saves page data to localStorage', () => {
      const pageToSave: PuckPageData = {
        root: { props: { title: 'Saved Title' } },
        content: [],
      };
      savePageData(pageToSave);

      const raw = mockStorage.getItem(EDITOR_STORAGE_KEYS.PAGE_DATA);
      assert.ok(raw);
      const parsed = JSON.parse(raw) as PuckPageData;
      assert.strictEqual(parsed.root.props?.title, 'Saved Title');
    });
  });

  void describe('loadAutoSavePreference and saveAutoSavePreference', () => {
    void it('defaults to true if not set', () => {
      assert.strictEqual(loadAutoSavePreference(), true);
      assert.strictEqual(loadAutoSavePreference(false), false);
    });

    void it('loads true or false correctly from storage', () => {
      saveAutoSavePreference(false);
      assert.strictEqual(loadAutoSavePreference(), false);

      saveAutoSavePreference(true);
      assert.strictEqual(loadAutoSavePreference(), true);
    });
  });
});
