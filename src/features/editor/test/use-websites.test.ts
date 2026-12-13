import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from '../../../lib/api-client.ts';
import type { Website } from '../types.ts';
import {
  applyPublishedWebsiteFallback,
  buildPublishWebsitePayload,
  fetchActiveWebsites,
  publishAndRefreshWebsites,
} from '../hooks/useWebsites.ts';

// ---------------------------------------------------------------------------
// Fixtures & Helpers
// ---------------------------------------------------------------------------

function makeWebsite(overrides: Partial<Website> = {}): Website {
  return {
    id: 'site-1',
    is_deleted: false,
    deleted_at: null,
    created_at: '2026-01-01T00:00:00Z',
    content: { root: { props: { title: 'Default Firm' } }, content: [] },
    status: 'DRAFT',
    version: 1,
    updated_at: '2026-01-01T00:00:00Z',
    firm: 'firm-1',
    created_by: 'user-1',
    template: null,
    ...overrides,
  };
}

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

function headerOf(init: RequestInit | undefined, name: string): string | null {
  if (!init?.headers) {
    return null;
  }
  return new Headers(init.headers).get(name);
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

let originalFetch: typeof globalThis.fetch;

void describe('useWebsites publish workflow', () => {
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
  // buildPublishWebsitePayload
  // -------------------------------------------------------------------------

  void describe('buildPublishWebsitePayload', () => {
    void it('always sets status to PUBLISHED and includes full DRF fields for DRAFT and ARCHIVED sites', () => {
      const draftSite = makeWebsite({
        status: 'DRAFT',
        version: 3,
        template: 'template-a',
        is_deleted: false,
        deleted_at: null,
        content: { root: { props: { title: 'Sterling & Partners' } }, content: [] },
      });

      assert.deepStrictEqual(buildPublishWebsitePayload(draftSite), {
        name: 'Sterling & Partners',
        status: 'PUBLISHED',
        content: { root: { props: { title: 'Sterling & Partners' } }, content: [] },
        version: 3,
        template: 'template-a',
        is_deleted: false,
        deleted_at: null,
      });

      const archivedSite = makeWebsite({
        status: 'ARCHIVED',
        version: 5,
        template: null,
        is_deleted: false,
        deleted_at: '2026-01-10T00:00:00Z',
        content: { root: { props: { title: 'Archived Firm' } }, content: [] },
      });

      assert.deepStrictEqual(buildPublishWebsitePayload(archivedSite), {
        name: 'Archived Firm',
        status: 'PUBLISHED',
        content: { root: { props: { title: 'Archived Firm' } }, content: [] },
        version: 5,
        template: null,
        is_deleted: false,
        deleted_at: '2026-01-10T00:00:00Z',
      });
    });

    void it('omits non-object content and non-integer version', () => {
      const nullContentSite = makeWebsite({
        content: null,
        version: 1.5,
      });
      const nullContentPayload = buildPublishWebsitePayload(nullContentSite);
      assert.strictEqual('content' in nullContentPayload, false);
      assert.strictEqual('version' in nullContentPayload, false);
      assert.deepStrictEqual(nullContentPayload, {
        status: 'PUBLISHED',
        template: null,
        is_deleted: false,
        deleted_at: null,
      });

      const arrayContentSite = makeWebsite({
        content: ['not-a-record'],
        version: Number.NaN,
      });
      const arrayContentPayload = buildPublishWebsitePayload(arrayContentSite);
      assert.strictEqual('content' in arrayContentPayload, false);
      assert.strictEqual('version' in arrayContentPayload, false);
    });
  });

  // -------------------------------------------------------------------------
  // fetchActiveWebsites
  // -------------------------------------------------------------------------

  void describe('fetchActiveWebsites', () => {
    void it('filters out soft-deleted websites while keeping active ones', async () => {
      const activeDraft = makeWebsite({ id: 'active-1', status: 'DRAFT', is_deleted: false });
      const softDeleted = makeWebsite({
        id: 'deleted-1',
        status: 'PUBLISHED',
        is_deleted: true,
        deleted_at: '2026-01-05T12:00:00Z',
      });
      const activePublished = makeWebsite({
        id: 'active-2',
        status: 'PUBLISHED',
        is_deleted: false,
      });

      let capturedAuth: string | null = null;
      globalThis.fetch = (_input, init) => {
        capturedAuth = headerOf(init, 'Authorization');
        return Promise.resolve(jsonResponse({ data: [activeDraft, softDeleted, activePublished] }));
      };

      const result = await fetchActiveWebsites();
      assert.strictEqual(capturedAuth, 'Bearer test-token');
      assert.strictEqual(result.length, 2);
      assert.deepStrictEqual(
        result.map((site) => site.id),
        ['active-1', 'active-2']
      );
    });
  });

  // -------------------------------------------------------------------------
  // applyPublishedWebsiteFallback
  // -------------------------------------------------------------------------

  void describe('applyPublishedWebsiteFallback', () => {
    void it('replaces target site, demotes previously PUBLISHED sites case-insensitively, and preserves ARCHIVED/DRAFT sites', () => {
      const prevPublished = makeWebsite({ id: 'site-1', status: 'PUBLISHED' });
      const targetDraft = makeWebsite({ id: 'site-2', status: 'DRAFT', version: 1 });
      const archivedSite = makeWebsite({ id: 'site-3', status: 'ARCHIVED' });
      const lowercasePublished = makeWebsite({ id: 'site-4', status: ' published ' });
      const otherDraft = makeWebsite({ id: 'site-5', status: 'DRAFT' });

      const publishedTarget = makeWebsite({
        id: 'site-2',
        status: 'PUBLISHED',
        version: 2,
        updated_at: '2026-02-01T00:00:00Z',
      });

      const updated = applyPublishedWebsiteFallback(
        [prevPublished, targetDraft, archivedSite, lowercasePublished, otherDraft],
        publishedTarget
      );

      assert.strictEqual(updated.length, 5);
      assert.strictEqual(updated[0]?.status, 'DRAFT');
      assert.deepStrictEqual(updated[1], publishedTarget);
      assert.strictEqual(updated[2]?.status, 'ARCHIVED');
      assert.strictEqual(updated[3]?.status, 'DRAFT');
      assert.strictEqual(updated[4]?.status, 'DRAFT');
      // Input objects remain unmutated
      assert.strictEqual(prevPublished.status, 'PUBLISHED');
    });
  });

  // -------------------------------------------------------------------------
  // publishAndRefreshWebsites
  // -------------------------------------------------------------------------

  void describe('publishAndRefreshWebsites', () => {
    void it('posts to publish endpoint with DRF payload and refreshes active websites list', async () => {
      const prevPublishedBefore = makeWebsite({
        id: 'site-1',
        status: 'PUBLISHED',
        content: { root: { props: { title: 'Old Live Firm' } }, content: [] },
      });
      const targetWebsite = makeWebsite({
        id: 'site-2',
        status: 'DRAFT',
        version: 4,
        template: 'template-a',
        content: { root: { props: { title: 'New Live Firm' } }, content: [] },
      });
      const archivedSite = makeWebsite({ id: 'site-3', status: 'ARCHIVED' });
      const deletedSite = makeWebsite({
        id: 'site-4',
        status: 'DRAFT',
        is_deleted: true,
        deleted_at: '2026-01-12T00:00:00Z',
      });

      const publishedResponse: Website = {
        ...targetWebsite,
        status: 'published',
        updated_at: '2026-02-02T00:00:00Z',
      };

      const requests: Array<{
        pathname: string;
        method: string;
        body: string;
        auth: string | null;
      }> = [];

      globalThis.fetch = (input, init) => {
        const pathname = new URL(urlOf(input)).pathname;
        const method = methodOf(init);
        requests.push({
          pathname,
          method,
          body: bodyOf(init),
          auth: headerOf(init, 'Authorization'),
        });

        if (method === 'POST') {
          return Promise.resolve(jsonResponse({ data: publishedResponse }));
        }

        return Promise.resolve(
          jsonResponse({
            data: [
              { ...prevPublishedBefore, status: 'DRAFT' },
              { ...publishedResponse, status: 'PUBLISHED' },
              archivedSite,
              deletedSite,
            ],
          })
        );
      };

      const result = await publishAndRefreshWebsites(targetWebsite);

      assert.strictEqual(requests.length, 2);

      const postReq = requests[0];
      const getReq = requests[1];
      assert.ok(postReq !== undefined);
      assert.ok(getReq !== undefined);

      assert.strictEqual(postReq.method, 'POST');
      assert.strictEqual(postReq.pathname, '/api/v1.1/admin_user/website/website/site-2/publish/');
      assert.strictEqual(postReq.auth, 'Bearer test-token');
      assert.deepStrictEqual(JSON.parse(postReq.body) as unknown, {
        name: 'New Live Firm',
        status: 'PUBLISHED',
        content: { root: { props: { title: 'New Live Firm' } }, content: [] },
        version: 4,
        template: 'template-a',
        is_deleted: false,
        deleted_at: null,
      });

      assert.strictEqual(getReq.method, 'GET');
      assert.strictEqual(getReq.pathname, '/api/v1.1/admin_user/website/website/');

      assert.strictEqual(result.publishedWebsite.id, 'site-2');
      assert.strictEqual(result.publishedWebsite.status, 'PUBLISHED');

      assert.ok(result.websites !== null);
      assert.strictEqual(result.websites.length, 3);
      assert.strictEqual(result.websites.find((site) => site.id === 'site-1')?.status, 'DRAFT');
      assert.strictEqual(result.websites.find((site) => site.id === 'site-2')?.status, 'PUBLISHED');
      assert.strictEqual(result.websites.find((site) => site.id === 'site-3')?.status, 'ARCHIVED');
      assert.strictEqual(
        result.websites.some((site) => site.id === 'site-4'),
        false
      );
    });

    void it('propagates ApiError when publish fails without issuing a follow-up GET list request', async () => {
      const targetWebsite = makeWebsite({ id: 'site-2', status: 'DRAFT' });
      const cases = [
        { status: 404, body: { detail: 'Website not found' } },
        { status: 500, body: { error: 'Internal Server Error' } },
      ];

      for (const testCase of cases) {
        const methods: string[] = [];

        globalThis.fetch = (_input, init) => {
          methods.push(methodOf(init));
          return Promise.resolve(jsonResponse(testCase.body, testCase.status));
        };

        await assert.rejects(
          () => publishAndRefreshWebsites(targetWebsite),
          (err: unknown) => {
            assert.ok(err instanceof ApiError, 'Expected ApiError');
            assert.strictEqual(err.status, testCase.status);
            return true;
          }
        );

        assert.deepStrictEqual(methods, ['POST']);
      }
    });

    void it('returns websites: null while preserving publishedWebsite when post-publish GET refresh fails', async () => {
      const targetWebsite = makeWebsite({ id: 'site-2', status: 'DRAFT' });
      const publishedResponse: Website = { ...targetWebsite, status: 'PUBLISHED', version: 2 };
      const methods: string[] = [];

      globalThis.fetch = (_input, init) => {
        const method = methodOf(init);
        methods.push(method);

        if (method === 'POST') {
          return Promise.resolve(jsonResponse({ data: publishedResponse }));
        }

        return Promise.resolve(jsonResponse({ error: 'List refresh failed' }, 500));
      };

      const result = await publishAndRefreshWebsites(targetWebsite);
      assert.deepStrictEqual(methods, ['POST', 'GET']);
      assert.deepStrictEqual(result.publishedWebsite, publishedResponse);
      assert.strictEqual(result.websites, null);
    });
  });
});
