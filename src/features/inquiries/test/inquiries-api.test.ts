import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { listInquiries, patchInquiryReplied } from '../api/inquiries-api.ts';
import { inquiryListResponseSchema, inquiryQueryParamsSchema } from '../schemas.ts';
import { ApiError } from '../../../lib/api-client.ts';
import type { InquiryListResponse } from '../types.ts';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const inquiryItemFixture = {
  id: 1,
  data: {
    name: 'Jane Doe',
    email: 'jane.doe@example.com',
    message: 'Looking for legal consultation regarding corporate compliance.',
  },
  replied: false,
  created_at: '2026-01-15T10:30:00Z',
};

const inquiryListFixture: InquiryListResponse = {
  total: 1,
  next: null,
  previous: null,
  data: [inquiryItemFixture],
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

function methodOf(init: RequestInit | undefined): string {
  return init?.method ?? '';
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

void describe('inquiryQueryParamsSchema', () => {
  void it('accepts empty params and valid positive integer pagination params', () => {
    assert.deepStrictEqual(inquiryQueryParamsSchema.parse({}), {});
    assert.deepStrictEqual(inquiryQueryParamsSchema.parse({ page: 1 }), { page: 1 });
    assert.deepStrictEqual(inquiryQueryParamsSchema.parse({ page_size: 25 }), { page_size: 25 });
    assert.deepStrictEqual(inquiryQueryParamsSchema.parse({ page: 2, page_size: 10 }), {
      page: 2,
      page_size: 10,
    });
  });

  void it('rejects zero, negative, non-integer, and non-number pagination params', () => {
    const invalidInputs: unknown[] = [
      { page: 0 },
      { page: -1 },
      { page: 1.5 },
      { page_size: 0 },
      { page_size: -5 },
      { page_size: 2.5 },
      { page: '1' },
      { page_size: '25' },
      { page: null },
      { page_size: true },
    ];

    for (const input of invalidInputs) {
      assert.throws(() => inquiryQueryParamsSchema.parse(input));
    }
  });
});

void describe('inquiryListResponseSchema', () => {
  void it('accepts valid paginated responses including empty arrays and cursor URLs', () => {
    assert.deepStrictEqual(inquiryListResponseSchema.parse(inquiryListFixture), inquiryListFixture);

    const emptyResponsePayload = {
      total: 0,
      next: null,
      previous: null,
      data: [],
    };
    assert.deepStrictEqual(
      inquiryListResponseSchema.parse(emptyResponsePayload),
      emptyResponsePayload
    );

    const cursorResponsePayload = {
      total: 42,
      next: 'https://legalfirm.pythonanywhere.com/api/v1.1/admin_user/accounts/contact-us/?page=3',
      previous:
        'https://legalfirm.pythonanywhere.com/api/v1.1/admin_user/accounts/contact-us/?page=1',
      data: [inquiryItemFixture],
    };
    assert.deepStrictEqual(
      inquiryListResponseSchema.parse(cursorResponsePayload),
      cursorResponsePayload
    );
  });

  void it('rejects malformed totals, ids, contact fields, created_at, or data arrays', () => {
    const invalidPayloads: unknown[] = [
      { ...inquiryListFixture, total: -1 },
      { ...inquiryListFixture, total: 1.5 },
      {
        ...inquiryListFixture,
        data: [{ ...inquiryItemFixture, id: 1.5 }],
      },
      {
        ...inquiryListFixture,
        data: [
          {
            ...inquiryItemFixture,
            data: { email: 'jane@example.com', message: 'Hello' },
          },
        ],
      },
      {
        ...inquiryListFixture,
        data: [
          {
            ...inquiryItemFixture,
            data: { name: 'Jane Doe', message: 'Hello' },
          },
        ],
      },
      {
        ...inquiryListFixture,
        data: [
          {
            ...inquiryItemFixture,
            data: { name: 'Jane Doe', email: 'jane@example.com' },
          },
        ],
      },
      {
        ...inquiryListFixture,
        data: [{ ...inquiryItemFixture, created_at: 123456 }],
      },
      {
        ...inquiryListFixture,
        data: { items: [inquiryItemFixture] },
      },
    ];

    for (const payload of invalidPayloads) {
      assert.throws(() => inquiryListResponseSchema.parse(payload));
    }
  });
});

void describe('listInquiries', () => {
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

  void it('sends authenticated GET without query string when params are omitted', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    let capturedAuth: string | null = null;

    globalThis.fetch = (input, init) => {
      capturedUrl = urlOf(input);
      capturedMethod = methodOf(init);
      capturedAuth = headerOf(init, 'Authorization');
      return Promise.resolve(jsonResponse(inquiryListFixture));
    };

    const result = await listInquiries();
    const parsedUrl = new URL(capturedUrl);

    assert.strictEqual(parsedUrl.pathname, '/api/v1.1/admin_user/accounts/contact-us/');
    assert.strictEqual(parsedUrl.search, '');
    assert.strictEqual(capturedMethod, 'GET');
    assert.strictEqual(capturedAuth, 'Bearer test-token');
    assert.deepStrictEqual(result, inquiryListFixture);
  });

  void it('serializes page and page_size query parameters when provided', async () => {
    const cases = [
      { params: { page: 2, page_size: 25 }, expectedSearch: '?page=2&page_size=25' },
      { params: { page: 3 }, expectedSearch: '?page=3' },
      { params: { page_size: 50 }, expectedSearch: '?page_size=50' },
    ];

    for (const testCase of cases) {
      let capturedUrl = '';
      globalThis.fetch = (input) => {
        capturedUrl = urlOf(input);
        return Promise.resolve(jsonResponse(inquiryListFixture));
      };

      await listInquiries(testCase.params);
      const parsedUrl = new URL(capturedUrl);
      assert.strictEqual(parsedUrl.pathname, '/api/v1.1/admin_user/accounts/contact-us/');
      assert.strictEqual(parsedUrl.search, testCase.expectedSearch);
    }
  });

  void it('rejects invalid pagination params without calling fetch', async () => {
    let fetchCalled = false;
    globalThis.fetch = () => {
      fetchCalled = true;
      return Promise.resolve(jsonResponse(inquiryListFixture));
    };

    const invalidParams = [
      { page: 0 },
      { page: -1 },
      { page: 1.5 },
      { page_size: 0 },
      { page_size: -1 },
      { page_size: 1.5 },
    ];

    for (const params of invalidParams) {
      await assert.rejects(() => listInquiries(params));
    }

    assert.strictEqual(fetchCalled, false);
  });

  void it('throws explicit error on malformed response payloads', async () => {
    const malformedPayloads: unknown[] = [
      { data: [inquiryItemFixture] },
      { total: 1, next: null, previous: null, data: 'invalid' },
      { total: -1, next: null, previous: null, data: [] },
    ];

    for (const payload of malformedPayloads) {
      globalThis.fetch = () => Promise.resolve(jsonResponse(payload));
      await assert.rejects(() => listInquiries(), {
        name: 'Error',
        message: 'Inquiries API returned an invalid response.',
      });
    }
  });

  void it('propagates ApiError with status 401 and 500 on HTTP error responses', async () => {
    const errorCases = [
      { status: 401, body: { detail: 'Unauthorized' } },
      { status: 500, body: { error: 'Internal Server Error' } },
    ];

    for (const testCase of errorCases) {
      globalThis.fetch = () => Promise.resolve(jsonResponse(testCase.body, testCase.status));

      await assert.rejects(
        () => listInquiries(),
        (err: unknown) => {
          assert.ok(err instanceof ApiError, 'Expected ApiError');
          assert.strictEqual(err.status, testCase.status);
          return true;
        }
      );
    }
  });
});

void describe('patchInquiryReplied', () => {
  beforeEach(() => {
    originalFetch = globalThis.fetch;
    (globalThis as unknown as { document?: unknown }).document = {
      cookie: 'cms_access_token=test-inquiry-jwt',
    };
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    delete (globalThis as unknown as { document?: unknown }).document;
  });

  void it('sends authenticated PATCH with replied payload and parses updated inquiry', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    let capturedAuth: string | null = null;
    let capturedBody: unknown = null;

    globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = urlOf(input);
      capturedMethod = methodOf(init);
      capturedAuth = headerOf(init, 'Authorization');
      capturedBody = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : null;
      return Promise.resolve(jsonResponse({ ...inquiryItemFixture, replied: true }));
    };

    const result = await patchInquiryReplied(1, { replied: true });

    assert.strictEqual(capturedMethod, 'PATCH');
    assert.strictEqual(capturedAuth, 'Bearer test-inquiry-jwt');
    assert.ok(capturedUrl.endsWith('/api/v1.1/admin_user/accounts/contact-us/1/'));
    assert.deepStrictEqual(capturedBody, { replied: true });
    assert.ok(result);
    assert.strictEqual(result.replied, true);
  });

  void it('rejects invalid inquiry IDs without calling fetch', async () => {
    let fetchCalled = false;
    globalThis.fetch = () => {
      fetchCalled = true;
      return Promise.resolve(jsonResponse({}));
    };

    await assert.rejects(() => patchInquiryReplied(0, { replied: true }));
    await assert.rejects(() => patchInquiryReplied(-1, { replied: false }));
    assert.strictEqual(fetchCalled, false);
  });
});
