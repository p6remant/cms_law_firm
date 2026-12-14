import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getEditorTemplate,
  isEditorTemplate,
  listEditorTemplates,
  parseEditorTemplate,
} from '../api/template-api.ts';
import { BLOCK_CATEGORIES } from '../components/block-categories.ts';
import {
  resolveBoxResponsiveProps,
  resolveFlexResponsiveProps,
  resolveSectionResponsiveProps,
} from '../utils/responsive-utils.ts';
import type { ResponsiveProps } from '../types.ts';

const currentDir = dirname(fileURLToPath(import.meta.url));
const templateAPath = resolve(currentDir, '../templates/template-a.json');
const templateBPath = resolve(currentDir, '../templates/template-b.json');
const templateAPreviewPath = resolve(currentDir, '../templates/template-a.preview.json');
const templateBPreviewPath = resolve(currentDir, '../templates/template-b.preview.json');

const templateARaw: unknown = JSON.parse(readFileSync(templateAPath, 'utf8'));
const templateBRaw: unknown = JSON.parse(readFileSync(templateBPath, 'utf8'));
const templateAPreviewRaw: unknown = JSON.parse(readFileSync(templateAPreviewPath, 'utf8'));
const templateBPreviewRaw: unknown = JSON.parse(readFileSync(templateBPreviewPath, 'utf8'));

/** Blocks inserted by a parent block rather than from the palette. */
const NESTED_BLOCK_TYPES = new Set(['ColumnBlock', 'LogoBlock']);

/** Design-panel chrome seeded on templates, not listed in the Block palette. */
const DESIGN_CHROME_TYPES = new Set(['FloatingContact']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Collects every node type, descending into all slot props. */
function collectNodeTypes(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const entry of value) collectNodeTypes(entry, out);
  } else if (isRecord(value)) {
    if (typeof value.type === 'string' && isRecord(value.props)) out.add(value.type);
    for (const child of Object.values(value)) collectNodeTypes(child, out);
  }
  return out;
}

void describe('editor templates (Template A & Template B)', () => {
  void describe('schema validation and normalization', () => {
    void it('validates both template-a.json and template-b.json with isEditorTemplate', () => {
      assert.strictEqual(isEditorTemplate(templateARaw), true);
      assert.strictEqual(isEditorTemplate(templateBRaw), true);
    });

    void it('rejects templates with malformed nested nodes', () => {
      const broken = structuredClone(templateARaw) as {
        puckData: { content: { props: Record<string, unknown> }[] };
      };
      const first = broken.puckData.content[0];
      assert.ok(first);
      first.props.content = [{ type: '', props: {} }];
      assert.strictEqual(isEditorTemplate(broken), false);
    });

    void it('normalizes root themeVars onto puckData.root.props for both templates', () => {
      const templateA = parseEditorTemplate(templateARaw);
      const templateB = parseEditorTemplate(templateBRaw);

      assert.strictEqual(templateA.id, 'template-a');
      assert.strictEqual(templateA.name, 'Template A');
      assert.deepStrictEqual(templateA.puckData.root.props?.themeVars, templateA.themeStyles.vars);

      assert.strictEqual(templateB.id, 'template-b');
      assert.strictEqual(templateB.name, 'Template B');
      const bThemeVars = templateB.puckData.root.props?.themeVars;
      assert.ok(bThemeVars);
      assert.deepStrictEqual(bThemeVars, templateB.themeStyles.vars);
      assert.strictEqual(bThemeVars['--color-accent'], '#b5966d');
    });

    void it('pins supplied templates to the standard content width', () => {
      const templateA = parseEditorTemplate(templateARaw);
      const templateB = parseEditorTemplate(templateBRaw);

      // Templates are authored against a fixed column, so they opt out of the
      // blank-page `full` default while staying adjustable afterwards.
      assert.strictEqual(templateA.puckData.root.props?.contentWidth, 'standard');
      assert.strictEqual(templateB.puckData.root.props?.contentWidth, 'standard');
    });

    void it('lists both Template A and Template B in order via listEditorTemplates', async () => {
      const originalFetch = globalThis.fetch;
      globalThis.fetch = (input: RequestInfo | URL): Promise<Response> => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        const body = url.includes('template-b')
          ? url.includes('preview')
            ? templateBPreviewRaw
            : templateBRaw
          : url.includes('preview')
            ? templateAPreviewRaw
            : templateARaw;
        return Promise.resolve(
          new Response(JSON.stringify(body), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        );
      };

      try {
        const templates = await listEditorTemplates();
        assert.deepStrictEqual(
          templates.map((template) => [template.id, template.name]),
          [
            ['template-a', 'Template A'],
            ['template-b', 'Template B'],
          ]
        );
        const first = templates[0];
        assert.ok(first, 'Expected Template A preview entry');
        assert.ok(
          first.puckData.content.length <= 6,
          'Gallery list should load compact preview payloads'
        );
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    void it('loads the full Template A body via getEditorTemplate', async () => {
      const originalFetch = globalThis.fetch;
      globalThis.fetch = (input: RequestInfo | URL): Promise<Response> => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        const body = url.includes('template-b') ? templateBRaw : templateARaw;
        return Promise.resolve(
          new Response(JSON.stringify(body), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        );
      };

      try {
        const full = await getEditorTemplate('template-a');
        assert.strictEqual(full.id, 'template-a');
        assert.ok(full.puckData.content.length > 6);
      } finally {
        globalThis.fetch = originalFetch;
      }
    });
  });

  void describe('block composition', () => {
    const paletteTypes = new Set<string>(
      BLOCK_CATEGORIES.flatMap((category) => category.items.map((item) => item.name))
    );

    for (const [name, raw] of [
      ['Template A', templateARaw],
      ['Template B', templateBRaw],
    ] as const) {
      void it(`builds ${name} only from editor blocks`, () => {
        const types = collectNodeTypes(parseEditorTemplate(raw).puckData.content);
        assert.ok(types.has('SectionBlock'));
        for (const type of types) {
          assert.ok(
            paletteTypes.has(type) || NESTED_BLOCK_TYPES.has(type) || DESIGN_CHROME_TYPES.has(type),
            `${name} uses "${type}", which is not an editor block`
          );
        }
      });
    }
  });

  void describe('Template preview modal integration', () => {
    void it('wires TemplateCard preview trigger to TemplatePreviewModal on the templates route', () => {
      const cardSource = readFileSync(
        resolve(currentDir, '../components/TemplateCard.tsx'),
        'utf8'
      );
      const modalSource = readFileSync(
        resolve(currentDir, '../components/TemplatePreviewModal.tsx'),
        'utf8'
      );
      const templatesRouteSource = readFileSync(
        resolve(currentDir, '../../../routes/_authenticated/templates.tsx'),
        'utf8'
      );

      assert.ok(
        cardSource.includes('onPreview?.(template)'),
        'Expected TemplateCard preview button to invoke onPreview with selected template'
      );
      assert.ok(
        !cardSource.includes('Preview is not available yet'),
        'Expected disabled placeholder preview tooltip to be removed from TemplateCard'
      );
      assert.ok(
        modalSource.includes('aria-modal="true"') &&
          modalSource.includes('Customise this template') &&
          modalSource.includes('isPreview: true'),
        'Expected TemplatePreviewModal to render accessible preview dialog and customise action'
      );
      assert.ok(
        templatesRouteSource.includes('<TemplatePreviewModal') &&
          templatesRouteSource.includes('onPreview={setSelectedTemplate}'),
        'Expected templates route to connect TemplateCard onPreview to TemplatePreviewModal'
      );
    });
  });

  void describe('Template A responsive configuration', () => {
    const ALLOWED_RESPONSIVE_KEYS: Record<string, ReadonlySet<string>> = {
      SectionBlock: new Set(['hidden', 'paddingBox', 'widthPercent']),
      Navbar: new Set(['hidden', 'paddingBox']),
      NavLinksBlock: new Set(['hidden', 'direction', 'gap', 'align']),
      ColumnGroupBlock: new Set(['hidden', 'direction', 'justify', 'gap']),
      Flex: new Set(['hidden', 'direction', 'justify', 'gap']),
      ColumnBlock: new Set(['hidden', 'widthPercent', 'gap']),
    };

    function collectNodes(
      value: unknown,
      out: { type: string; props: Record<string, unknown> }[] = []
    ): { type: string; props: Record<string, unknown> }[] {
      if (Array.isArray(value)) {
        for (const entry of value) collectNodes(entry, out);
      } else if (isRecord(value)) {
        if (typeof value.type === 'string' && isRecord(value.props)) {
          out.push({ type: value.type, props: value.props });
        }
        for (const child of Object.values(value)) collectNodes(child, out);
      }
      return out;
    }

    void it('keeps template-a.preview.json synced with template-a.json.puckData.content.slice(0, 6)', () => {
      const fullTemplate = parseEditorTemplate(templateARaw);
      const previewTemplate = parseEditorTemplate(templateAPreviewRaw);

      assert.deepStrictEqual(
        previewTemplate.puckData.content,
        fullTemplate.puckData.content.slice(0, 6)
      );
    });

    void it('defines valid responsive props only with allowed keys per block type', () => {
      const fullTemplate = parseEditorTemplate(templateARaw);
      const nodes = collectNodes(fullTemplate.puckData.content);
      const byId = new Map<string, { type: string; props: Record<string, unknown> }>();

      for (const node of nodes) {
        if (typeof node.props.id === 'string') {
          byId.set(node.props.id, node);
        }
      }

      const requiredResponsiveIds = [
        'a-SectionBlock-15',
        'a-ColumnGroupBlock-14',
        'a-NavLinksBlock-10',
        'a-SectionBlock-29',
        'a-SectionBlock-159',
        'a-ColumnGroupBlock-630',
        'a-NavLinksBlock-923',
        'a-Flex-24',
      ];

      for (const id of requiredResponsiveIds) {
        const node = byId.get(id);
        assert.ok(node, `Expected node ${id} to exist in template-a.json`);
        assert.ok(
          isRecord(node.props.responsive),
          `Expected node ${id} (${node.type}) to define responsive props`
        );
      }

      for (const node of nodes) {
        if (node.props.responsive === undefined) continue;
        assert.ok(
          isRecord(node.props.responsive),
          `Expected ${node.type} responsive prop to be an object`
        );
        const allowed = ALLOWED_RESPONSIVE_KEYS[node.type];
        assert.ok(allowed, `Unexpected responsive prop on unsupported block type ${node.type}`);

        for (const bp of ['tablet', 'mobile'] as const) {
          const override = node.props.responsive[bp];
          if (override === undefined) continue;
          assert.ok(isRecord(override), `Expected ${node.type} responsive.${bp} to be an object`);
          for (const key of Object.keys(override)) {
            assert.ok(
              allowed.has(key),
              `Disallowed responsive key "${key}" on ${node.type} (${String(node.props.id)})`
            );
          }
        }
      }
    });

    void it('resolves responsive classes and CSS custom properties for representative Template A nodes', () => {
      const fullTemplate = parseEditorTemplate(templateARaw);
      const nodes = collectNodes(fullTemplate.puckData.content);
      const byId = new Map<string, { type: string; props: Record<string, unknown> }>();

      for (const node of nodes) {
        if (typeof node.props.id === 'string') {
          byId.set(node.props.id, node);
        }
      }

      const navbar = byId.get('a-SectionBlock-15');
      assert.ok(navbar);
      const navbarRes = resolveSectionResponsiveProps(
        navbar.props.responsive as ResponsiveProps | undefined
      );
      assert.ok(navbarRes.className.includes('cms-section-responsive'));
      assert.strictEqual(
        (navbarRes.style as Record<string, unknown>)['--cms-pad-top-mobile'],
        '12px'
      );

      const navGroup = byId.get('a-ColumnGroupBlock-14');
      assert.ok(navGroup);
      const navGroupRes = resolveFlexResponsiveProps(
        (navGroup.props.direction as 'row' | 'column' | undefined) ?? 'row',
        (navGroup.props.gap as number | undefined) ?? 0,
        (navGroup.props.justify as 'start' | 'center' | 'end' | 'between' | undefined) ?? 'start',
        navGroup.props.responsive as ResponsiveProps | undefined
      );
      assert.ok(navGroupRes.className.includes('cms-flex-responsive'));
      assert.strictEqual(
        (navGroupRes.style as Record<string, unknown>)['--cms-gap-tablet'],
        '12px'
      );

      const navCtaCol = byId.get('a-ColumnBlock-13');
      assert.ok(navCtaCol);
      assert.strictEqual(
        (navCtaCol.props.responsive as ResponsiveProps | undefined)?.mobile?.hidden,
        true
      );

      const navLinks = byId.get('a-NavLinksBlock-10');
      assert.ok(navLinks);
      assert.strictEqual(navLinks.props.mobileMenu, true);
      const navLinksRes = resolveFlexResponsiveProps(
        (navLinks.props.direction as 'row' | 'column' | undefined) ?? 'row',
        (navLinks.props.gap as number | undefined) ?? 0,
        'start',
        navLinks.props.responsive as ResponsiveProps | undefined
      );
      assert.ok(navLinksRes.className.includes('cms-flex-responsive'));
      assert.strictEqual(
        (navLinksRes.style as Record<string, unknown>)['--cms-gap-tablet'],
        '20px'
      );

      const heroFlex = byId.get('a-Flex-24');
      assert.ok(heroFlex);
      const heroFlexRes = resolveFlexResponsiveProps(
        (heroFlex.props.direction as 'row' | 'column' | undefined) ?? 'row',
        (heroFlex.props.gap as number | undefined) ?? 0,
        (heroFlex.props.justify as 'start' | 'center' | 'end' | 'between' | undefined) ?? 'start',
        heroFlex.props.responsive as ResponsiveProps | undefined
      );
      assert.ok(heroFlexRes.className.includes('cms-flex-responsive'));
      assert.strictEqual(
        (heroFlexRes.style as Record<string, unknown>)['--cms-gap-mobile'],
        '12px'
      );

      const partnerColumn = byId.get('a-ColumnBlock-539');
      assert.ok(partnerColumn);
      const partnerColRes = resolveBoxResponsiveProps(
        partnerColumn.props.responsive as ResponsiveProps | undefined
      );
      assert.ok(partnerColRes.className.includes('cms-box-responsive'));
      assert.strictEqual(
        (partnerColRes.style as Record<string, unknown>)['--cms-width-tablet'],
        '46%'
      );
      assert.strictEqual(
        (partnerColRes.style as Record<string, unknown>)['--cms-width-mobile'],
        '100%'
      );
    });
  });

  void describe('Template B responsive configuration', () => {
    const ALLOWED_RESPONSIVE_KEYS: Record<string, ReadonlySet<string>> = {
      SectionBlock: new Set(['hidden', 'paddingBox', 'widthPercent']),
      Navbar: new Set(['hidden', 'paddingBox']),
      NavLinksBlock: new Set(['hidden', 'direction', 'gap', 'align']),
      ColumnGroupBlock: new Set(['hidden', 'direction', 'justify', 'gap']),
      Flex: new Set(['hidden', 'direction', 'justify', 'gap']),
      ColumnBlock: new Set(['hidden', 'widthPercent', 'gap']),
    };

    function collectNodes(
      value: unknown,
      out: { type: string; props: Record<string, unknown> }[] = []
    ): { type: string; props: Record<string, unknown> }[] {
      if (Array.isArray(value)) {
        for (const entry of value) collectNodes(entry, out);
      } else if (isRecord(value)) {
        if (typeof value.type === 'string' && isRecord(value.props)) {
          out.push({ type: value.type, props: value.props });
        }
        for (const child of Object.values(value)) collectNodes(child, out);
      }
      return out;
    }

    void it('keeps template-b.preview.json synced with template-b.json.puckData.content.slice(0, 6)', () => {
      const fullTemplate = parseEditorTemplate(templateBRaw);
      const previewTemplate = parseEditorTemplate(templateBPreviewRaw);

      assert.strictEqual(previewTemplate.puckData.content.length, 6);
      assert.deepStrictEqual(
        previewTemplate.puckData.content,
        fullTemplate.puckData.content.slice(0, 6)
      );
    });

    void it('defines valid responsive props and hamburger/contact overrides in Template B', () => {
      const fullTemplate = parseEditorTemplate(templateBRaw);
      const nodes = collectNodes(fullTemplate.puckData.content);
      const byId = new Map<string, { type: string; props: Record<string, unknown> }>();

      for (const node of nodes) {
        if (typeof node.props.id === 'string') {
          byId.set(node.props.id, node);
        }
      }

      for (const node of nodes) {
        if (node.props.responsive === undefined) continue;
        assert.ok(isRecord(node.props.responsive));
        const allowed = ALLOWED_RESPONSIVE_KEYS[node.type];
        assert.ok(allowed, `Unexpected responsive prop on unsupported block type ${node.type}`);
        for (const bp of ['tablet', 'mobile'] as const) {
          const override = node.props.responsive[bp];
          if (override === undefined) continue;
          assert.ok(isRecord(override));
          for (const key of Object.keys(override)) {
            assert.ok(allowed.has(key), `Disallowed responsive key "${key}" on ${node.type}`);
          }
        }
      }

      const navLinks = byId.get('b-NavLinksBlock-16');
      assert.ok(navLinks);
      assert.strictEqual(navLinks.props.mobileMenu, true);
      assert.strictEqual(navLinks.props.mobileCtaLabel, 'FREE CONSULTATION');

      const contactSection = byId.get('b-SectionBlock-373');
      assert.ok(contactSection);
      const contactBox = resolveBoxResponsiveProps(
        contactSection.props.responsive as ResponsiveProps | undefined
      );
      assert.strictEqual(
        (contactBox.style as Record<string, unknown>)['--cms-width-mobile'],
        '100%'
      );
    });
  });
});
