import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ensureFullEditorTemplate,
  listEditorTemplateCatalog,
  parseEditorTemplate,
} from '../api/template-api.ts';
import { peekPrimedWebsite, primeWebsiteCache } from '../api/website-api.ts';
import {
  CONTENT_SCHEMA_VERSION,
  SUPPORTED_BLOCK_TYPES,
  isSupportedBlockType,
  validatePageDocument,
} from '../content-schema/index.ts';

const currentDir = dirname(fileURLToPath(import.meta.url));

void describe('content-schema validation and separated CMS / Public renderer architecture', () => {
  void describe('validatePageDocument (single-page JSON contract & safety)', () => {
    void it('accepts a single page JSON document containing independent Map, Video, Teams, and Gallery blocks', () => {
      const pageJson = {
        content: [
          {
            type: 'Map',
            props: {
              id: 'map-001',
              latitude: 27.7172,
              longitude: 85.324,
            },
          },
          {
            type: 'VideoUpload',
            props: {
              id: 'video-001',
              videoUrl: 'https://cdn.example.com/video.mp4',
              posterUrl: 'https://cdn.example.com/poster.jpg',
            },
          },
          {
            type: 'TeamSection',
            props: {
              id: 'teams-001',
              title: 'Our Teams',
            },
          },
          {
            type: 'ImageUpload',
            props: {
              id: 'gallery-001',
              title: 'Chambers Gallery',
            },
          },
        ],
        root: {
          props: {
            title: 'Practice Page',
          },
        },
      };

      const result = validatePageDocument(pageJson);
      assert.strictEqual(result.valid, true);
      assert.strictEqual(result.schemaVersion, CONTENT_SCHEMA_VERSION);
      assert.deepStrictEqual(result.unknownBlockTypes, []);
      assert.strictEqual(result.data.content.length, 4);
      assert.deepStrictEqual(
        result.data.content.map((item) => item.type),
        ['Map', 'VideoUpload', 'TeamSection', 'ImageUpload']
      );
    });

    void it('validates both Template A and Template B documents with zero unknown block types', () => {
      const templateA = parseEditorTemplate(
        JSON.parse(readFileSync(resolve(currentDir, '../templates/template-a.json'), 'utf8'))
      );
      const templateB = parseEditorTemplate(
        JSON.parse(readFileSync(resolve(currentDir, '../templates/template-b.json'), 'utf8'))
      );

      const resA = validatePageDocument(templateA.puckData);
      const resB = validatePageDocument(templateB.puckData);

      assert.strictEqual(resA.valid, true);
      assert.deepStrictEqual(resA.unknownBlockTypes, []);
      assert.strictEqual(resB.valid, true);
      assert.deepStrictEqual(resB.unknownBlockTypes, []);
    });

    void it('strips unknown block types and non-serializable functions without crashing', () => {
      const unsafeDoc = {
        schemaVersion: 2,
        root: {
          props: {
            title: 'Backward Compatible Page',
            onRenderHack: () => 'disallowed',
          },
        },
        content: [
          {
            type: 'FutureCarouselV9',
            props: { id: 'future-1' },
          },
          {
            type: 'Grid',
            props: {
              id: 'grid-1',
              columns: 2,
              gap: 16,
              customFn: () => null,
              items: [
                { type: 'Heading', props: { id: 'h-1', title: 'Valid Child' } },
                { type: 'LegacyRemovedWidget', props: { id: 'legacy-1' } },
              ],
            },
          },
        ],
      };

      const result = validatePageDocument(unsafeDoc);
      assert.strictEqual(result.valid, false);
      assert.strictEqual(result.schemaVersion, 2);
      assert.deepStrictEqual(result.unknownBlockTypes, ['FutureCarouselV9', 'LegacyRemovedWidget']);
      assert.strictEqual(result.data.content.length, 1);
      const firstBlock = result.data.content[0];
      assert.ok(firstBlock);
      assert.strictEqual(firstBlock.type, 'Grid');

      const gridProps = firstBlock.props as Record<string, unknown>;
      assert.strictEqual('customFn' in gridProps, false);
      assert.ok(Array.isArray(gridProps.items));
      assert.strictEqual(gridProps.items.length, 1);
      assert.strictEqual(
        'onRenderHack' in (result.data.root.props as Record<string, unknown>),
        false
      );
    });
  });

  void describe('CMS editor vs Public renderer separation & lazy loading', () => {
    void it('keeps SUPPORTED_BLOCK_TYPES registered in both puck-config.tsx and public-puck-config.tsx', () => {
      const cmsConfigSource = readFileSync(
        resolve(currentDir, '../config/puck-config.tsx'),
        'utf8'
      );
      const publicConfigSource = readFileSync(
        resolve(currentDir, '../config/public-puck-config.tsx'),
        'utf8'
      );

      for (const blockType of SUPPORTED_BLOCK_TYPES) {
        assert.strictEqual(isSupportedBlockType(blockType), true);
        assert.ok(
          cmsConfigSource.includes(`${blockType}:`),
          `Expected ${blockType} in CMS puck-config.tsx`
        );
        assert.ok(
          publicConfigSource.includes(`${blockType}:`),
          `Expected ${blockType} in public-puck-config.tsx`
        );
      }
    });

    void it('uses Editor wrappers in CMS config and lazy Renderer chunks + LazyBlock + ErrorBoundary in public config', () => {
      const cmsConfigSource = readFileSync(
        resolve(currentDir, '../config/puck-config.tsx'),
        'utf8'
      );
      const publicConfigSource = readFileSync(
        resolve(currentDir, '../config/public-puck-config.tsx'),
        'utf8'
      );
      const publicLazyRenderersSource = readFileSync(
        resolve(currentDir, '../config/public-lazy-renderers.tsx'),
        'utf8'
      );
      const videoRendererSource = readFileSync(
        resolve(currentDir, '../content-blocks/video/VideoRenderer.tsx'),
        'utf8'
      );
      const mapRendererSource = readFileSync(
        resolve(currentDir, '../content-blocks/map/MapRenderer.tsx'),
        'utf8'
      );
      const pageRendererSource = readFileSync(
        resolve(currentDir, '../components/PuckPageRenderer.tsx'),
        'utf8'
      );
      const websiteCardSource = readFileSync(
        resolve(currentDir, '../components/WebsiteCard.tsx'),
        'utf8'
      );
      const previewModalSource = readFileSync(
        resolve(currentDir, '../components/TemplatePreviewModal.tsx'),
        'utf8'
      );

      for (const editorComponent of ['MapEditor', 'VideoEditor', 'TeamsEditor', 'GalleryEditor']) {
        assert.ok(
          cmsConfigSource.includes(`<${editorComponent}`),
          `Expected CMS puck-config.tsx to render <${editorComponent}>`
        );
      }

      assert.strictEqual(
        publicConfigSource.includes('MediaUploadField') || publicConfigSource.includes('FieldTabs'),
        false,
        'Expected public-puck-config.tsx to exclude editor-only field UI components'
      );
      assert.ok(
        publicLazyRenderersSource.includes('content-blocks/map/MapRenderer') &&
          publicLazyRenderersSource.includes('content-blocks/video/VideoRenderer') &&
          publicLazyRenderersSource.includes('content-blocks/teams/TeamsRenderer') &&
          publicLazyRenderersSource.includes('content-blocks/gallery/GalleryRenderer') &&
          publicConfigSource.includes('MapRenderer') &&
          publicConfigSource.includes('VideoRenderer') &&
          publicConfigSource.includes('TeamsRenderer') &&
          publicConfigSource.includes('GalleryRenderer') &&
          publicConfigSource.includes('<Suspense') &&
          publicConfigSource.includes('<LazyBlock') &&
          publicConfigSource.includes('<BlockErrorBoundary'),
        'Expected public-puck-config.tsx to lazy-load heavy renderers with Suspense, LazyBlock, and BlockErrorBoundary'
      );

      assert.ok(
        videoRendererSource.includes('preload="none"') &&
          videoRendererSource.includes('loading="lazy"'),
        'Expected VideoRenderer.tsx to set preload="none" and lazy iframe loading'
      );
      assert.ok(
        mapRendererSource.includes('loading="lazy"'),
        'Expected MapRenderer.tsx to set loading="lazy" on map iframe'
      );

      for (const [name, source] of [
        ['PuckPageRenderer.tsx', pageRendererSource],
        ['WebsiteCard.tsx', websiteCardSource],
        ['TemplatePreviewModal.tsx', previewModalSource],
      ] as const) {
        assert.ok(
          source.includes('publicPuckConfig') &&
            !source.includes('config/puck-config') &&
            source.includes('@puckeditor/core/rsc'),
          `Expected ${name} to use publicPuckConfig and @puckeditor/core/rsc instead of full editor bundle`
        );
      }
    });
  });

  void describe('decoupled template catalog + pure Puck JSON & primed website handoff', () => {
    void it('loads lightweight catalog preview first and resolves full decoupled .puck.json on demand', async () => {
      const catalogRaw = JSON.parse(
        readFileSync(resolve(currentDir, '../templates/templates-catalog.json'), 'utf8')
      ) as unknown[];
      const puckARaw: unknown = JSON.parse(
        readFileSync(resolve(currentDir, '../templates/template-a.puck.json'), 'utf8')
      );
      const puckBRaw: unknown = JSON.parse(
        readFileSync(resolve(currentDir, '../templates/template-b.puck.json'), 'utf8')
      );

      assert.strictEqual(catalogRaw.length, 2);

      const originalFetch = globalThis.fetch;
      globalThis.fetch = (input: RequestInfo | URL): Promise<Response> => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        const body = url.includes('templates-catalog')
          ? catalogRaw
          : url.includes('template-b.puck')
            ? puckBRaw
            : puckARaw;
        return Promise.resolve(
          new Response(JSON.stringify(body), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        );
      };

      try {
        const catalog = await listEditorTemplateCatalog();
        assert.strictEqual(catalog.length, 2);
        const [cardA, cardB] = catalog;
        assert.ok(cardA && cardB);
        assert.strictEqual(cardA.puckData.content.length, 3);
        assert.strictEqual(cardB.puckData.content.length, 3);

        const fullA = await ensureFullEditorTemplate(cardA);
        const fullB = await ensureFullEditorTemplate(cardB);
        assert.strictEqual(fullA.isCatalogPreview, false);
        assert.strictEqual(fullB.isCatalogPreview, false);
        assert.strictEqual(fullA.puckData.content.length, 14);
        assert.strictEqual(fullB.puckData.content.length, 23);
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    void it('primes and retrieves website records for zero-spinner editor handoff', () => {
      const sampleWebsite = {
        id: 'site-fast-123',
        is_deleted: false,
        deleted_at: null,
        created_at: '2026-12-07T00:00:00Z',
        updated_at: '2026-12-07T00:00:00Z',
        status: 'DRAFT',
        version: 1,
        firm: 'firm-1',
        created_by: 'user-1',
        template: 'template-b',
        content: { root: { props: { title: 'Fast Site' } }, content: [] },
      };

      primeWebsiteCache(sampleWebsite);
      const cached = peekPrimedWebsite('site-fast-123');
      assert.ok(cached);
      assert.strictEqual(cached.id, 'site-fast-123');
      assert.strictEqual(peekPrimedWebsite('missing-id'), null);
    });
  });
});
