import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  deleteMedia,
  listMedia,
  listMediaPage,
  resolveMediaFileUrl,
  toDisplayMediaUrl,
  uploadMedia,
} from '../api/media-api.ts';
import type { WebsiteMediaItem } from '../types.ts';
import { API_BASE_URL } from '@/lib/api-client';

const originalFetch = globalThis.fetch;

function getRequestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') {
    return input;
  }
  return input instanceof URL ? input.href : input.url;
}

function mediaItem(overrides: Partial<WebsiteMediaItem> = {}): WebsiteMediaItem {
  return {
    id: 'media-1',
    is_deleted: false,
    deleted_at: null,
    name: 'portrait.jpg',
    file: 'https://cdn.example.com/media/portrait.jpg',
    created_at: '2026-12-03T16:16:30.990Z',
    updated_at: '2026-12-03T16:16:30.990Z',
    firm: 'firm-1',
    ...overrides,
  };
}

void describe('media API', () => {
  void it('turns root-relative media paths into absolute API URLs for display', () => {
    assert.equal(toDisplayMediaUrl(''), '');
    assert.equal(
      toDisplayMediaUrl('https://cdn.example.com/a.jpg'),
      'https://cdn.example.com/a.jpg'
    );
    assert.equal(toDisplayMediaUrl('blob:http://localhost/1'), 'blob:http://localhost/1');
    assert.equal(
      toDisplayMediaUrl('/media/portrait.jpg'),
      resolveMediaFileUrl('/media/portrait.jpg')
    );
    assert.ok(toDisplayMediaUrl('/media/portrait.jpg')?.startsWith(API_BASE_URL));
  });

  void it('normalizes the total/data response and deduplicates concurrent list requests', async () => {
    let requestCount = 0;
    globalThis.fetch = () => {
      requestCount += 1;
      return Promise.resolve(
        new Response(JSON.stringify({ total: 0, next: null, previous: null, data: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );
    };

    try {
      const [firstPage, secondPage] = await Promise.all([listMedia(), listMedia()]);
      assert.deepEqual(firstPage, {
        count: 0,
        next: null,
        previous: null,
        results: [],
      });
      assert.deepEqual(secondPage, firstPage);
      assert.equal(requestCount, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  void it('searches with the supplied query and excludes deleted or unsupported files', async () => {
    let requestUrl = '';
    globalThis.fetch = (input) => {
      requestUrl = getRequestUrl(input);
      return Promise.resolve(
        new Response(
          JSON.stringify({
            count: 3,
            next: null,
            previous: null,
            results: [
              mediaItem(),
              mediaItem({ id: 'media-2', is_deleted: true }),
              mediaItem({ id: 'media-3', file: 'https://cdn.example.com/media/terms.pdf' }),
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
    };

    try {
      const page = await listMedia('firm logo');
      assert.equal(new URL(requestUrl).searchParams.get('search'), 'firm logo');
      assert.deepEqual(
        page.results.map((item) => item.id),
        ['media-1']
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  void it('rejects a pagination URL from another origin before sending credentials', async () => {
    let wasRequested = false;
    globalThis.fetch = () => {
      wasRequested = true;
      return Promise.resolve(new Response('{}', { status: 200 }));
    };

    try {
      await assert.rejects(
        listMediaPage('https://untrusted.example/media/?page=2'),
        /unexpected host/
      );
      assert.equal(wasRequested, false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  void it('uploads multipart data without setting a JSON content type', async () => {
    let requestInit: RequestInit | undefined;
    globalThis.fetch = (_input, init) => {
      requestInit = init;
      return Promise.resolve(
        new Response('{}', {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        })
      );
    };

    try {
      const file = new File(['image'], 'portrait.png', { type: 'image/png' });
      await uploadMedia(file);
      const request = requestInit;
      assert.ok(request);
      const requestBody = request.body;
      assert.ok(requestBody instanceof FormData);
      assert.equal(requestBody.get('name'), 'portrait.png');
      assert.equal(requestBody.get('is_deleted'), 'false');
      assert.equal(new Headers(request.headers).has('Content-Type'), false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  void it('deletes media using the item endpoint', async () => {
    let requestUrl = '';
    let requestMethod = '';
    globalThis.fetch = (input, init) => {
      requestUrl = getRequestUrl(input);
      requestMethod = init?.method ?? '';
      return Promise.resolve(new Response(null, { status: 204 }));
    };

    try {
      await deleteMedia('media-1');
      assert.match(requestUrl, /\/api\/v1\.1\/admin_user\/website\/media\/media-1\/$/);
      assert.equal(requestMethod, 'DELETE');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
