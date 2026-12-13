import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from '../../../lib/api-client.ts';
import type { PuckPageData, Website } from '../types.ts';
import { DEFAULT_PAGE_DATA } from '../utils/editor-storage.ts';
import {
  buildRenamedWebsiteContent,
  formatUpdatedDate,
  getWebsiteTitle,
  normalizeWebsiteContent,
  upsertWebsite,
} from '../utils/website-upsert.ts';

// ---------------------------------------------------------------------------
// Fixtures & Helpers
// ---------------------------------------------------------------------------

const samplePageData: PuckPageData = {
  root: { props: { title: 'Test Law Firm' } },
  content: [],
};

const websiteFixture: Website = {
  id: 'site-42',
  is_deleted: false,
  deleted_at: null,
  created_at: '2026-01-01T00:00:00Z',
  content: samplePageData,
  status: 'draft',
  version: 1,
  updated_at: '2026-01-01T00:00:00Z',
  firm: 'firm-id',
  created_by: 'user-id',
  template: null,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === 'string') {
    return input;
  }
  if (input instanceof URL) {
    return input.toString();
  }
  return input.url;
}

function methodOf(init: RequestInit | undefined): string {
  return init?.method ?? '';
}

function bodyOf(init: RequestInit | undefined): string {
  const b = init?.body;
  return typeof b === 'string' ? b : '';
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

let originalFetch: typeof globalThis.fetch;

void describe('website-upsert', () => {
  beforeEach(() => {
    originalFetch = globalThis.fetch;
    (globalThis as unknown as { document: { cookie: string } }).document = {
      cookie: 'cms_access_token=test-token',
    };
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    delete (globalThis as unknown as { document?: unknown }).document;
  });

  // -------------------------------------------------------------------------
  // upsertWebsite
  // -------------------------------------------------------------------------

  void describe('upsertWebsite', () => {
    void it('sends POST to website collection endpoint when websiteId is null', async () => {
      let capturedUrl = '';
      let capturedMethod = '';
      let capturedBody = '';
      const createdSite: Website = { ...websiteFixture, id: 'created-1' };

      globalThis.fetch = (input, init) => {
        capturedUrl = urlOf(input);
        capturedMethod = methodOf(init);
        capturedBody = bodyOf(init);
        return Promise.resolve(jsonResponse({ data: createdSite }, 201));
      };

      const result = await upsertWebsite(null, {
        content: samplePageData,
        status: 'draft',
      });

      assert.strictEqual(capturedMethod, 'POST');
      assert.ok(
        capturedUrl.endsWith('/api/v1.1/admin_user/website/website/'),
        `Expected collection POST URL, got: ${capturedUrl}`
      );
      assert.ok(capturedBody.includes('Test Law Firm'));
      assert.strictEqual(result.id, 'created-1');
    });

    void it('sends POST when websiteId is undefined, empty, or whitespace', async () => {
      const capturedMethods: string[] = [];
      const capturedUrls: string[] = [];

      globalThis.fetch = (input, init) => {
        capturedUrls.push(urlOf(input));
        capturedMethods.push(methodOf(init));
        return Promise.resolve(jsonResponse({ data: websiteFixture }, 201));
      };

      await upsertWebsite(undefined, { status: 'draft' });
      await upsertWebsite('', { status: 'draft' });
      await upsertWebsite('   ', { status: 'draft' });

      assert.deepStrictEqual(capturedMethods, ['POST', 'POST', 'POST']);
      for (const url of capturedUrls) {
        assert.ok(
          url.endsWith('/api/v1.1/admin_user/website/website/'),
          `Expected collection POST URL, got: ${url}`
        );
      }
    });

    void it('sends PATCH to website detail endpoint when websiteId is non-empty', async () => {
      let capturedUrl = '';
      let capturedMethod = '';
      let capturedBody = '';
      const updatedSite: Website = { ...websiteFixture, status: 'published' };

      globalThis.fetch = (input, init) => {
        capturedUrl = urlOf(input);
        capturedMethod = methodOf(init);
        capturedBody = bodyOf(init);
        return Promise.resolve(jsonResponse({ data: updatedSite }));
      };

      const result = await upsertWebsite('site-42', { status: 'published' });

      assert.strictEqual(capturedMethod, 'PATCH');
      assert.ok(
        capturedUrl.endsWith('/api/v1.1/admin_user/website/website/site-42/'),
        `Expected detail PATCH URL, got: ${capturedUrl}`
      );
      assert.ok(capturedBody.includes('PUBLISHED'));
      assert.strictEqual(result.status, 'PUBLISHED');
    });

    void it('trims whitespace around a non-empty websiteId before calling PATCH', async () => {
      let capturedUrl = '';
      let capturedMethod = '';

      globalThis.fetch = (input, init) => {
        capturedUrl = urlOf(input);
        capturedMethod = methodOf(init);
        return Promise.resolve(jsonResponse({ data: websiteFixture }));
      };

      await upsertWebsite('  site-42  ', { status: 'draft' });

      assert.strictEqual(capturedMethod, 'PATCH');
      assert.ok(
        capturedUrl.endsWith('/api/v1.1/admin_user/website/website/site-42/'),
        `Expected trimmed detail PATCH URL, got: ${capturedUrl}`
      );
    });

    void it('propagates ApiError on 401 and 500 responses', async () => {
      globalThis.fetch = () => Promise.resolve(jsonResponse({ detail: 'Unauthorized' }, 401));
      await assert.rejects(
        () => upsertWebsite(null, { status: 'draft' }),
        (err: unknown) => {
          assert.ok(err instanceof ApiError, 'Expected ApiError for 401');
          assert.strictEqual(err.status, 401);
          return true;
        }
      );

      globalThis.fetch = () =>
        Promise.resolve(jsonResponse({ error: 'Internal Server Error' }, 500));
      await assert.rejects(
        () => upsertWebsite('site-42', { status: 'published' }),
        (err: unknown) => {
          assert.ok(err instanceof ApiError, 'Expected ApiError for 500');
          assert.strictEqual(err.status, 500);
          return true;
        }
      );
    });
  });

  // -------------------------------------------------------------------------
  // getWebsiteTitle
  // -------------------------------------------------------------------------

  void describe('getWebsiteTitle', () => {
    void it('returns trimmed title from content.root.props.title', () => {
      const title = getWebsiteTitle({
        content: {
          root: { props: { title: '  Apex Legal Partners  ' } },
          content: [],
        },
      });
      assert.strictEqual(title, 'Apex Legal Partners');
    });

    void it('falls back to Untitled or custom fallback when title is missing or blank', () => {
      const emptyContent = {} as PuckPageData;
      const whitespaceTitle: PuckPageData = {
        root: { props: { title: '   ' } },
        content: [],
      };
      const nonStringTitle = {
        root: { props: { title: 123 } },
        content: [],
      } as unknown as PuckPageData;
      const nullContent = null as unknown as PuckPageData;

      assert.strictEqual(getWebsiteTitle({ content: emptyContent }), 'Untitled');
      assert.strictEqual(getWebsiteTitle({ content: whitespaceTitle }), 'Untitled');
      assert.strictEqual(getWebsiteTitle({ content: nonStringTitle }), 'Untitled');
      assert.strictEqual(getWebsiteTitle({ content: nullContent }, 'Custom Title'), 'Custom Title');
    });

    void it('prefers top-level name when present and falls back to content.root.props.title', () => {
      const titleFromName = getWebsiteTitle({
        name: '  Top-Level Name  ',
        content: {
          root: { props: { title: 'Editor Title' } },
          content: [],
        },
      });
      assert.strictEqual(titleFromName, 'Top-Level Name');

      const fallbackToEditor = getWebsiteTitle({
        name: '   ',
        content: {
          root: { props: { title: 'Editor Title' } },
          content: [],
        },
      });
      assert.strictEqual(fallbackToEditor, 'Editor Title');
    });
  });

  // -------------------------------------------------------------------------
  // normalizeWebsiteContent
  // -------------------------------------------------------------------------

  void describe('normalizeWebsiteContent', () => {
    void it('returns valid PuckPageData as-is', () => {
      const validData: PuckPageData = {
        root: { props: { title: 'Firm Home' } },
        content: [
          {
            type: 'Heading',
            props: {
              id: 'heading-1',
              title: 'Welcome',
              level: 'h1',
              align: 'left',
              layout: { padding: '16px' },
            },
          },
        ],
      };

      const normalized = normalizeWebsiteContent(validData);
      assert.strictEqual(normalized, validData);
    });

    void it('falls back to DEFAULT_PAGE_DATA or custom fallback for null, empty, or malformed objects', () => {
      const customFallback: PuckPageData = {
        root: { props: { title: 'Fallback Firm' } },
        content: [],
      };

      assert.deepStrictEqual(normalizeWebsiteContent(null), DEFAULT_PAGE_DATA);
      assert.deepStrictEqual(normalizeWebsiteContent(undefined), DEFAULT_PAGE_DATA);
      assert.deepStrictEqual(normalizeWebsiteContent({}), DEFAULT_PAGE_DATA);
      assert.deepStrictEqual(normalizeWebsiteContent([]), DEFAULT_PAGE_DATA);
      assert.deepStrictEqual(normalizeWebsiteContent({ root: {} }), DEFAULT_PAGE_DATA);
      assert.deepStrictEqual(normalizeWebsiteContent({ content: [] }), DEFAULT_PAGE_DATA);
      assert.deepStrictEqual(
        normalizeWebsiteContent({ root: null, content: [] }),
        DEFAULT_PAGE_DATA
      );
      assert.deepStrictEqual(
        normalizeWebsiteContent({ root: {}, content: 'not-an-array' }),
        DEFAULT_PAGE_DATA
      );
      assert.strictEqual(normalizeWebsiteContent({}, customFallback), customFallback);
    });
  });

  // -------------------------------------------------------------------------
  // formatUpdatedDate
  // -------------------------------------------------------------------------

  void describe('formatUpdatedDate', () => {
    void it('formats relative times for today, yesterday, current year, and past years', () => {
      const now = new Date('2026-12-01T15:00:00Z');

      assert.strictEqual(formatUpdatedDate('2026-12-01T14:59:30Z', now), 'just now');
      assert.strictEqual(formatUpdatedDate('2026-12-01T14:45:00Z', now), '15m ago');
      assert.strictEqual(formatUpdatedDate('2026-12-01T10:00:00Z', now), 'today');
      assert.strictEqual(formatUpdatedDate('2026-11-30T15:00:00Z', now), 'yesterday');
      assert.strictEqual(formatUpdatedDate('2026-10-05T12:00:00Z', now), 'Oct 5');
      assert.strictEqual(formatUpdatedDate('2025-12-01T12:00:00Z', now), 'Dec 1, 2025');
      assert.strictEqual(formatUpdatedDate('not-a-date', now), 'recently');
    });
  });

  // -------------------------------------------------------------------------
  // buildRenamedWebsiteContent
  // -------------------------------------------------------------------------

  void describe('buildRenamedWebsiteContent', () => {
    void it('updates root.props.title while preserving existing blocks and root props', () => {
      const original: PuckPageData = {
        root: { props: { title: 'Old Name' } },
        content: [
          {
            type: 'Heading',
            props: {
              id: 'h-1',
              title: 'Hello',
              level: 'h1',
              align: 'left',
              layout: { padding: '0px' },
            },
          },
        ],
      };

      const renamed = buildRenamedWebsiteContent(original, '  Apex Law Partners  ');
      assert.ok(renamed.root.props);
      assert.strictEqual(renamed.root.props.title, 'Apex Law Partners');
      assert.deepStrictEqual(renamed.content, original.content);
    });
  });
});
