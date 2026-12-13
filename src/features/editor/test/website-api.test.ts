import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  listWebsites,
  getWebsite,
  createWebsite,
  updateWebsite,
  patchWebsite,
  deleteWebsite,
  publishWebsite,
} from '../api/website-api.ts';
import { publishWebsiteSchema } from '../schemas.ts';
import { ApiError } from '../../../lib/api-client.ts';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const websiteFixture = {
  id: 'abc-123',
  is_deleted: false,
  deleted_at: null,
  created_at: '2026-01-01T00:00:00Z',
  content: { root: { props: { title: 'Test Site' } }, content: [] },
  status: 'draft',
  version: 1,
  updated_at: '2026-01-01T00:00:00Z',
  firm: 'firm-id',
  created_by: 'user-id',
  template: null,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function emptyResponse(status: number): Response {
  return new Response(null, { status });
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

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === 'string') {
    return input;
  }
  if (input instanceof URL) {
    return input.toString();
  }
  return input.url;
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

let originalFetch: typeof globalThis.fetch;

void describe('website-api', () => {
  beforeEach(() => {
    originalFetch = globalThis.fetch;
    // Provide a mock auth cookie so apiClient can attach the Authorization header
    (globalThis as unknown as { document: { cookie: string } }).document = {
      cookie: 'cms_access_token=test-token',
    };
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    delete (globalThis as unknown as { document?: unknown }).document;
  });

  // -------------------------------------------------------------------------
  // listWebsites
  // -------------------------------------------------------------------------

  void describe('listWebsites', () => {
    void it('returns array of websites on success', async () => {
      globalThis.fetch = () => Promise.resolve(jsonResponse({ data: [websiteFixture] }));
      const result = await listWebsites();
      assert.strictEqual(result.length, 1);
      const first = result[0];
      assert.ok(first !== undefined);
      assert.strictEqual(first.id, 'abc-123');
      assert.strictEqual(first.status, 'DRAFT');
    });

    void it('accepts a raw website array response', async () => {
      globalThis.fetch = () => Promise.resolve(jsonResponse([websiteFixture]));
      const result = await listWebsites();
      assert.strictEqual(result[0]?.id, 'abc-123');
    });

    void it('throws ApiError with status 401 on unauthorized response', async () => {
      globalThis.fetch = () => Promise.resolve(jsonResponse({ detail: 'Unauthorized' }, 401));
      await assert.rejects(
        () => listWebsites(),
        (err: unknown) => {
          assert.ok(err instanceof ApiError, 'Expected ApiError');
          assert.strictEqual(err.status, 401);
          return true;
        }
      );
    });

    void it('throws ApiError with status 500 on server error', async () => {
      globalThis.fetch = () =>
        Promise.resolve(jsonResponse({ error: 'Internal Server Error' }, 500));
      await assert.rejects(
        () => listWebsites(),
        (err: unknown) => {
          assert.ok(err instanceof ApiError, 'Expected ApiError');
          assert.strictEqual(err.status, 500);
          return true;
        }
      );
    });
  });

  // -------------------------------------------------------------------------
  // getWebsite
  // -------------------------------------------------------------------------

  void describe('getWebsite', () => {
    void it('returns single website by id', async () => {
      globalThis.fetch = () => Promise.resolve(jsonResponse({ data: websiteFixture }));
      const result = await getWebsite('abc-123');
      assert.strictEqual(result.id, 'abc-123');
      assert.strictEqual(result.status, 'DRAFT');
      assert.strictEqual(result.version, 1);
    });

    void it('accepts a raw website detail response', async () => {
      globalThis.fetch = () => Promise.resolve(jsonResponse(websiteFixture));
      const result = await getWebsite('abc-123');
      assert.strictEqual(result.id, 'abc-123');
    });

    void it('includes the id in the request URL', async () => {
      let capturedUrl = '';
      globalThis.fetch = (input) => {
        capturedUrl = typeof input === 'string' ? input : (input as Request).url;
        return Promise.resolve(jsonResponse({ data: websiteFixture }));
      };
      await getWebsite('abc-123');
      assert.ok(capturedUrl.includes('abc-123'), `URL should contain the id, got: ${capturedUrl}`);
    });
  });

  // -------------------------------------------------------------------------
  // createWebsite
  // -------------------------------------------------------------------------

  void describe('createWebsite', () => {
    void it('sends POST and returns created website', async () => {
      let capturedMethod = '';
      let capturedBody = '';
      globalThis.fetch = (_input, init) => {
        capturedMethod = methodOf(init);
        capturedBody = bodyOf(init);
        return Promise.resolve(jsonResponse({ data: websiteFixture }, 201));
      };
      const result = await createWebsite({ status: 'draft' });
      assert.strictEqual(result.id, 'abc-123');
      assert.strictEqual(capturedMethod, 'POST');
      assert.ok(
        capturedBody.includes('DRAFT'),
        'Body should contain the normalized uppercase status value'
      );
    });

    void it('accepts a raw response and validates that it contains an id', async () => {
      globalThis.fetch = () => Promise.resolve(jsonResponse(websiteFixture, 201));
      const result = await createWebsite({ status: 'draft' });
      assert.strictEqual(result.id, 'abc-123');

      globalThis.fetch = () => Promise.resolve(jsonResponse({ status: 'draft' }, 201));
      await assert.rejects(() => createWebsite({ status: 'draft' }), {
        message: 'Website API returned an invalid website response.',
      });
    });
  });

  // -------------------------------------------------------------------------
  // updateWebsite
  // -------------------------------------------------------------------------

  void describe('updateWebsite', () => {
    void it('sends PUT and returns updated website', async () => {
      let capturedMethod = '';
      globalThis.fetch = (_input, init) => {
        capturedMethod = methodOf(init);
        return Promise.resolve(jsonResponse({ data: { ...websiteFixture, status: 'published' } }));
      };
      const result = await updateWebsite('abc-123', { status: 'published' });
      assert.strictEqual(capturedMethod, 'PUT');
      assert.strictEqual(result.status, 'PUBLISHED');
    });

    void it('includes the id in the request URL', async () => {
      let capturedUrl = '';
      globalThis.fetch = (input) => {
        capturedUrl = typeof input === 'string' ? input : (input as Request).url;
        return Promise.resolve(jsonResponse({ data: websiteFixture }));
      };
      await updateWebsite('abc-123', {});
      assert.ok(capturedUrl.includes('abc-123'), `URL should contain the id, got: ${capturedUrl}`);
    });
  });

  // -------------------------------------------------------------------------
  // patchWebsite
  // -------------------------------------------------------------------------

  void describe('patchWebsite', () => {
    void it('normalizes lowercase status to uppercase on createWebsite and preserves status on patchWebsite', async () => {
      const capturedBodies: Array<Record<string, unknown>> = [];
      globalThis.fetch = (_input, init) => {
        capturedBodies.push(JSON.parse(bodyOf(init)) as Record<string, unknown>);
        return Promise.resolve(jsonResponse({ data: websiteFixture }, 200));
      };

      await createWebsite({ content: websiteFixture.content, status: 'draft' });
      await patchWebsite('abc-123', { status: 'published' });

      assert.strictEqual(capturedBodies[0]?.status, 'DRAFT');
      assert.strictEqual(capturedBodies[1]?.status, 'PUBLISHED');
    });

    void it('sends PATCH and returns patched website', async () => {
      let capturedMethod = '';
      globalThis.fetch = (_input, init) => {
        capturedMethod = methodOf(init);
        return Promise.resolve(jsonResponse({ data: websiteFixture }));
      };
      const result = await patchWebsite('abc-123', { status: 'published' });
      assert.strictEqual(capturedMethod, 'PATCH');
      assert.strictEqual(result.id, 'abc-123');
    });

    void it('syncs top-level name and content.root.props.title across POST, PUT, and PATCH', async () => {
      const capturedBodies: Array<Record<string, unknown>> = [];
      globalThis.fetch = (_input, init) => {
        capturedBodies.push(JSON.parse(bodyOf(init)) as Record<string, unknown>);
        return Promise.resolve(jsonResponse({ data: websiteFixture }, 200));
      };

      const contentWithTitle = {
        root: { props: { title: '  Firm Alpha  ' } },
        content: [],
      };
      const contentWithoutTitle = {
        root: { props: { title: '' } },
        content: [],
      };

      await createWebsite({ content: contentWithTitle, status: 'draft' });
      await updateWebsite('abc-123', { name: '  Firm Beta  ', content: contentWithoutTitle });
      await patchWebsite('abc-123', { content: contentWithTitle });

      assert.strictEqual(capturedBodies[0].name, 'Firm Alpha');
      assert.strictEqual(
        (capturedBodies[0].content as { root?: { props?: { title?: string } } }).root?.props?.title,
        'Firm Alpha'
      );

      assert.strictEqual(capturedBodies[1].name, 'Firm Beta');
      assert.strictEqual(
        (capturedBodies[1].content as { root?: { props?: { title?: string } } }).root?.props?.title,
        'Firm Beta'
      );

      assert.strictEqual(capturedBodies[2].name, 'Firm Alpha');
      assert.strictEqual(
        (capturedBodies[2].content as { root?: { props?: { title?: string } } }).root?.props?.title,
        'Firm Alpha'
      );
    });
  });

  // -------------------------------------------------------------------------
  // deleteWebsite
  // -------------------------------------------------------------------------

  void describe('deleteWebsite', () => {
    void it('sends DELETE and resolves without error on 204 No Content', async () => {
      let capturedMethod = '';
      globalThis.fetch = (_input, init) => {
        capturedMethod = methodOf(init);
        return Promise.resolve(emptyResponse(204));
      };
      await assert.doesNotReject(() => deleteWebsite('abc-123'));
      assert.strictEqual(capturedMethod, 'DELETE');
    });

    void it('throws ApiError when DELETE returns a non-ok status', async () => {
      globalThis.fetch = () => Promise.resolve(emptyResponse(404));
      await assert.rejects(
        () => deleteWebsite('abc-123'),
        (err: unknown) => {
          assert.ok(err instanceof ApiError, 'Expected ApiError');
          assert.strictEqual(err.status, 404);
          return true;
        }
      );
    });
  });

  // -------------------------------------------------------------------------
  // publishWebsite
  // -------------------------------------------------------------------------

  void describe('publishWebsite', () => {
    void it('sends POST with Bearer token and default PUBLISHED body when payload is omitted', async () => {
      let capturedUrl = '';
      let capturedMethod = '';
      let capturedBody = '';
      let capturedAuth: string | null = null;
      let capturedContentType: string | null = null;

      globalThis.fetch = (input, init) => {
        capturedUrl = urlOf(input);
        capturedMethod = methodOf(init);
        capturedBody = bodyOf(init);
        capturedAuth = headerOf(init, 'Authorization');
        capturedContentType = headerOf(init, 'Content-Type');
        return Promise.resolve(jsonResponse({ data: { ...websiteFixture, status: 'PUBLISHED' } }));
      };

      const result = await publishWebsite('abc-123');
      assert.strictEqual(
        new URL(capturedUrl).pathname,
        '/api/v1.1/admin_user/website/website/abc-123/publish/'
      );
      assert.strictEqual(capturedMethod, 'POST');
      assert.strictEqual(capturedAuth, 'Bearer test-token');
      assert.strictEqual(capturedContentType, 'application/json');
      assert.deepStrictEqual(JSON.parse(capturedBody) as unknown, { status: 'PUBLISHED' });
      assert.strictEqual(result.id, 'abc-123');
      assert.strictEqual(result.status, 'PUBLISHED');
    });

    void it('trims whitespace around id before building publish endpoint URL', async () => {
      let capturedUrl = '';

      globalThis.fetch = (input) => {
        capturedUrl = urlOf(input);
        return Promise.resolve(jsonResponse({ data: { ...websiteFixture, status: 'PUBLISHED' } }));
      };

      await publishWebsite('  abc-123  ');
      assert.strictEqual(
        new URL(capturedUrl).pathname,
        '/api/v1.1/admin_user/website/website/abc-123/publish/'
      );
    });

    void it('sends full DRF payload and parses wrapped { data } response', async () => {
      let capturedBody = '';
      const payload = {
        status: 'PUBLISHED' as const,
        content: { root: { props: { title: 'Published Firm' } }, content: [] },
        version: 4,
        template: 'template-a',
        is_deleted: false,
        deleted_at: null,
      };

      globalThis.fetch = (_input, init) => {
        capturedBody = bodyOf(init);
        return Promise.resolve(
          jsonResponse({
            data: { ...websiteFixture, status: 'published', version: 4, template: 'template-a' },
            message: 'Website published successfully',
          })
        );
      };

      const result = await publishWebsite('abc-123', payload);
      assert.deepStrictEqual(JSON.parse(capturedBody) as unknown, {
        ...payload,
        name: 'Published Firm',
      });
      assert.strictEqual(result.status, 'PUBLISHED');
      assert.strictEqual(result.version, 4);
      assert.strictEqual(result.template, 'template-a');
    });

    void it('parses raw Website response', async () => {
      globalThis.fetch = () =>
        Promise.resolve(jsonResponse({ ...websiteFixture, status: 'PUBLISHED' }));

      const result = await publishWebsite('abc-123', { status: 'PUBLISHED' });
      assert.strictEqual(result.id, 'abc-123');
      assert.strictEqual(result.status, 'PUBLISHED');
    });

    void it('rejects empty or whitespace id without issuing fetch', async () => {
      let fetchCalled = false;
      globalThis.fetch = () => {
        fetchCalled = true;
        return Promise.resolve(jsonResponse({ data: websiteFixture }));
      };

      await assert.rejects(() => publishWebsite(''), {
        message: 'Website ID is required to publish a website.',
      });
      await assert.rejects(() => publishWebsite('   '), {
        message: 'Website ID is required to publish a website.',
      });
      assert.strictEqual(fetchCalled, false);
    });

    void it('rejects invalid publish payload without issuing fetch', async () => {
      let fetchCalled = false;
      globalThis.fetch = () => {
        fetchCalled = true;
        return Promise.resolve(jsonResponse({ data: websiteFixture }));
      };

      await assert.rejects(() => publishWebsite('abc-123', { version: 1.5 }));
      await assert.rejects(() => publishWebsite('abc-123', { deleted_at: 'not-a-datetime' }));
      assert.strictEqual(fetchCalled, false);
    });

    void it('accepts message-only or partial 200 OK publish responses', async () => {
      globalThis.fetch = () =>
        Promise.resolve(jsonResponse({ detail: 'Website published successfully.' }, 200));

      const result = await publishWebsite('abc-123', { status: 'PUBLISHED', version: 2 });
      assert.strictEqual(result.id, 'abc-123');
      assert.strictEqual(result.status, 'PUBLISHED');
      assert.strictEqual(result.version, 2);
    });

    void it('propagates ApiError on 401, 404, and 500 error responses', async () => {
      const cases = [
        { status: 401, body: { detail: 'Unauthorized' } },
        { status: 404, body: { detail: 'Not found.' } },
        { status: 500, body: { error: 'Internal Server Error' } },
      ];

      for (const testCase of cases) {
        globalThis.fetch = () => Promise.resolve(jsonResponse(testCase.body, testCase.status));

        await assert.rejects(
          () => publishWebsite('abc-123'),
          (err: unknown) => {
            assert.ok(err instanceof ApiError, 'Expected ApiError');
            assert.strictEqual(err.status, testCase.status);
            return true;
          }
        );
      }
    });
  });
});

void describe('publishWebsiteSchema', () => {
  void it('defaults status to PUBLISHED when parsing an empty object', () => {
    const parsed = publishWebsiteSchema.parse({});
    assert.deepStrictEqual(parsed, { status: 'PUBLISHED' });
  });

  void it('accepts DRAFT, PUBLISHED, and ARCHIVED along with full DRF fields', () => {
    const statuses = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
    for (const status of statuses) {
      const payload = {
        status,
        content: { root: { props: { title: 'Test Site' } }, content: [] },
        version: 2,
        template: 'template-a',
        is_deleted: false,
        deleted_at: '2026-01-15T10:30:00Z',
      };
      const parsed = publishWebsiteSchema.parse(payload);
      assert.deepStrictEqual(parsed, payload);
    }

    const nullablePayload = {
      status: 'PUBLISHED' as const,
      template: null,
      deleted_at: null,
    };
    assert.deepStrictEqual(publishWebsiteSchema.parse(nullablePayload), nullablePayload);
  });

  void it('rejects invalid status, non-integer version, non-object content, and invalid deleted_at', () => {
    assert.throws(() => publishWebsiteSchema.parse({ status: 'UNKNOWN' }));
    assert.throws(() => publishWebsiteSchema.parse({ version: 1.25 }));
    assert.throws(() => publishWebsiteSchema.parse({ content: ['invalid-array'] }));
    assert.throws(() => publishWebsiteSchema.parse({ deleted_at: '2026-01-01' }));
  });
});
