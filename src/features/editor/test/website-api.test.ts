import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  listWebsites,
  getWebsite,
  createWebsite,
  updateWebsite,
  patchWebsite,
  deleteWebsite,
} from '../api/website-api.ts';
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
  status: 'DRAFT',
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
      const result = await createWebsite({ status: 'DRAFT' });
      assert.strictEqual(result.id, 'abc-123');
      assert.strictEqual(capturedMethod, 'POST');
      assert.ok(capturedBody.includes('DRAFT'), 'Body should contain the status value');
    });

    void it('accepts a raw response and validates that it contains an id', async () => {
      globalThis.fetch = () => Promise.resolve(jsonResponse(websiteFixture, 201));
      const result = await createWebsite({ status: 'DRAFT' });
      assert.strictEqual(result.id, 'abc-123');

      globalThis.fetch = () => Promise.resolve(jsonResponse({ status: 'DRAFT' }, 201));
      await assert.rejects(() => createWebsite({ status: 'DRAFT' }), {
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
        return Promise.resolve(jsonResponse({ data: { ...websiteFixture, status: 'PUBLISHED' } }));
      };
      const result = await updateWebsite('abc-123', { status: 'PUBLISHED' });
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
    void it('sends PATCH and returns patched website', async () => {
      let capturedMethod = '';
      let capturedBody = '';
      globalThis.fetch = (_input, init) => {
        capturedMethod = methodOf(init);
        capturedBody = bodyOf(init);
        return Promise.resolve(jsonResponse({ data: websiteFixture }));
      };
      const result = await patchWebsite('abc-123', { status: 'Draft' });
      assert.strictEqual(capturedMethod, 'PATCH');
      assert.ok(capturedBody.includes('"status":"DRAFT"'));
      assert.strictEqual(result.id, 'abc-123');
      assert.strictEqual(result.status, 'DRAFT');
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
});
