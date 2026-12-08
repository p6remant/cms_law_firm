import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TEMPLATE_NODE_TYPES,
  isEditorTemplate,
  listEditorTemplates,
  parseEditorTemplate,
} from '../api/template-api.ts';
import { resolveContact1Props } from '../utils/contact-utils.ts';
import {
  Facebook,
  Instagram,
  Linkedin,
  Pinterest,
  Twitter,
  resolveFooter2Props,
} from '../utils/footer-utils.ts';
import { isLayoutResizableComponent, isTemplateHeroSliderProps } from '../utils/layout-utils.ts';
import { resolveInsertedTemplateNodeDefaults } from '../utils/template-insert-defaults.ts';
import type { Footer2Props } from '../types.ts';

const currentDir = dirname(fileURLToPath(import.meta.url));
const templateAPath = resolve(currentDir, '../templates/template-a.json');
const templateBPath = resolve(currentDir, '../templates/template-b.json');

const templateARaw: unknown = JSON.parse(readFileSync(templateAPath, 'utf8'));
const templateBRaw: unknown = JSON.parse(readFileSync(templateBPath, 'utf8'));

interface RawNode {
  type: string;
  props: Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function collectAllNodes(nodes: unknown, out: RawNode[] = []): RawNode[] {
  if (!Array.isArray(nodes)) {
    return out;
  }
  for (const entry of nodes) {
    if (!isRecord(entry) || typeof entry.type !== 'string' || !isRecord(entry.props)) {
      continue;
    }
    out.push({ type: entry.type, props: entry.props });
    collectAllNodes(entry.props.content, out);
  }
  return out;
}

void describe('editor templates (Template A & Template B)', () => {
  void describe('schema validation and normalization', () => {
    void it('validates both template-a.json and template-b.json with isEditorTemplate', () => {
      assert.strictEqual(isEditorTemplate(templateARaw), true);
      assert.strictEqual(isEditorTemplate(templateBRaw), true);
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

    void it('lists both Template A and Template B in order via listEditorTemplates', async () => {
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
        const templates = await listEditorTemplates();
        assert.strictEqual(templates.length, 2);
        const [first, second] = templates;
        assert.ok(first);
        assert.ok(second);
        assert.strictEqual(first.id, 'template-a');
        assert.strictEqual(first.name, 'Template A');
        assert.strictEqual(second.id, 'template-b');
        assert.strictEqual(second.name, 'Template B');
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    void it('registers every top-level and nested node type from both templates in TEMPLATE_NODE_TYPES', () => {
      const templateA = parseEditorTemplate(templateARaw);
      const templateB = parseEditorTemplate(templateBRaw);

      const allNodesA = collectAllNodes(templateA.puckData.content);
      const allNodesB = collectAllNodes(templateB.puckData.content);

      assert.ok(allNodesA.length > 20);
      assert.ok(allNodesB.length > 50);

      for (const node of [...allNodesA, ...allNodesB]) {
        assert.ok(
          TEMPLATE_NODE_TYPES.has(node.type),
          `Expected TEMPLATE_NODE_TYPES to support "${node.type}"`
        );
      }

      const bTypes = new Set(allNodesB.map((n) => n.type));
      for (const expectedType of [
        'Container',
        'TextNode',
        'LinkNode',
        'ImageNode',
        'NavHeader',
        'HeroSlider',
        'VideoFeatureCard',
        'ReviewVideoBanner',
        'ConsultationForm',
        'TeamGrid',
        'SkillBars',
        'CaseStudiesCarousel',
        'TestimonialCarousel',
        'AccordionList',
        'Contact1',
        'MapEmbed',
        'NewsletterForm',
        'ArticleList',
        'Footer2',
      ]) {
        assert.ok(bTypes.has(expectedType), `Expected Template B to contain "${expectedType}"`);
      }
    });
  });

  void describe('HeroSlider polymorphism (CMS block vs Template B block)', () => {
    void it('identifies Template B HeroSlider props without affecting standard CMS HeroSlider', () => {
      const templateB = parseEditorTemplate(templateBRaw);
      const bNodes = collectAllNodes(templateB.puckData.content);
      const heroNode = bNodes.find((n) => n.type === 'HeroSlider');
      assert.ok(heroNode, 'Expected HeroSlider in Template B');

      assert.strictEqual(isTemplateHeroSliderProps(heroNode.props), true);
      assert.strictEqual(
        isLayoutResizableComponent(
          { layout: {} },
          { type: 'HeroSlider', props: { id: 'hero-exact-1', ...heroNode.props } }
        ),
        false
      );

      const cmsHeroProps = {
        id: 'cms-hero-1',
        slides: [
          {
            badge: 'LEGAL EXCELLENCE',
            title: 'Strategic Legal Counsel',
            description: 'Trusted representation.',
            ctaLabel: 'Get Started',
            bgImage: '',
          },
        ],
        showArrows: true,
        showDots: true,
        autoScroll: true,
        autoScrollInterval: 5000,
        scrollDirection: 'right',
        align: 'center',
        theme: 'dark',
        layout: { padding: '0px' },
      };

      assert.strictEqual(isTemplateHeroSliderProps(cmsHeroProps), false);
      assert.strictEqual(
        isLayoutResizableComponent({ layout: {} }, { type: 'HeroSlider', props: cmsHeroProps }),
        true
      );
    });
  });

  void describe('Template B Contact1 and Footer2 block compatibility', () => {
    void it('resolves Contact1 subjectLabel and 80px layout from template-b.json', () => {
      const templateB = parseEditorTemplate(templateBRaw);
      const bNodes = collectAllNodes(templateB.puckData.content);
      const contactNode = bNodes.find((n) => n.type === 'Contact1');
      assert.ok(contactNode, 'Expected Contact1 in Template B');

      const resolved = resolveContact1Props(contactNode.props);
      assert.strictEqual(resolved.heading, 'Leave us your info');
      assert.strictEqual(resolved.eyebrow, undefined);
      assert.strictEqual(resolved.subjectLabel, 'Subject*');
      assert.strictEqual(resolved.layout.padding, '80px');
      assert.strictEqual(resolved.submitMode, 'action');
      assert.strictEqual(resolved.actionType, 'contact');
    });

    void it('resolves Footer2 logo, 80px layout, and all 5 social platform icons from template-b.json', () => {
      const templateB = parseEditorTemplate(templateBRaw);
      const bNodes = collectAllNodes(templateB.puckData.content);
      const footerNode = bNodes.find((n) => n.type === 'Footer2');
      assert.ok(footerNode, 'Expected Footer2 in Template B');

      const resolved = resolveFooter2Props(footerNode.props);
      assert.strictEqual(resolved.logoText, 'Cognia');
      assert.strictEqual(
        resolved.logoUrl,
        'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg'
      );
      assert.strictEqual(resolved.layout.padding, '80px');
      assert.strictEqual(resolved.showNewsletter, false);
      assert.strictEqual(resolved.showBackToTop, false);
      assert.strictEqual(resolved.socialLinks.length, 5);
      assert.deepStrictEqual(
        resolved.socialLinks.map((s) => s.icon),
        [Facebook, Linkedin, Pinterest, Twitter, Instagram]
      );

      // Clearing logoUrl in Puck sidebar overrides brandLogo fallback cleanly
      const clearedLogo = resolveFooter2Props({
        ...(footerNode.props as Partial<Footer2Props>),
        logoUrl: '',
      });
      assert.strictEqual(clearedLogo.logoUrl, undefined);
    });
  });

  void describe('Puck registration & renderer coverage for all template node types', () => {
    void it('registers every TEMPLATE_NODE_TYPES entry in puck-config.tsx and TemplateNodeRenderer.tsx', () => {
      const puckConfigSource = readFileSync(
        resolve(currentDir, '../config/puck-config.tsx'),
        'utf8'
      );
      const rendererSource = readFileSync(
        resolve(currentDir, '../components/TemplateNodeRenderer.tsx'),
        'utf8'
      );

      for (const nodeType of TEMPLATE_NODE_TYPES) {
        assert.ok(
          puckConfigSource.includes(`${nodeType}:`),
          `Expected ${nodeType} to be registered in puck-config.tsx`
        );
        if (nodeType === 'Contact1' || nodeType === 'Footer2') {
          continue;
        }
        assert.ok(
          rendererSource.includes(`case '${nodeType}':`),
          `Expected ${nodeType} to be handled in TemplateNodeRenderer.tsx switch`
        );
      }
    });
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

  void describe('Puck editor canvas performance configuration & insert defaults', () => {
    void it('populates insert defaults for empty TextNode and LinkNode without touching existing template nodes', () => {
      const insertedText = resolveInsertedTemplateNodeDefaults({
        type: 'TextNode',
        props: { id: 'TextNode-1' },
      });
      assert.deepStrictEqual(insertedText, {
        type: 'TextNode',
        props: { id: 'TextNode-1', tag: 'p', text: 'New text' },
      });

      const insertedHeading = resolveInsertedTemplateNodeDefaults({
        type: 'TextNode',
        props: { id: 'TextNode-2', tag: 'h2', content: [] },
      });
      assert.deepStrictEqual(insertedHeading, {
        type: 'TextNode',
        props: { id: 'TextNode-2', tag: 'h2', content: [], text: 'New text' },
      });

      assert.strictEqual(
        resolveInsertedTemplateNodeDefaults({
          type: 'TextNode',
          props: {
            id: 'h1-9',
            content: [{ type: 'TextNode', props: { id: 'span-1', text: 'A' } }],
          },
        }),
        null
      );
      assert.strictEqual(
        resolveInsertedTemplateNodeDefaults({
          type: 'TextNode',
          props: { id: 'txt-existing', text: '' },
        }),
        null
      );

      const insertedLink = resolveInsertedTemplateNodeDefaults({
        type: 'LinkNode',
        props: { id: 'LinkNode-1' },
      });
      assert.deepStrictEqual(insertedLink, {
        type: 'LinkNode',
        props: { id: 'LinkNode-1', text: 'Link label', href: '#' },
      });

      assert.strictEqual(
        resolveInsertedTemplateNodeDefaults({
          type: 'LinkNode',
          props: {
            id: 'topbar-logo-link',
            href: '#',
            content: [{ type: 'ImageNode', props: { id: 'logo-1', src: '/logo.png' } }],
          },
        }),
        null
      );
    });

    void it('uses official Puck performance patterns (no-external.css, waitForStyles: false, virtualization, createUsePuck, zero resolveData)', () => {
      const puckEditorSource = readFileSync(
        resolve(currentDir, '../components/PuckEditor.tsx'),
        'utf8'
      );
      const overlaySource = readFileSync(
        resolve(currentDir, '../components/BlockResizeOverlay.tsx'),
        'utf8'
      );
      const puckConfigSource = readFileSync(
        resolve(currentDir, '../config/puck-config.tsx'),
        'utf8'
      );

      assert.ok(
        puckEditorSource.includes('@puckeditor/core/no-external.css') &&
          !puckEditorSource.includes('@puckeditor/core/puck.css'),
        'Expected PuckEditor to import @puckeditor/core/no-external.css instead of puck.css'
      );
      assert.ok(
        puckEditorSource.includes('waitForStyles: false'),
        'Expected PuckEditor to disable blocking iframe waitForStyles'
      );
      assert.ok(
        puckEditorSource.includes('_experimentalVirtualization'),
        'Expected PuckEditor to enable root dropzone virtualization'
      );
      assert.ok(
        puckEditorSource.includes('createUsePuck') && !/\busePuck\b/.test(puckEditorSource),
        'Expected PuckEditor to use selector-based createUsePuck instead of bare usePuck'
      );
      assert.ok(
        overlaySource.includes('createUsePuck') && !/\busePuck\b/.test(overlaySource),
        'Expected BlockResizeOverlay to use selector-based createUsePuck instead of bare usePuck'
      );
      assert.ok(
        !puckConfigSource.includes('resolveData:'),
        'Expected puck-config.tsx to avoid per-node resolveData overhead on template mount'
      );
    });
  });
});
