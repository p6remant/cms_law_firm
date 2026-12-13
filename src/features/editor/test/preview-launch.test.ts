import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PREVIEW_LOADING_HTML,
  launchPreview,
  writePreviewLoadingShell,
  type OpenPreviewWindowFn,
  type PreviewWindowLike,
} from '@/features/editor/utils/preview-launch';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const puckEditorPath = resolve(cmsRootDir, 'src/features/editor/components/PuckEditor.tsx');

interface MockPreviewWindowResult {
  previewWindow: PreviewWindowLike;
  events: string[];
  getWrittenHtml: () => string;
  wasClosed: () => boolean;
}

function createMockPreviewWindow(): MockPreviewWindowResult {
  const events: string[] = [];
  let writtenHtml = '';
  let closed = false;
  let openerValue: unknown = { mockParent: true };
  let hrefValue = 'about:blank';

  const previewWindow: PreviewWindowLike = {
    get opener() {
      return openerValue;
    },
    set opener(value: unknown) {
      openerValue = value;
      events.push(`opener=${String(value)}`);
    },
    document: {
      open: () => {
        events.push('doc.open');
      },
      write: (html: string) => {
        writtenHtml += html;
        events.push('doc.write');
      },
      close: () => {
        events.push('doc.close');
      },
    },
    location: {
      get href() {
        return hrefValue;
      },
      set href(nextHref: string) {
        hrefValue = nextHref;
        events.push(`location.href=${nextHref}`);
      },
    },
    close: () => {
      closed = true;
      events.push('window.close');
    },
  };

  return {
    previewWindow,
    events,
    getWrittenHtml: () => writtenHtml,
    wasClosed: () => closed,
  };
}

void describe('launchPreview', () => {
  void it('opens previewHref directly with noopener,noreferrer and skips save when saveStatus is saved', async () => {
    const openCalls: Array<{ url: string; target: string; features?: string }> = [];
    let saveCalled = false;

    const openWindow: OpenPreviewWindowFn = (url, target, features) => {
      openCalls.push({ url, target, features });
      return createMockPreviewWindow().previewWindow;
    };

    const result = await launchPreview({
      previewHref: '/preview/site-123',
      saveStatus: 'saved',
      save: () => {
        saveCalled = true;
        return Promise.resolve(true);
      },
      openWindow,
    });

    assert.equal(result, 'opened-direct');
    assert.equal(saveCalled, false);
    assert.deepEqual(openCalls, [
      {
        url: '/preview/site-123',
        target: '_blank',
        features: 'noopener,noreferrer',
      },
    ]);
  });

  for (const status of ['unsaved', 'saving'] as const) {
    void it(`renders loading shell synchronously, awaits save, and navigates on success when saveStatus is ${status}`, async () => {
      const mock = createMockPreviewWindow();
      const openCalls: Array<{ url: string; target: string; features?: string }> = [];
      let resolveSave!: (value: boolean) => void;
      const savePromise = new Promise<boolean>((resolve) => {
        resolveSave = resolve;
      });

      const openWindow: OpenPreviewWindowFn = (url, target, features) => {
        openCalls.push({ url, target, features });
        return mock.previewWindow;
      };

      const launchPromise = launchPreview({
        previewHref: '/preview/site-456',
        saveStatus: status,
        save: () => savePromise,
        openWindow,
      });

      assert.deepEqual(openCalls, [{ url: '', target: '_blank', features: undefined }]);
      assert.equal(mock.previewWindow.opener, null);
      assert.ok(mock.getWrittenHtml().includes('Preparing preview...'));
      assert.equal(mock.getWrittenHtml(), PREVIEW_LOADING_HTML);
      assert.deepEqual(mock.events, ['opener=null', 'doc.open', 'doc.write', 'doc.close']);

      resolveSave(true);
      const result = await launchPromise;

      assert.equal(result, 'saved-and-navigated');
      assert.equal(mock.previewWindow.location.href, '/preview/site-456');
      assert.equal(mock.wasClosed(), false);
    });
  }

  void it('closes the preview window and returns save-failed when save resolves false', async () => {
    const mock = createMockPreviewWindow();

    const result = await launchPreview({
      previewHref: '/preview/site-789',
      saveStatus: 'unsaved',
      save: () => Promise.resolve(false),
      openWindow: () => mock.previewWindow,
    });

    assert.equal(result, 'save-failed');
    assert.equal(mock.wasClosed(), true);
    assert.equal(mock.previewWindow.location.href, 'about:blank');
  });

  void it('falls back to opening previewHref after save succeeds if initial blank popup was blocked', async () => {
    const openCalls: Array<{ url: string; target: string; features?: string }> = [];
    let callCount = 0;

    const openWindow: OpenPreviewWindowFn = (url, target, features) => {
      openCalls.push({ url, target, features });
      callCount += 1;
      if (callCount === 1) {
        return null;
      }
      return createMockPreviewWindow().previewWindow;
    };

    const result = await launchPreview({
      previewHref: '/preview/site-fallback',
      saveStatus: 'unsaved',
      save: () => Promise.resolve(true),
      openWindow,
    });

    assert.equal(result, 'saved-and-navigated');
    assert.deepEqual(openCalls, [
      { url: '', target: '_blank', features: undefined },
      { url: '/preview/site-fallback', target: '_blank', features: 'noopener,noreferrer' },
    ]);
  });

  void it('handles null previewWindow.document cleanly and still saves and navigates', async () => {
    let hrefValue = 'about:blank';
    const previewWindow: PreviewWindowLike = {
      opener: { mockParent: true },
      document: null,
      location: {
        get href() {
          return hrefValue;
        },
        set href(nextHref: string) {
          hrefValue = nextHref;
        },
      },
      close: () => {},
    };

    assert.doesNotThrow(() => {
      writePreviewLoadingShell(previewWindow);
    });

    let saveCalled = false;
    const result = await launchPreview({
      previewHref: '/preview/site-null-doc',
      saveStatus: 'unsaved',
      save: () => {
        saveCalled = true;
        return Promise.resolve(true);
      },
      openWindow: () => previewWindow,
    });

    assert.equal(saveCalled, true);
    assert.equal(result, 'saved-and-navigated');
    assert.equal(previewWindow.opener, null);
    assert.equal(previewWindow.location.href, '/preview/site-null-doc');
  });

  void it('catches errors when previewWindow.document.open() or write() throws and still saves and navigates', async () => {
    let hrefValue = 'about:blank';
    const previewWindow: PreviewWindowLike = {
      opener: { mockParent: true },
      document: {
        open: () => {
          throw new Error('Blocked a frame with origin');
        },
        write: () => {
          throw new Error('Blocked a frame with origin');
        },
      },
      location: {
        get href() {
          return hrefValue;
        },
        set href(nextHref: string) {
          hrefValue = nextHref;
        },
      },
      close: () => {},
    };

    assert.doesNotThrow(() => {
      writePreviewLoadingShell(previewWindow);
    });

    let saveCalled = false;
    const result = await launchPreview({
      previewHref: '/preview/site-throwing-doc',
      saveStatus: 'unsaved',
      save: () => {
        saveCalled = true;
        return Promise.resolve(true);
      },
      openWindow: () => previewWindow,
    });

    assert.equal(saveCalled, true);
    assert.equal(result, 'saved-and-navigated');
    assert.equal(previewWindow.opener, null);
    assert.equal(previewWindow.location.href, '/preview/site-throwing-doc');
  });
});

void describe('PuckEditor preview wiring', () => {
  void it('tracks saveStatusRef synchronously and delegates handlePreview to launchPreview', () => {
    const source = readFileSync(puckEditorPath, 'utf8');

    assert.ok(
      /const\s+saveStatusRef\s*=\s*useRef<SaveStatus>\('saved'\)/.test(source),
      'Expected saveStatusRef declaration in PuckEditor.tsx'
    );
    assert.ok(
      /saveStatusRef\.current\s*=\s*'unsaved'/.test(source),
      'Expected saveStatusRef.current to be updated synchronously to unsaved'
    );
    assert.ok(
      /saveStatusRef\.current\s*=\s*'saving'/.test(source),
      'Expected saveStatusRef.current to be updated synchronously to saving'
    );
    assert.ok(
      /saveStatusRef\.current\s*=\s*'saved'/.test(source),
      'Expected saveStatusRef.current to be updated synchronously to saved'
    );

    const previewMatch = source.match(
      /const\s+handlePreview\s*=\s*useCallback\(async\s*\(\)\s*=>\s*\{[\s\S]*?\},\s*\[[\s\S]*?\]\);/
    );
    assert.ok(previewMatch, 'Expected handlePreview useCallback in PuckEditor.tsx');
    assert.ok(
      previewMatch[0].includes('launchPreview('),
      'Expected handlePreview to delegate to launchPreview'
    );
    assert.ok(
      /saveStatus:\s*saveStatusRef\.current/.test(previewMatch[0]),
      'Expected handlePreview to pass saveStatus: saveStatusRef.current'
    );
  });
});
